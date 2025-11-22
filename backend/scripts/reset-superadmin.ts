import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcrypt';

const prisma = new PrismaClient();

async function resetSuperAdmin() {
  try {
    // Find the super admin user
    const superAdmin = await prisma.user.findFirst({
      where: {
        OR: [
          { email: 'admin@superadmin.com' },
          { username: 'superadmin' }
        ]
      },
      include: {
        role: true
      }
    });

    if (!superAdmin) {
      console.log('❌ Super admin user not found');
      return;
    }

    console.log('Found user:', {
      id: superAdmin.id,
      email: superAdmin.email,
      username: superAdmin.username,
      role: superAdmin.role.name,
      isActive: superAdmin.isActive
    });

    // Update password
    const newPassword = 'SuperAdmin@123';
    const hashedPassword = await bcrypt.hash(newPassword, 10);

    await prisma.user.update({
      where: { id: superAdmin.id },
      data: { 
        password: hashedPassword,
        isActive: true
      }
    });

    console.log('✅ Password reset successfully');
    console.log('Login credentials:');
    console.log('Email:', superAdmin.email);
    console.log('Username:', superAdmin.username);
    console.log('Password:', newPassword);
    console.log('Role:', superAdmin.role.name);

  } catch (error) {
    console.error('❌ Error:', error);
  } finally {
    await prisma.$disconnect();
  }
}

resetSuperAdmin();