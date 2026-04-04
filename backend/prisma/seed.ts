import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcrypt';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Starting database seed...');

  const pw = await bcrypt.hash('test', 10);

  // ============================================
  // 1. Super Admin (separate table)
  // ============================================
  await prisma.superAdmin.upsert({
    where: { email: 'sundeep@superadmin.com' },
    update: {},
    create: { email: 'sundeep@superadmin.com', name: 'Sundeep Kathi', password: pw, isActive: true },
  });

  // ============================================
  // 2. Tenant
  // ============================================
  const tenant = await prisma.tenant.upsert({
    where: { code: 'SCH001' },
    update: {},
    create: {
      code: 'SCH001',
      name: 'Smart School',
      email: 'info@smartschool.com',
      phone: '9876543210',
      address: '123 Education Lane',
      subscriptionPlan: 'premium',
      isActive: true,
    },
  });

  // ============================================
  // 3. School
  // ============================================
  let school = await prisma.school.findFirst();
  if (!school) {
    school = await prisma.school.create({
      data: { name: 'Smart School Campus', address: '123 Education Lane', city: 'Hyderabad', state: 'Telangana', country: 'India', pincode: '500001', phone: '9876543210', email: 'info@smartschool.com' },
    });
  }

  // ============================================
  // 4. Roles
  // ============================================
  const rolesData = [
    { name: 'SUPERADMIN', code: 'superadmin', description: 'Super Administrator' },
    { name: 'ADMIN', code: 'admin', description: 'School Administrator' },
    { name: 'PRINCIPAL', code: 'principal', description: 'Principal' },
    { name: 'MANAGEMENT', code: 'management', description: 'Management' },
    { name: 'TEACHER', code: 'teacher', description: 'Teacher' },
    { name: 'STUDENT', code: 'student', description: 'Student' },
    { name: 'PARENT', code: 'parent', description: 'Parent/Guardian' },
    { name: 'STAFF', code: 'staff', description: 'Non-teaching Staff' },
    { name: 'VENDOR', code: 'vendor', description: 'Vendor' },
    { name: 'TRANSPORT', code: 'transport', description: 'Transport Manager' },
  ];

  const roles: Record<string, any> = {};
  for (const r of rolesData) {
    roles[r.code] = await prisma.role.upsert({ where: { name: r.name }, update: { code: r.code }, create: r });
  }

  // ============================================
  // 5. Users — all password: "test"
  // ============================================
  const users = [
    { email: 'sundeep@admin.com',       username: 'sundeep',   name: 'Sundeep',        role: 'superadmin' },
    { email: 'sundeep@school.com',      username: 'sundeepa',  name: 'Sundeep Admin',  role: 'admin' },
    { email: 'avinash@school.com',      username: 'avinash',   name: 'Avinash',        role: 'principal' },
    { email: 'sundeepm@school.com',     username: 'sundeepm',  name: 'Sundeep M',      role: 'management' },
    { email: 'divya@school.com',        username: 'divya',     name: 'Divya',          role: 'teacher' },
    { email: 'gowthami@school.com',     username: 'gowthami',  name: 'Gowthami',      role: 'teacher' },
    { email: 'aneesha@school.com',      username: 'aneesha',   name: 'Aneesha',        role: 'student' },
    { email: 'shourya@school.com',      username: 'shourya',   name: 'Shourya',        role: 'student' },
    { email: 'bhanu@school.com',        username: 'bhanu',     name: 'Bhanu',          role: 'parent' },
    { email: 'sundeepv@school.com',     username: 'sundeepv',  name: 'Sundeep V',      role: 'vendor' },
    { email: 'sundeept@school.com',     username: 'sundeept',  name: 'Sundeep T',      role: 'transport' },
  ];

  const createdUsers: Record<string, any> = {};

  for (const u of users) {
    createdUsers[u.username] = await prisma.user.upsert({
      where: { email: u.email },
      update: {},
      create: {
        tenantId: u.role === 'superadmin' ? null : tenant.id,
        schoolId: u.role === 'superadmin' ? null : school.id,
        email: u.email,
        username: u.username,
        password: pw,
        name: u.name,
        roleId: roles[u.role].id,
        isActive: true,
      },
    });
  }
  console.log('✅ Users created');

  // ============================================
  // 6. Class + Profiles
  // ============================================
  let class10 = await prisma.class.findFirst({ where: { name: '10th Grade' } });
  if (!class10) {
    class10 = await prisma.class.create({ data: { name: '10th Grade', section: 'A', schoolId: school.id } });
  }

  // Student profiles
  for (const name of ['aneesha', 'shourya']) {
    await prisma.studentProfile.upsert({
      where: { userId: createdUsers[name].id },
      update: {},
      create: { userId: createdUsers[name].id, schoolId: school.id, admissionNo: name.toUpperCase() + '001', classId: class10.id },
    });
  }

  // Teacher profiles
  for (const name of ['divya', 'gowthami']) {
    await prisma.teacherProfile.upsert({
      where: { userId: createdUsers[name].id },
      update: {},
      create: { userId: createdUsers[name].id, schoolId: school.id, employeeId: name.toUpperCase() + '001', classId: class10.id },
    });
  }

  // Parent profile
  await prisma.parentProfile.upsert({
    where: { userId: createdUsers['bhanu'].id },
    update: {},
    create: { userId: createdUsers['bhanu'].id, occupation: 'Engineer' },
  });

  // Management profile
  await prisma.managementProfile.upsert({
    where: { userId: createdUsers['sundeepm'].id },
    update: {},
    create: { userId: createdUsers['sundeepm'].id, designation: 'Director' },
  });

  // Vendor profile
  await prisma.vendorProfile.upsert({
    where: { userId: createdUsers['sundeepv'].id },
    update: {},
    create: { userId: createdUsers['sundeepv'].id, companyName: 'School Supplies Co', vendorType: 'supplies' },
  });

  console.log('✅ Profiles created');

  // ============================================
  // Summary
  // ============================================
  console.log('\n📋 LOGIN CREDENTIALS (password for ALL: test)');
  console.log('='.repeat(55));
  console.log('Tenant Code: SCH001');
  console.log('');
  console.log('  sundeep    | sundeep@admin.com    | Super Admin');
  console.log('  sundeepa   | sundeep@school.com   | Admin');
  console.log('  avinash    | avinash@school.com   | Principal');
  console.log('  sundeepm   | sundeepm@school.com  | Management');
  console.log('  divya      | divya@school.com     | Teacher');
  console.log('  gowthami   | gowthami@school.com  | Teacher');
  console.log('  aneesha    | aneesha@school.com   | Student');
  console.log('  shourya    | shourya@school.com   | Student');
  console.log('  bhanu      | bhanu@school.com     | Parent');
  console.log('  sundeepv   | sundeepv@school.com  | Vendor');
  console.log('  sundeept   | sundeept@school.com  | Transport');
  console.log('='.repeat(55));
}

main()
  .catch((e) => { console.error('❌ Seed error:', e); process.exit(1); })
  .finally(async () => { await prisma.$disconnect(); });
