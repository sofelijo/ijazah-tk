import { Router, Request, Response } from 'express';
import { authenticate } from '../../middleware/auth';
import { setTenantContext } from '../../middleware/tenant';
import { prisma } from '../../config/database';
import { imageUpload } from '../../middleware/upload';

const router = Router();
router.use(authenticate, setTenantContext);

/**
 * GET /api/templates
 * List all templates for current tenant
 */
router.get('/', async (req: Request, res: Response) => {
  try {
    const templates = await prisma.template.findMany({
      where: {
        tenantId: req.user!.tenantId,
        deletedAt: null,
      },
      orderBy: { createdAt: 'desc' },
    });

    res.json({ templates });
  } catch (error) {
    console.error('List templates error:', error);
    res.status(500).json({ error: 'Terjadi kesalahan server' });
  }
});

/**
 * GET /api/templates/:id
 * Get single template detail
 */
router.get('/:id', async (req: Request, res: Response) => {
  try {
    const template = await prisma.template.findFirst({
      where: {
        id: req.params.id,
        tenantId: req.user!.tenantId,
        deletedAt: null,
      },
    });

    if (!template) {
      res.status(404).json({ error: 'Template tidak ditemukan' });
      return;
    }

    res.json({ template });
  } catch (error) {
    console.error('Get template error:', error);
    res.status(500).json({ error: 'Terjadi kesalahan server' });
  }
});

/**
 * POST /api/templates
 * Create new template
 */
router.post('/', async (req: Request, res: Response) => {
  try {
    const { name, description, pageOrientation, pageWidthMm, pageHeightMm, fieldsConfig } = req.body;

    const template = await prisma.template.create({
      data: {
        tenantId: req.user!.tenantId,
        name,
        description,
        pageOrientation: pageOrientation || 'landscape',
        pageWidthMm: pageWidthMm || 330,
        pageHeightMm: pageHeightMm || 215,
        fieldsConfig: fieldsConfig || [],
      },
    });

    res.status(201).json({ message: 'Template berhasil dibuat', template });
  } catch (error) {
    console.error('Create template error:', error);
    res.status(500).json({ error: 'Terjadi kesalahan server' });
  }
});

/**
 * PUT /api/templates/:id
 * Update template (name, fields_config, etc)
 */
router.put('/:id', async (req: Request, res: Response) => {
  try {
    // Verify ownership
    const existing = await prisma.template.findFirst({
      where: { id: req.params.id, tenantId: req.user!.tenantId, deletedAt: null },
    });

    if (!existing) {
      res.status(404).json({ error: 'Template tidak ditemukan' });
      return;
    }

    const { name, description, pageOrientation, pageWidthMm, pageHeightMm, fieldsConfig, isActive } = req.body;

    const template = await prisma.template.update({
      where: { id: req.params.id },
      data: {
        ...(name && { name }),
        ...(description !== undefined && { description }),
        ...(pageOrientation && { pageOrientation }),
        ...(pageWidthMm && { pageWidthMm }),
        ...(pageHeightMm && { pageHeightMm }),
        ...(fieldsConfig && { fieldsConfig }),
        ...(isActive !== undefined && { isActive }),
      },
    });

    res.json({ message: 'Template berhasil diperbarui', template });
  } catch (error) {
    console.error('Update template error:', error);
    res.status(500).json({ error: 'Terjadi kesalahan server' });
  }
});

/**
 * POST /api/templates/:id/background
 * Upload background image for template
 */
router.post('/:id/background', imageUpload.single('background'), async (req: Request, res: Response) => {
  try {
    if (!req.file) {
      res.status(400).json({ error: 'File gambar wajib diupload' });
      return;
    }

    // Verify ownership
    const existing = await prisma.template.findFirst({
      where: { id: req.params.id, tenantId: req.user!.tenantId, deletedAt: null },
    });

    if (!existing) {
      res.status(404).json({ error: 'Template tidak ditemukan' });
      return;
    }

    // TODO: Upload to MinIO/S3 storage
    // For now, save local path
    const backgroundUrl = `/uploads/${req.file.filename}`;

    const template = await prisma.template.update({
      where: { id: req.params.id },
      data: { backgroundImageUrl: backgroundUrl },
    });

    res.json({ message: 'Background berhasil diupload', template });
  } catch (error) {
    console.error('Upload background error:', error);
    res.status(500).json({ error: 'Terjadi kesalahan server' });
  }
});

/**
 * DELETE /api/templates/:id (soft delete)
 */
router.delete('/:id', async (req: Request, res: Response) => {
  try {
    const existing = await prisma.template.findFirst({
      where: { id: req.params.id, tenantId: req.user!.tenantId, deletedAt: null },
    });

    if (!existing) {
      res.status(404).json({ error: 'Template tidak ditemukan' });
      return;
    }

    await prisma.template.update({
      where: { id: req.params.id },
      data: { deletedAt: new Date() },
    });

    res.json({ message: 'Template berhasil dihapus' });
  } catch (error) {
    console.error('Delete template error:', error);
    res.status(500).json({ error: 'Terjadi kesalahan server' });
  }
});

export default router;
