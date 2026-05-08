import { Router, Request, Response } from 'express';
import { prisma } from '../../config/database';

const router = Router();

/**
 * GET /verify/:uniqueCode
 * Public endpoint - Verifikasi keaslian ijazah via QR Code
 */
router.get('/:uniqueCode', async (req: Request, res: Response) => {
  try {
    const { uniqueCode } = req.params;

    const certificate = await prisma.certificate.findUnique({
      where: { uniqueCode },
      include: {
        tenant: {
          select: { name: true, npsn: true, address: true, logoUrl: true },
        },
        template: {
          select: { name: true },
        },
      },
    });

    if (!certificate) {
      res.status(404).json({
        valid: false,
        message: 'Sertifikat tidak ditemukan. Kode tidak valid.',
      });
      return;
    }

    // Increment verified count
    await prisma.certificate.update({
      where: { id: certificate.id },
      data: { verifiedCount: { increment: 1 } },
    });

    res.json({
      valid: true,
      message: 'Sertifikat VALID dan terverifikasi',
      certificate: {
        uniqueCode: certificate.uniqueCode,
        certificateNumber: certificate.certificateNumber,
        issuedDate: certificate.issuedDate,
        student: certificate.studentSnapshot,
        school: certificate.tenant,
        templateName: certificate.template.name,
        verifiedCount: certificate.verifiedCount + 1,
      },
    });
  } catch (error) {
    console.error('Verify error:', error);
    res.status(500).json({ error: 'Terjadi kesalahan server' });
  }
});

export default router;
