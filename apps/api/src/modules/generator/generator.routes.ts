import { Router, Request, Response } from 'express';
import { authenticate } from '../../middleware/auth';
import { setTenantContext } from '../../middleware/tenant';
import { prisma } from '../../config/database';
import { Queue } from 'bullmq';
import redisConnection from '../../config/redis';

const router = Router();
router.use(authenticate, setTenantContext);

// BullMQ Queue
const pdfQueue = new Queue('pdf-generation', { connection: redisConnection });

/**
 * POST /api/generate
 * Start bulk PDF generation job
 */
router.post('/', async (req: Request, res: Response) => {
  try {
    const { templateId, studentIds, issuedDate } = req.body;

    if (!templateId || !studentIds?.length) {
      res.status(400).json({ error: 'templateId dan studentIds wajib diisi' });
      return;
    }

    // Verify template ownership
    const template = await prisma.template.findFirst({
      where: { id: templateId, tenantId: req.user!.tenantId, deletedAt: null },
    });
    if (!template) {
      res.status(404).json({ error: 'Template tidak ditemukan' });
      return;
    }

    // Create job record
    const job = await prisma.generateJob.create({
      data: {
        tenantId: req.user!.tenantId,
        templateId,
        createdBy: req.user!.userId,
        totalCount: studentIds.length,
        status: 'pending',
      },
    });

    // Add to BullMQ queue
    await pdfQueue.add('generate-pdfs', {
      jobId: job.id,
      tenantId: req.user!.tenantId,
      templateId,
      studentIds,
      issuedDate: issuedDate || new Date().toISOString().split('T')[0],
    }, {
      jobId: job.id,
      attempts: 3,
      backoff: { type: 'exponential', delay: 5000 },
    });

    res.status(202).json({
      message: 'Proses generate dimulai',
      jobId: job.id,
      totalCount: studentIds.length,
    });
  } catch (error) {
    console.error('Generate error:', error);
    res.status(500).json({ error: 'Terjadi kesalahan server' });
  }
});

/**
 * GET /api/generate/jobs
 * List generation job history
 */
router.get('/jobs', async (req: Request, res: Response) => {
  try {
    const jobs = await prisma.generateJob.findMany({
      where: { tenantId: req.user!.tenantId },
      include: { template: { select: { name: true } } },
      orderBy: { createdAt: 'desc' },
      take: 20,
    });
    res.json({ jobs });
  } catch (error) {
    console.error('List jobs error:', error);
    res.status(500).json({ error: 'Terjadi kesalahan server' });
  }
});

/**
 * GET /api/generate/jobs/:id
 * Get job status & progress
 */
router.get('/jobs/:id', async (req: Request, res: Response) => {
  try {
    const job = await prisma.generateJob.findFirst({
      where: { id: req.params.id, tenantId: req.user!.tenantId },
      include: {
        template: { select: { name: true } },
        certificates: { select: { id: true, uniqueCode: true, studentSnapshot: true, pdfUrl: true } },
      },
    });

    if (!job) {
      res.status(404).json({ error: 'Job tidak ditemukan' });
      return;
    }

    res.json({ job });
  } catch (error) {
    console.error('Get job error:', error);
    res.status(500).json({ error: 'Terjadi kesalahan server' });
  }
});

export default router;
