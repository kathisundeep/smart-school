import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcrypt';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Starting multi-tenant seed...');

  // Create Super Admin
  const hashedPassword = await bcrypt.hash('SuperAdmin@123', 10);
  
  const superAdmin = await prisma.superAdmin.upsert({
    where: { email: 'admin@smartschool.com' },
    update: {},
    create: {
      email: 'admin@smartschool.com',
      name: 'Super Administrator',
      password: hashedPassword,
      isActive: true,
    },
  });

  console.log('✅ Super Admin created:', superAdmin.email);

  // Create Tenants
  const tenant1 = await prisma.tenant.upsert({
    where: { code: 'SCH001' },
    update: {},
    create: {
      code: 'SCH001',
      name: 'Demo School',
      contactEmail: 'admin@demoschool.edu',
      contactPhone: '+1-555-0123',
      address: '123 Education Lane, Learning City, LC 12345',
      subscriptionPlan: 'premium',
      subscriptionStartDate: new Date(),
      subscriptionEndDate: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000), // 1 year
      isActive: true,
    },
  });

  console.log('✅ Tenant created:', tenant1.name);

  // Create School for Tenant
  const school1 = await prisma.school.upsert({
    where: { id: 1 },
    update: {},
    create: {
      tenantId: tenant1.id,
      name: 'Demo School Campus',
      address: '123 Education Lane',
      city: 'Learning City',
      state: 'LC',
      country: 'USA',
      zipCode: '12345',
      phone: '+1-555-0123',
      email: 'info@demoschool.edu',
      website: 'https://demoschool.edu',
      logo: null,
      establishedDate: new Date('2000-01-01'),
      principalName: 'Dr. Jane Smith',
      boardAffiliation: 'State Board',
      studentCapacity: 1000,
      teacherCapacity: 100,
      isActive: true,
    },
  });

  console.log('✅ School created:', school1.name);

  // Create base permissions
  const modules = ['students', 'teachers', 'attendance', 'fees', 'exams', 'library', 'transport'];
  const actions = ['view', 'create', 'update', 'delete'];
  
  for (const module of modules) {
    for (const action of actions) {
      await prisma.permission.upsert({
        where: {
          module_resource_action: {
            module,
            resource: module,
            action,
          },
        },
        update: {},
        create: {
          module,
          resource: module,
          action,
          description: `Can ${action} ${module}`,
        },
      });
    }
  }

  console.log('✅ Permissions created');

  // Create Roles
  const adminRole = await prisma.role.upsert({
    where: { 
      tenantId_name: {
        tenantId: tenant1.id,
        name: 'ADMIN'
      }
    },
    update: {},
    create: {
      tenantId: tenant1.id,
      name: 'ADMIN',
      description: 'School Administrator',
      isSystemRole: true,
    },
  });

  const teacherRole = await prisma.role.upsert({
    where: { 
      tenantId_name: {
        tenantId: tenant1.id,
        name: 'TEACHER'
      }
    },
    update: {},
    create: {
      tenantId: tenant1.id,
      name: 'TEACHER',
      description: 'Teacher',
      isSystemRole: true,
    },
  });

  const studentRole = await prisma.role.upsert({
    where: { 
      tenantId_name: {
        tenantId: tenant1.id,
        name: 'STUDENT'
      }
    },
    update: {},
    create: {
      tenantId: tenant1.id,
      name: 'STUDENT',
      description: 'Student',
      isSystemRole: true,
    },
  });

  const parentRole = await prisma.role.upsert({
    where: { 
      tenantId_name: {
        tenantId: tenant1.id,
        name: 'PARENT'
      }
    },
    update: {},
    create: {
      tenantId: tenant1.id,
      name: 'PARENT',
      description: 'Parent/Guardian',
      isSystemRole: true,
    },
  });

  console.log('✅ Roles created');

  // Create Classes
  const class10A = await prisma.class.create({
    data: {
      schoolId: school1.id,
      name: '10th Grade',
      section: 'A',
      academicYearId: 1,
    },
  });

  console.log('✅ Classes created');

  // Create Admin User
  const adminUser = await prisma.user.upsert({
    where: { email: 'admin@school.edu' },
    update: {},
    create: {
      tenantId: tenant1.id,
      schoolId: school1.id,
      username: 'admin',
      email: 'admin@school.edu',
      password: await bcrypt.hash('Admin@123', 10),
      firstName: 'Admin',
      lastName: 'User',
      roleId: adminRole.id,
      isActive: true,
      emailVerified: true,
    },
  });

  // Create Teacher
  const teacherUser = await prisma.user.upsert({
    where: { email: 'teacher@school.edu' },
    update: {},
    create: {
      tenantId: tenant1.id,
      schoolId: school1.id,
      username: 'teacher1',
      email: 'teacher@school.edu',
      password: await bcrypt.hash('Teacher@123', 10),
      firstName: 'John',
      lastName: 'Doe',
      roleId: teacherRole.id,
      isActive: true,
      emailVerified: true,
    },
  });

  const teacherProfile = await prisma.teacherProfile.create({
    data: {
      userId: teacherUser.id,
      schoolId: school1.id,
      employeeId: 'TCH001',
      department: 'Mathematics',
      qualification: 'M.Sc Mathematics, B.Ed',
      experience: 10,
      specialization: 'Algebra',
      joinDate: new Date('2020-01-01'),
    },
  });

  // Create Student
  const studentUser = await prisma.user.upsert({
    where: { email: 'student@school.edu' },
    update: {},
    create: {
      tenantId: tenant1.id,
      schoolId: school1.id,
      username: 'student1',
      email: 'student@school.edu',
      password: await bcrypt.hash('Student@123', 10),
      firstName: 'Jane',
      lastName: 'Smith',
      roleId: studentRole.id,
      isActive: true,
      emailVerified: true,
    },
  });

  const studentProfile = await prisma.studentProfile.create({
    data: {
      userId: studentUser.id,
      schoolId: school1.id,
      admissionNumber: 'STU001',
      classId: class10A.id,
      rollNumber: '1',
      dateOfBirth: new Date('2008-05-15'),
      gender: 'Female',
      bloodGroup: 'O+',
      admissionDate: new Date('2023-04-01'),
      guardianName: 'Robert Smith',
      guardianRelation: 'Father',
      guardianPhone: '+1-555-0124',
      guardianEmail: 'parent@example.com',
      address: '456 Student Street',
      city: 'Learning City',
      state: 'LC',
      zipCode: '12345',
    },
  });

  // Create Parent
  const parentUser = await prisma.user.upsert({
    where: { email: 'parent@example.com' },
    update: {},
    create: {
      tenantId: tenant1.id,
      schoolId: school1.id,
      username: 'parent1',
      email: 'parent@example.com',
      password: await bcrypt.hash('Parent@123', 10),
      firstName: 'Robert',
      lastName: 'Smith',
      roleId: parentRole.id,
      isActive: true,
      emailVerified: true,
    },
  });

  const parentProfile = await prisma.parentProfile.create({
    data: {
      userId: parentUser.id,
      schoolId: school1.id,
      occupation: 'Software Engineer',
      annualIncome: '80000',
      educationLevel: 'Masters',
    },
  });

  // Link parent to student
  await prisma.parentStudent.create({
    data: {
      parentId: parentProfile.id,
      studentId: studentProfile.id,
      relationship: 'Father',
    },
  });

  console.log('✅ Users created');
  console.log('\n📋 Login Credentials:');
  console.log('====================');
  console.log('Super Admin:');
  console.log('  Email: admin@smartschool.com');
  console.log('  Password: SuperAdmin@123');
  console.log('\nTenant Users (SCH001):');
  console.log('  Admin: admin@school.edu / Admin@123');
  console.log('  Teacher: teacher@school.edu / Teacher@123 (or Employee ID: TCH001)');
  console.log('  Student: student@school.edu / Student@123 (or Admission No: STU001)');
  console.log('  Parent: parent@example.com / Parent@123');
}

main()
  .catch((e) => {
    console.error('❌ Error during seed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });