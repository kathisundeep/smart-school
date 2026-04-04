import bcrypt from 'bcrypt';

async function main() {
  const { PrismaClient } = require('../node_modules/.prisma/master-client');
  const prisma = new PrismaClient({
    datasources: { db: { url: process.env.MASTER_DATABASE_URL } },
  });

  console.log('🌱 Seeding master DB...');

  const pw = await bcrypt.hash('test', 10);

  // Super Admin
  await prisma.superAdmin.upsert({
    where: { email: 'sundeep@admin.com' },
    update: {},
    create: { email: 'sundeep@admin.com', name: 'Sundeep Kathi', password: pw, isActive: true },
  });
  console.log('✅ Super Admin: sundeep@admin.com / test');

  // Register SCH001 tenant
  await prisma.tenant.upsert({
    where: { code: 'SCH001' },
    update: {},
    create: {
      code: 'SCH001',
      name: 'Smart School',
      email: 'info@smartschool.com',
      phone: '9876543210',
      address: '123 Education Lane, Hyderabad',
      dbHost: 'localhost',
      dbPort: 5432,
      dbName: 'school_sch001',
      dbUser: 'sundeep.kathi',
      isActive: true,
    },
  });
  console.log('✅ Tenant SCH001 → school_sch001');

  await prisma.$disconnect();
  console.log('🎉 Master DB seeded!\n');
}

main().catch((e) => { console.error('❌', e); process.exit(1); });
