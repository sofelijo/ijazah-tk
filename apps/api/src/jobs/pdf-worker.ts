import { Worker, Job } from 'bullmq';
import redisConnection from '../config/redis';
import { prisma } from '../config/database';
import { io } from '../app';
import { v4 as uuidv4 } from 'uuid';
import archiver from 'archiver';
import path from 'path';
import { storageService } from '../services/storage.service';
import { QrcodeService } from '../services/qrcode.service';
import { PdfService, FieldConfig } from '../services/pdf.service';
import fs from 'fs';

interface PdfJobData {
  jobId: string;
  tenantId: string;
  templateId: string;
  studentIds: string[];
  issuedDate: string;
}

/**
 * BullMQ Worker: Proses generate PDF ijazah secara massal
 */
const pdfWorker = new Worker('pdf-generation', async (job: Job<PdfJobData>) => {
  const { jobId, tenantId, templateId, studentIds, issuedDate } = job.data;

  console.log(`[PDF Worker] Starting job ${jobId}, ${studentIds.length} certificates`);

  // Update job status to processing
  await prisma.generateJob.update({
    where: { id: jobId },
    data: { status: 'processing', startedAt: new Date() },
  });

  // Get template
  const template = await prisma.template.findUnique({
    where: { id: templateId },
  });

  if (!template) {
    throw new Error('Template tidak ditemukan');
  }

  let processedCount = 0;
  let failedCount = 0;
  const errorLog: any[] = [];

  for (const studentId of studentIds) {
    try {
      // Get student data
      const student = await prisma.student.findUnique({
        where: { id: studentId },
      });

      if (!student) {
        failedCount++;
        errorLog.push({ studentId, error: 'Siswa tidak ditemukan' });
        continue;
      }

      // Generate unique code for certificate
      const uniqueCode = `CERT-${uuidv4().substring(0, 8).toUpperCase()}`;

      // Actual PDF generation
      if (!template.backgroundImageUrl) {
         throw new Error('Template tidak memiliki background image');
      }

      const verificationUrl = `${process.env.FRONTEND_URL || 'http://localhost:3000'}/verify/${uniqueCode}`;
      const qrCodeBuffer = await QrcodeService.generateVerificationQR(verificationUrl);
      
      const studentDataPayload = {
        nama_siswa: student.fullName,
        nisn: student.nisn,
        nis: student.nis,
        tempat_lahir: student.birthPlace,
        tanggal_lahir: student.birthDate ? student.birthDate.toISOString().split('T')[0] : '', // Could be formatted better
        jenis_kelamin: student.gender,
        nama_orang_tua: student.parentName,
        tahun_ajaran: student.academicYear,
        kelas: student.className,
        tanggal_terbit: issuedDate,
        nomor_ijazah: uniqueCode, // fallback if needed
      };

      const pdfBuffer = await PdfService.generateCertificate(
        template.backgroundImageUrl,
        template.fieldsConfig as any as FieldConfig[],
        studentDataPayload,
        qrCodeBuffer
      );

      // Upload PDF to storage
      const pdfFilename = `ijazah_${student.nisn || student.id}_${uniqueCode}.pdf`;
      const pdfUrl = await storageService.uploadBuffer(pdfBuffer, pdfFilename, 'application/pdf');

      // Create certificate record
      await prisma.certificate.create({
        data: {
          tenantId,
          generateJobId: jobId,
          studentId,
          templateId,
          uniqueCode,
          issuedDate: new Date(issuedDate),
          studentSnapshot: {
            fullName: student.fullName,
            nisn: student.nisn,
            nis: student.nis,
            birthPlace: student.birthPlace,
            birthDate: student.birthDate,
            gender: student.gender,
            parentName: student.parentName,
            academicYear: student.academicYear,
            className: student.className,
          },
          pdfUrl: pdfUrl,
        },
      });

      processedCount++;

      // Update progress in DB
      await prisma.generateJob.update({
        where: { id: jobId },
        data: { processedCount, failedCount, errorLog },
      });

      // Emit progress via WebSocket
      io?.to(`job:${jobId}`).emit('job-progress', {
        jobId,
        processedCount,
        failedCount,
        totalCount: studentIds.length,
        percentage: Math.round((processedCount / studentIds.length) * 100),
      });

    } catch (err: any) {
      failedCount++;
      errorLog.push({ studentId, error: err.message });
    }
  }

  // Bundle all PDFs into ZIP
  let zipUrl: string | null = null;
  if (processedCount > 0) {
    try {
      // Find all generated certificates for this job
      const certs = await prisma.certificate.findMany({
        where: { generateJobId: jobId }
      });
      
      const zipFilename = `ijazah_massal_${jobId}.zip`;
      const zipPath = path.join(process.env.UPLOAD_DIR || './uploads', zipFilename);
      
      const output = fs.createWriteStream(zipPath);
      const archive = archiver('zip', { zlib: { level: 9 } });
      
      const zipPromise = new Promise((resolve, reject) => {
        output.on('close', () => resolve(true));
        archive.on('error', reject);
      });

      archive.pipe(output);

      // Fetch each PDF buffer and append to zip
      for (const cert of certs) {
        if (cert.pdfUrl) {
           try {
             const certBuffer = await storageService.getBufferFromUrl(cert.pdfUrl);
             const snapshot = cert.studentSnapshot as any;
             const name = `Ijazah_${snapshot?.nisn || cert.id}.pdf`;
             archive.append(certBuffer, { name });
           } catch (err) {
             console.error('Failed to append to zip:', cert.pdfUrl);
           }
        }
      }
      
      await archive.finalize();
      await zipPromise;
      
      // We can also upload the zip to MinIO if needed, but for now we serve it directly
      zipUrl = `/uploads/${zipFilename}`;
      
    } catch (err) {
      console.error('Failed to bundle ZIP:', err);
    }
  }

  // Update job as completed
  await prisma.generateJob.update({
    where: { id: jobId },
    data: {
      status: failedCount === studentIds.length ? 'failed' : 'completed',
      processedCount,
      failedCount,
      errorLog,
      outputZipUrl: zipUrl,
      completedAt: new Date(),
    },
  });

  // Emit completion via WebSocket
  io?.to(`job:${jobId}`).emit('job-completed', {
    jobId,
    status: failedCount === studentIds.length ? 'failed' : 'completed',
    processedCount,
    failedCount,
  });

  console.log(`[PDF Worker] Job ${jobId} completed: ${processedCount} success, ${failedCount} failed`);

}, {
  connection: redisConnection,
  concurrency: 2, // Process 2 jobs at a time
});

pdfWorker.on('failed', (job, err) => {
  console.error(`[PDF Worker] Job ${job?.id} failed:`, err.message);
});

export default pdfWorker;
