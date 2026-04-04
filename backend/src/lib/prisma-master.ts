import { PrismaClient } from '../../node_modules/.prisma/master-client';

let masterPrisma: PrismaClient;

export function getMasterPrisma(): PrismaClient {
  if (!masterPrisma) {
    masterPrisma = new PrismaClient({
      datasources: {
        db: { url: process.env.MASTER_DATABASE_URL },
      },
    });
  }
  return masterPrisma;
}

export { PrismaClient as MasterPrismaClient } from '../../node_modules/.prisma/master-client';
