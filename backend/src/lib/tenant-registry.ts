import { PrismaClient as SchoolPrismaClient } from '../../node_modules/.prisma/school-client';
import { getMasterPrisma } from './prisma-master';

interface TenantInfo {
  id: number;
  code: string;
  name: string;
  dbHost: string;
  dbPort: number;
  dbName: string;
  dbUser: string;
  dbPassword: string | null;
}

interface CachedClient {
  prisma: SchoolPrismaClient;
  lastUsed: number;
}

const MAX_CLIENTS = 50;
const IDLE_TIMEOUT_MS = 30 * 60 * 1000; // 30 minutes

class TenantRegistry {
  private clients = new Map<string, CachedClient>();
  private tenants = new Map<string, TenantInfo>();

  /**
   * Load all active tenants from master DB into memory.
   * Call this on startup and when a new school is added.
   */
  async loadTenants(): Promise<void> {
    const master = getMasterPrisma();
    const rows = await master.tenant.findMany({ where: { isActive: true } });

    this.tenants.clear();
    for (const t of rows) {
      this.tenants.set(t.code, {
        id: t.id,
        code: t.code,
        name: t.name,
        dbHost: t.dbHost,
        dbPort: t.dbPort,
        dbName: t.dbName,
        dbUser: t.dbUser,
        dbPassword: t.dbPassword,
      });
    }

    console.log(`✅ Loaded ${this.tenants.size} tenant(s) from master DB`);
    for (const [code, t] of this.tenants) {
      console.log(`   - ${code}: ${t.name} → ${t.dbName}`);
    }
  }

  /**
   * Get tenant info by code (e.g. "SCH001").
   */
  getTenantInfo(code: string): TenantInfo | undefined {
    return this.tenants.get(code.toUpperCase());
  }

  /**
   * Get or create a PrismaClient for a specific school.
   * Lazy initialization — only connects when first requested.
   */
  getClient(tenantCode: string): SchoolPrismaClient {
    const code = tenantCode.toUpperCase();
    const tenant = this.tenants.get(code);
    if (!tenant) {
      throw new Error(`Unknown tenant: ${code}`);
    }

    // Return existing client if available
    const cached = this.clients.get(code);
    if (cached) {
      cached.lastUsed = Date.now();
      return cached.prisma;
    }

    // Evict idle clients if at capacity
    if (this.clients.size >= MAX_CLIENTS) {
      this.evictIdleClients();
    }

    // Build connection URL
    const password = tenant.dbPassword ? `:${tenant.dbPassword}` : '';
    const url = `postgresql://${tenant.dbUser}${password}@${tenant.dbHost}:${tenant.dbPort}/${tenant.dbName}`;

    const prisma = new SchoolPrismaClient({
      datasources: { db: { url } },
    });

    this.clients.set(code, { prisma, lastUsed: Date.now() });
    console.log(`🔌 Connected to school DB: ${tenant.dbName} (${code})`);

    return prisma;
  }

  /**
   * Disconnect idle clients to free connections.
   */
  private evictIdleClients(): void {
    const now = Date.now();
    for (const [code, cached] of this.clients) {
      if (now - cached.lastUsed > IDLE_TIMEOUT_MS) {
        cached.prisma.$disconnect();
        this.clients.delete(code);
        console.log(`🔌 Disconnected idle school DB: ${code}`);
      }
    }
  }

  /**
   * Disconnect all clients. Call on shutdown.
   */
  async disconnectAll(): Promise<void> {
    for (const [code, cached] of this.clients) {
      await cached.prisma.$disconnect();
      console.log(`🔌 Disconnected: ${code}`);
    }
    this.clients.clear();
  }

  /**
   * List all loaded tenant codes.
   */
  listTenants(): TenantInfo[] {
    return Array.from(this.tenants.values());
  }
}

// Singleton
export const tenantRegistry = new TenantRegistry();
export { SchoolPrismaClient };
