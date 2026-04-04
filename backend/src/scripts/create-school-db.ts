/**
 * Create a new school database.
 *
 * Usage:
 *   npx ts-node src/scripts/create-school-db.ts --code SCH002 --name "New School" --admin-email admin@sch002.com
 */

import { execSync } from 'child_process';
import path from 'path';
import bcrypt from 'bcrypt';

// We can't import Prisma clients until they're generated, so use raw pg for DB creation
import { Client } from 'pg';

async function main() {
  const args = process.argv.slice(2);
  const getArg = (flag: string) => {
    const idx = args.indexOf(flag);
    return idx !== -1 ? args[idx + 1] : undefined;
  };

  const code = getArg('--code')?.toUpperCase();
  const name = getArg('--name') || `School ${code}`;
  const adminEmail = getArg('--admin-email') || `admin@${code?.toLowerCase()}.com`;
  const adminPassword = getArg('--admin-password') || 'test';

  if (!code) {
    console.error('Usage: ts-node create-school-db.ts --code SCH002 [--name "Name"] [--admin-email email]');
    process.exit(1);
  }

  const dbName = `school_${code.toLowerCase()}`;
  const dbUser = process.env.DB_USER || 'sundeep.kathi';
  const dbHost = process.env.DB_HOST || 'localhost';
  const dbPort = parseInt(process.env.DB_PORT || '5432');

  console.log(`\n🏫 Creating school: ${name} (${code})`);
  console.log(`   Database: ${dbName}`);

  // 1. Create the PostgreSQL database
  console.log('\n1️⃣  Creating database...');
  const pg = new Client({ host: dbHost, port: dbPort, user: dbUser, database: 'postgres' });
  await pg.connect();

  const exists = await pg.query(`SELECT 1 FROM pg_database WHERE datname = $1`, [dbName]);
  if (exists.rows.length > 0) {
    console.log(`   Database "${dbName}" already exists, skipping creation.`);
  } else {
    await pg.query(`CREATE DATABASE "${dbName}"`);
    console.log(`   ✅ Database "${dbName}" created.`);
  }
  await pg.end();

  // 2. Run school schema migration
  console.log('\n2️⃣  Running schema migration...');
  const schemaPath = path.join(__dirname, '../../prisma/schema-school.prisma');
  const schoolDbUrl = `postgresql://${dbUser}@${dbHost}:${dbPort}/${dbName}`;

  execSync(
    `DATABASE_URL="${schoolDbUrl}" SCHOOL_DATABASE_URL="${schoolDbUrl}" npx prisma migrate deploy --schema="${schemaPath}"`,
    { stdio: 'inherit', cwd: path.join(__dirname, '../..') },
  );
  console.log('   ✅ Migration complete.');

  // 3. Seed default data (roles + admin user)
  console.log('\n3️⃣  Seeding default data...');

  // Dynamically import the school client after migration
  const { PrismaClient: SchoolClient } = require('../../node_modules/.prisma/school-client');
  const schoolPrisma = new SchoolClient({
    datasources: { db: { url: schoolDbUrl } },
  });

  // Create roles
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

  for (const r of rolesData) {
    await schoolPrisma.role.upsert({ where: { name: r.name }, update: { code: r.code }, create: r });
  }

  // Create school record
  const school = await schoolPrisma.school.create({
    data: { name, email: adminEmail },
  });

  // Create admin user
  const adminRole = await schoolPrisma.role.findUnique({ where: { name: 'ADMIN' } });
  const pw = await bcrypt.hash(adminPassword, 10);

  await schoolPrisma.user.create({
    data: {
      schoolId: school.id,
      email: adminEmail,
      username: 'admin',
      password: pw,
      name: 'School Admin',
      roleId: adminRole!.id,
      isActive: true,
    },
  });

  await schoolPrisma.$disconnect();
  console.log(`   ✅ Roles + admin user created (${adminEmail} / ${adminPassword})`);

  // 4. Register in master DB
  console.log('\n4️⃣  Registering in master DB...');
  const { PrismaClient: MasterClient } = require('../../node_modules/.prisma/master-client');
  const masterPrisma = new MasterClient({
    datasources: { db: { url: process.env.MASTER_DATABASE_URL } },
  });

  await masterPrisma.tenant.upsert({
    where: { code },
    update: { name, dbName, dbHost, dbPort: dbPort, dbUser },
    create: {
      code,
      name,
      dbName,
      dbHost,
      dbPort,
      dbUser,
      isActive: true,
    },
  });

  await masterPrisma.$disconnect();
  console.log(`   ✅ Tenant "${code}" registered in master DB.`);

  console.log(`\n🎉 School "${name}" (${code}) is ready!`);
  console.log(`   DB: ${dbName}`);
  console.log(`   Admin: ${adminEmail} / ${adminPassword}`);
  console.log(`   Login with tenant code: ${code}\n`);
}

main().catch((e) => {
  console.error('❌ Error:', e);
  process.exit(1);
});
