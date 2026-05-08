import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Seeding database...');

  // Create demo tenant
  const tenant = await prisma.tenant.upsert({
    where: { npsn: '12345678' },
    update: {},
    create: {
      name: 'TK Harapan Bangsa',
      npsn: '12345678',
      address: 'Jl. Pendidikan No. 1, Jakarta',
      phone: '021-12345678',
      email: 'info@tkharapanbangsa.sch.id',
      headMasterName: 'Ibu Sri Wahyuni, S.Pd',
      headMasterNip: '197501012005012001',
    },
  });

  // Create demo admin user
  const passwordHash = await bcrypt.hash('password123', 12);
  await prisma.user.upsert({
    where: { id: '00000000-0000-0000-0000-000000000001' },
    update: {},
    create: {
      id: '00000000-0000-0000-0000-000000000001',
      tenantId: tenant.id,
      email: 'admin@tkharapanbangsa.sch.id',
      passwordHash,
      fullName: 'Admin TK',
      role: 'admin',
    },
  });

  // Create demo students
  const students = [
    { fullName: 'Ahmad Rizky Pratama', nisn: '3001234001', birthPlace: 'Jakarta', birthDate: new Date('2019-03-15'), gender: 'L', parentName: 'Budi Pratama', academicYear: '2025/2026', className: 'B1' },
    { fullName: 'Siti Aisyah Putri', nisn: '3001234002', birthPlace: 'Bandung', birthDate: new Date('2019-07-22'), gender: 'P', parentName: 'Hendra Wijaya', academicYear: '2025/2026', className: 'B1' },
    { fullName: 'Muhammad Farhan', nisn: '3001234003', birthPlace: 'Surabaya', birthDate: new Date('2019-01-10'), gender: 'L', parentName: 'Agus Setiawan', academicYear: '2025/2026', className: 'B2' },
  ];

  for (const student of students) {
    await prisma.student.upsert({
      where: { tenantId_nisn_deletedAt: { tenantId: tenant.id, nisn: student.nisn, deletedAt: new Date(0) } },
      update: {},
      create: { tenantId: tenant.id, ...student },
    });
  }

  console.log('✅ Seed completed');
  console.log(`   Tenant: ${tenant.name} (${tenant.id})`);
  console.log(`   Login: admin@tkharapanbangsa.sch.id / password123`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
