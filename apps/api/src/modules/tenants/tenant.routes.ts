import { Router, Request, Response } from 'express';
import { authenticate } from '../../middleware/auth';
import { setTenantContext } from '../../middleware/tenant';
import { prisma, withTenantContext } from '../../config/database';
import { imageUpload } from '../../middleware/upload';

const router = Router();
router.use(authenticate, setTenantContext);

/**
 * GET /api/tenants/profile
 * Get tenant profile
 */
router.get('/profile', async (req: Request, res: Response) => {
  try {
    const tenant = await prisma.tenant.findUnique({
      where: { id: req.user!.tenantId },
    });

    if (!tenant) {
      res.status(404).json({ error: 'Tenant tidak ditemukan' });
      return;
    }

    res.json({ tenant });
  } catch (error) {
    console.error('Get tenant error:', error);
    res.status(500).json({ error: 'Terjadi kesalahan server' });
  }
});

/**
 * PUT /api/tenants/profile
 * Update tenant profile
 */
router.put('/profile', async (req: Request, res: Response) => {
  try {
    const { name, npsn, address, phone, email, headMasterName, headMasterNip } = req.body;

    const tenant = await prisma.tenant.update({
      where: { id: req.user!.tenantId },
      data: {
        ...(name && { name }),
        ...(npsn !== undefined && { npsn }),
        ...(address !== undefined && { address }),
        ...(phone !== undefined && { phone }),
        ...(email !== undefined && { email }),
        ...(headMasterName !== undefined && { headMasterName }),
        ...(headMasterNip !== undefined && { headMasterNip }),
      },
    });

    res.json({ message: 'Profil berhasil diperbarui', tenant });
  } catch (error) {
    console.error('Update tenant error:', error);
    res.status(500).json({ error: 'Terjadi kesalahan server' });
  }
});

/**
 * POST /api/tenants/profile/logo
 * Upload tenant logo
 */
router.post('/profile/logo', imageUpload.single('logo'), async (req: Request, res: Response) => {
  try {
    if (!req.file) {
      res.status(400).json({ error: 'File logo wajib diupload' });
      return;
    }

    const logoUrl = `/uploads/${req.file.filename}`;
    const tenant = await prisma.tenant.update({
      where: { id: req.user!.tenantId },
      data: { logoUrl },
    });

    res.json({ message: 'Logo berhasil diupload', tenant });
  } catch (error) {
    console.error('Upload tenant logo error:', error);
    res.status(500).json({ error: 'Terjadi kesalahan server' });
  }
});

export default router;
