import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcrypt';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Creating Super Admin user...');

  // Create Super Admin role if it doesn't exist
  const superAdminRole = await prisma.role.upsert({
    where: { name: 'SUPERADMIN' },
    update: {},
    create: { 
      name: 'SUPERADMIN', 
      description: 'System Super Administrator' 
    },
  });

  // Create Super Admin user
  const hashedPassword = await bcrypt.hash('SuperAdmin@123', 10);
  
  const superAdmin = await prisma.user.upsert({
    where: { email: 'admin@smartschool.com' },
    update: {},
    create: {
      email: 'admin@smartschool.com',
      username: 'superadmin',
      password: hashedPassword,
      name: 'Super Administrator',
      roleId: superAdminRole.id,
      isActive: true,
    },
  });

  console.log('✅ Super Admin created:');
  console.log('   Email: admin@smartschool.com');
  console.log('   Username: superadmin');
  console.log('   Password: SuperAdmin@123');
}

main()
  .catch((e) => {
    console.error('❌ Error during seed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });