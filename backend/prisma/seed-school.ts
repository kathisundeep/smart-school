import bcrypt from 'bcrypt';

async function main() {
  const dbUrl = process.env.SCHOOL_DATABASE_URL || 'postgresql://sundeep.kathi@localhost:5432/school_sch001';
  const { PrismaClient } = require('../node_modules/.prisma/school-client');
  const prisma = new PrismaClient({ datasources: { db: { url: dbUrl } } });

  console.log(`🌱 Seeding school DB (${dbUrl.split('/').pop()})...`);

  const pw = await bcrypt.hash('test', 10);

  // Roles
  const rolesData = [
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
  console.log('✅ Roles created');

  // School
  let school = await prisma.school.findFirst();
  if (!school) {
    school = await prisma.school.create({
      data: { name: 'Smart School Campus', address: '123 Education Lane', city: 'Hyderabad', state: 'Telangana', country: 'India', pincode: '500001', phone: '9876543210', email: 'info@smartschool.com' },
    });
  }
  console.log('✅ School created');

  // Users — all password: "test"
  const users = [
    { email: 'sundeep@school.com',     username: 'sundeepa',  name: 'Sundeep Admin',  role: 'admin' },
    { email: 'avinash@school.com',     username: 'avinash',   name: 'Avinash',        role: 'principal' },
    { email: 'sundeepm@school.com',    username: 'sundeepm',  name: 'Sundeep M',      role: 'management' },
    { email: 'divya@school.com',       username: 'divya',     name: 'Divya',          role: 'teacher' },
    { email: 'gowthami@school.com',    username: 'gowthami',  name: 'Gowthami',      role: 'teacher' },
    { email: 'aneesha@school.com',     username: 'aneesha',   name: 'Aneesha',        role: 'student' },
    { email: 'shourya@school.com',     username: 'shourya',   name: 'Shourya',        role: 'student' },
    { email: 'bhanu@school.com',       username: 'bhanu',     name: 'Bhanu',          role: 'parent' },
    { email: 'sundeepv@school.com',    username: 'sundeepv',  name: 'Sundeep V',      role: 'vendor' },
    { email: 'sundeept@school.com',    username: 'sundeept',  name: 'Sundeep T',      role: 'transport' },
  ];

  const createdUsers: Record<string, any> = {};
  for (const u of users) {
    createdUsers[u.username] = await prisma.user.upsert({
      where: { email: u.email },
      update: {},
      create: {
        schoolId: school!.id,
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

  // Class
  let class10 = await prisma.class.findFirst({ where: { name: '10th Grade' } });
  if (!class10) {
    class10 = await prisma.class.create({ data: { name: '10th Grade', section: 'A', schoolId: school!.id } });
  }

  // Profiles
  for (const name of ['aneesha', 'shourya']) {
    await prisma.studentProfile.upsert({
      where: { userId: createdUsers[name].id },
      update: {},
      create: { userId: createdUsers[name].id, schoolId: school!.id, admissionNo: name.toUpperCase() + '001', classId: class10!.id },
    });
  }

  for (const name of ['divya', 'gowthami']) {
    await prisma.teacherProfile.upsert({
      where: { userId: createdUsers[name].id },
      update: {},
      create: { userId: createdUsers[name].id, schoolId: school!.id, employeeId: name.toUpperCase() + '001', classId: class10!.id },
    });
  }

  await prisma.parentProfile.upsert({
    where: { userId: createdUsers['bhanu'].id },
    update: {},
    create: { userId: createdUsers['bhanu'].id, occupation: 'Engineer' },
  });

  await prisma.managementProfile.upsert({
    where: { userId: createdUsers['sundeepm'].id },
    update: {},
    create: { userId: createdUsers['sundeepm'].id, designation: 'Director' },
  });

  await prisma.vendorProfile.upsert({
    where: { userId: createdUsers['sundeepv'].id },
    update: {},
    create: { userId: createdUsers['sundeepv'].id, companyName: 'School Supplies Co', vendorType: 'supplies' },
  });

  console.log('✅ Profiles created');

  await prisma.$disconnect();

  console.log('\n📋 LOGIN CREDENTIALS (password: test)');
  console.log('='.repeat(50));
  for (const u of users) {
    console.log(`  ${u.username.padEnd(12)} | ${u.email.padEnd(24)} | ${u.role}`);
  }
  console.log('='.repeat(50));
  console.log('🎉 School DB seeded!\n');
}

main().catch((e) => { console.error('❌', e); process.exit(1); });
