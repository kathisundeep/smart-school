/**
 * Run Prisma migrations on ALL school databases.
 *
 * Usage:
 *   npx ts-node src/scripts/migrate-all.ts
 */

import { execSync } from 'child_process';
import path from 'path';

async function main() {
  // Connect to master DB to get all tenants
  const { PrismaClient: MasterClient } = require('../../node_modules/.prisma/master-client');
  const master = new MasterClient({
    datasources: { db: { url: process.env.MASTER_DATABASE_URL } },
  });

  const tenants = await master.tenant.findMany({ where: { isActive: true } });
  await master.$disconnect();

  if (tenants.length === 0) {
    console.log('No active tenants found.');
    return;
  }

  console.log(`\n🔄 Migrating ${tenants.length} school database(s)...\n`);

  const schemaPath = path.join(__dirname, '../../prisma/schema-school.prisma');
  const results: { code: string; success: boolean; error?: string }[] = [];

  for (const t of tenants) {
    const password = t.dbPassword ? `:${t.dbPassword}` : '';
    const url = `postgresql://${t.dbUser}${password}@${t.dbHost}:${t.dbPort}/${t.dbName}`;

    try {
      console.log(`  📦 ${t.code} (${t.dbName})...`);
      execSync(
        `DATABASE_URL="${url}" SCHOOL_DATABASE_URL="${url}" npx prisma migrate deploy --schema="${schemaPath}"`,
        { stdio: 'pipe', cwd: path.join(__dirname, '../..') },
      );
      console.log(`     ✅ Done`);
      results.push({ code: t.code, success: true });
    } catch (err: any) {
      console.log(`     ❌ Failed: ${err.message?.slice(0, 100)}`);
      results.push({ code: t.code, success: false, error: err.message });
    }
  }

  // Summary
  const succeeded = results.filter(r => r.success).length;
  const failed = results.filter(r => !r.success);

  console.log(`\n📊 Results: ${succeeded}/${results.length} succeeded`);
  if (failed.length > 0) {
    console.log('   Failed:');
    for (const f of failed) {
      console.log(`     - ${f.code}: ${f.error?.slice(0, 80)}`);
    }
  }
  console.log('');
}

main().catch((e) => {
  console.error('❌ Error:', e);
  process.exit(1);
});
