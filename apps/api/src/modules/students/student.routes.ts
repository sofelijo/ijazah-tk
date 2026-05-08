import { Router, Request, Response } from 'express';
import { authenticate } from '../../middleware/auth';
import { setTenantContext } from '../../middleware/tenant';
import { prisma } from '../../config/database';
import { excelUpload } from '../../middleware/upload';
import * as XLSX from 'xlsx';
import path from 'path';

const router = Router();
router.use(authenticate, setTenantContext);

// Kolom wajib yang harus ada di Excel
const REQUIRED_COLUMNS = ['nama_siswa', 'nisn'];

// Mapping kolom Excel -> field database
const COLUMN_MAP: Record<string, string> = {
  'nama_siswa': 'fullName',
  'nisn': 'nisn',
  'nis': 'nis',
  'tempat_lahir': 'birthPlace',
  'tanggal_lahir': 'birthDate',
  'jenis_kelamin': 'gender',
  'nama_orang_tua': 'parentName',
  'tahun_ajaran': 'academicYear',
  'kelas': 'className',
};

/**
 * GET /api/students
 * List students for current tenant
 */
router.get('/', async (req: Request, res: Response) => {
  try {
    const { page = '1', limit = '20', search, academicYear } = req.query;
    const skip = (parseInt(page as string) - 1) * parseInt(limit as string);

    const where: any = {
      tenantId: req.user!.tenantId,
      deletedAt: null,
    };

    if (search) {
      where.OR = [
        { fullName: { contains: search as string, mode: 'insensitive' } },
        { nisn: { contains: search as string } },
      ];
    }

    if (academicYear) {
      where.academicYear = academicYear;
    }

    const [students, total] = await Promise.all([
      prisma.student.findMany({
        where,
        skip,
        take: parseInt(limit as string),
        orderBy: { fullName: 'asc' },
      }),
      prisma.student.count({ where }),
    ]);

    res.json({
      students,
      pagination: {
        page: parseInt(page as string),
        limit: parseInt(limit as string),
        total,
        totalPages: Math.ceil(total / parseInt(limit as string)),
      },
    });
  } catch (error) {
    console.error('List students error:', error);
    res.status(500).json({ error: 'Terjadi kesalahan server' });
  }
});

/**
 * POST /api/students/import
 * Import students from Excel/CSV file
 */
router.post('/import', excelUpload.single('file'), async (req: Request, res: Response) => {
  try {
    if (!req.file) {
      res.status(400).json({ error: 'File Excel/CSV wajib diupload' });
      return;
    }

    const filePath = req.file.path;
    const workbook = XLSX.readFile(filePath);
    const sheetName = workbook.SheetNames[0];
    const sheet = workbook.Sheets[sheetName];
    const rawData = XLSX.utils.sheet_to_json<Record<string, any>>(sheet);

    if (rawData.length === 0) {
      res.status(400).json({ error: 'File kosong atau format tidak sesuai' });
      return;
    }

    // Validasi kolom wajib
    const headers = Object.keys(rawData[0]).map(h => h.toLowerCase().trim());
    const missingColumns = REQUIRED_COLUMNS.filter(col => !headers.includes(col));

    if (missingColumns.length > 0) {
      res.status(400).json({
        error: 'Kolom wajib tidak ditemukan',
        missingColumns,
        availableColumns: headers,
      });
      return;
    }

    // Validasi data per baris
    const errors: Array<{ row: number; field: string; message: string }> = [];
    const validRows: any[] = [];
    const nisnSet = new Set<string>();

    for (let i = 0; i < rawData.length; i++) {
      const row = rawData[i];
      const rowNum = i + 2; // +2 karena header + 0-indexed

      // Normalize keys to lowercase
      const normalized: Record<string, any> = {};
      for (const [key, value] of Object.entries(row)) {
        normalized[key.toLowerCase().trim()] = value;
      }

      // Cek nama_siswa kosong
      if (!normalized['nama_siswa'] || String(normalized['nama_siswa']).trim() === '') {
        errors.push({ row: rowNum, field: 'nama_siswa', message: 'Nama siswa wajib diisi' });
        continue;
      }

      // Cek NISN duplikat dalam file
      const nisn = String(normalized['nisn'] || '').trim();
      if (nisn && nisnSet.has(nisn)) {
        errors.push({ row: rowNum, field: 'nisn', message: `NISN ${nisn} duplikat dalam file` });
        continue;
      }
      if (nisn) nisnSet.add(nisn);

      validRows.push({
        tenantId: req.user!.tenantId,
        fullName: String(normalized['nama_siswa']).trim(),
        nisn: nisn || null,
        nis: normalized['nis'] ? String(normalized['nis']).trim() : null,
        birthPlace: normalized['tempat_lahir'] ? String(normalized['tempat_lahir']).trim() : null,
        birthDate: normalized['tanggal_lahir'] ? new Date(normalized['tanggal_lahir']) : null,
        gender: normalized['jenis_kelamin'] ? String(normalized['jenis_kelamin']).trim().charAt(0).toUpperCase() : null,
        parentName: normalized['nama_orang_tua'] ? String(normalized['nama_orang_tua']).trim() : null,
        academicYear: normalized['tahun_ajaran'] ? String(normalized['tahun_ajaran']).trim() : null,
        className: normalized['kelas'] ? String(normalized['kelas']).trim() : null,
      });
    }

    // Cek NISN duplikat di database
    if (nisnSet.size > 0) {
      const existingNisns = await prisma.student.findMany({
        where: {
          tenantId: req.user!.tenantId,
          nisn: { in: Array.from(nisnSet) },
          deletedAt: null,
        },
        select: { nisn: true },
      });

      for (const existing of existingNisns) {
        if (existing.nisn) {
          errors.push({
            row: 0,
            field: 'nisn',
            message: `NISN ${existing.nisn} sudah ada di database`,
          });
        }
      }
    }

    // Jika ada error, kembalikan preview tanpa insert
    if (errors.length > 0) {
      res.status(422).json({
        message: 'Validasi gagal. Perbaiki data lalu upload ulang.',
        errors,
        validCount: validRows.length,
        errorCount: errors.length,
        preview: validRows.slice(0, 5), // Preview 5 data valid pertama
      });
      return;
    }

    // Insert semua data valid
    const result = await prisma.student.createMany({
      data: validRows,
      skipDuplicates: true,
    });

    res.status(201).json({
      message: `${result.count} siswa berhasil diimport`,
      imported: result.count,
      total: rawData.length,
    });
  } catch (error) {
    console.error('Import students error:', error);
    res.status(500).json({ error: 'Terjadi kesalahan server' });
  }
});

/**
 * DELETE /api/students/:id (soft delete)
 */
router.delete('/:id', async (req: Request, res: Response) => {
  try {
    const existing = await prisma.student.findFirst({
      where: { id: req.params.id, tenantId: req.user!.tenantId, deletedAt: null },
    });

    if (!existing) {
      res.status(404).json({ error: 'Siswa tidak ditemukan' });
      return;
    }

    await prisma.student.update({
      where: { id: req.params.id },
      data: { deletedAt: new Date() },
    });

    res.json({ message: 'Data siswa berhasil dihapus' });
  } catch (error) {
    console.error('Delete student error:', error);
    res.status(500).json({ error: 'Terjadi kesalahan server' });
  }
});

export default router;
