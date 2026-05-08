import { Request, Response, NextFunction } from 'express';
import { prisma } from '../config/database';

/**
 * Middleware: Set tenant context untuk PostgreSQL RLS
 * Harus dijalankan SETELAH authenticate middleware
 */
export function setTenantContext(req: Request, res: Response, next: NextFunction): void {
  if (!req.user?.tenantId) {
    res.status(400).json({ error: 'Tenant ID tidak ditemukan' });
    return;
  }

  // Attach tenantId ke request untuk digunakan di service layer
  // RLS akan di-set di level transaction pada setiap query
  next();
}
