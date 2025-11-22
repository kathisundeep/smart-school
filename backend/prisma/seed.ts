import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcrypt';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Starting database seed...');

  try {
    // First, create SUPERADMIN role if it doesn't exist
    let superAdminRole = await prisma.role.findFirst({
      where: { name: 'SUPERADMIN' }
    });

    if (!superAdminRole) {
      superAdminRole = await prisma.role.create({
        data: {
          name: 'SUPERADMIN',
          description: 'Super Administrator with full system access'
        }
      });
      console.log('✅ SUPERADMIN role created');
    }

    // Create Super Admin user
    const hashedPassword = await bcrypt.hash('SuperAdmin@123', 10);
    
    const existingSuperAdmin = await prisma.user.findFirst({
      where: {
        OR: [
          { email: 'admin@superadmin.com' },
          { username: 'superadmin' }
        ]
      }
    });

    if (!existingSuperAdmin) {
      const superAdmin = await prisma.user.create({
        data: {
          email: 'admin@superadmin.com',
          username: 'superadmin',
          password: hashedPassword,
          name: 'Super Admin',
          phone: '+1234567890',
          roleId: superAdminRole.id,
          isActive: true
        }
      });
      console.log('✅ Super Admin created:', superAdmin.email);
    } else {
      console.log('ℹ️  Super Admin already exists');
    }

    console.log('🎉 Database seed completed!');
  } catch (error) {
    console.error('❌ Error during seeding:', error);
    throw error;
  }
}

main()
  .catch((e) => {
    console.error('❌ Seed error:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });