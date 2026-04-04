/**
 * ENTERPRISE SECURITY CONFIGURATION
 * Environment variables validation and security configuration
 * Security Level: MAXIMUM
 */

import { z } from 'zod';
import * as crypto from 'crypto';
import * as path from 'path';

// Security-first environment schema with strict validation
const environmentSchema = z.object({
  // Application Environment
  NODE_ENV: z.enum(['development', 'staging', 'production']).default('development'),
  PORT: z.string().transform(Number).pipe(z.number().min(3000).max(65535)).default('8000'),
  HOST: z.string().ip().default('0.0.0.0'),
  
  // Database Configuration - PostgreSQL ONLY for security
  DATABASE_URL: z.string().url().startsWith('postgresql://'),
  DATABASE_SSL: z.enum(['require', 'prefer', 'disable']).default('require'),
  DATABASE_POOL_MIN: z.string().transform(Number).pipe(z.number().min(2)).default('10'),
  DATABASE_POOL_MAX: z.string().transform(Number).pipe(z.number().max(100)).default('50'),
  DATABASE_CONNECTION_TIMEOUT: z.string().transform(Number).pipe(z.number().min(5000)).default('30000'),
  DATABASE_IDLE_TIMEOUT: z.string().transform(Number).pipe(z.number().min(10000)).default('600000'),
  
  // Redis Configuration for session store and caching
  REDIS_URL: z.string().url().startsWith('redis://'),
  REDIS_PASSWORD: z.string().min(32).optional(),
  REDIS_TLS: z.enum(['true', 'false']).default('true'),
  REDIS_CLUSTER_MODE: z.enum(['true', 'false']).default('false'),
  
  // JWT Security Configuration
  JWT_SECRET: z.string().min(64), // 512-bit minimum
  JWT_ACCESS_EXPIRY: z.string().default('15m'),
  JWT_REFRESH_EXPIRY: z.string().default('7d'),
  JWT_ALGORITHM: z.enum(['RS256', 'ES256']).default('RS256'),
  JWT_ISSUER: z.string().min(1),
  JWT_AUDIENCE: z.string().min(1),
  
  // RSA Key Pairs for JWT signing (production requirement)
  JWT_PRIVATE_KEY: z.string().min(1000), // Base64 encoded private key
  JWT_PUBLIC_KEY: z.string().min(200), // Base64 encoded public key
  
  // Encryption Configuration
  ENCRYPTION_KEY: z.string().length(64), // 256-bit AES key (hex)
  ENCRYPTION_ALGORITHM: z.enum(['aes-256-gcm', 'aes-256-cbc']).default('aes-256-gcm'),
  HASH_SALT_ROUNDS: z.string().transform(Number).pipe(z.number().min(12).max(16)).default('14'),
  
  // Password Security
  PASSWORD_MIN_LENGTH: z.string().transform(Number).pipe(z.number().min(8)).default('12'),
  PASSWORD_REQUIRE_UPPERCASE: z.enum(['true', 'false']).default('true'),
  PASSWORD_REQUIRE_LOWERCASE: z.enum(['true', 'false']).default('true'),
  PASSWORD_REQUIRE_NUMBERS: z.enum(['true', 'false']).default('true'),
  PASSWORD_REQUIRE_SYMBOLS: z.enum(['true', 'false']).default('true'),
  PASSWORD_MAX_AGE_DAYS: z.string().transform(Number).pipe(z.number().min(30).max(365)).default('90'),
  
  // Rate Limiting Configuration
  RATE_LIMIT_GLOBAL: z.string().transform(Number).pipe(z.number().min(100)).default('1000'), // requests per minute
  RATE_LIMIT_LOGIN: z.string().transform(Number).pipe(z.number().min(5).max(20)).default('5'), // login attempts per minute
  RATE_LIMIT_API: z.string().transform(Number).pipe(z.number().min(50)).default('100'), // API requests per minute per user
  RATE_LIMIT_UPLOAD: z.string().transform(Number).pipe(z.number().min(1).max(10)).default('5'), // file uploads per minute
  
  // Security Headers and CORS
  CORS_ORIGIN: z.string().url().array().optional(),
  CORS_CREDENTIALS: z.enum(['true', 'false']).default('true'),
  SECURITY_HSTS_MAX_AGE: z.string().transform(Number).default('31536000'), // 1 year
  SECURITY_CSP_POLICY: z.string().optional(),
  
  // Session Security
  SESSION_SECRET: z.string().min(64),
  SESSION_MAX_AGE: z.string().transform(Number).default('86400000'), // 24 hours
  SESSION_ROLLING: z.enum(['true', 'false']).default('true'),
  SESSION_SECURE: z.enum(['true', 'false']).default('true'),
  SESSION_HTTP_ONLY: z.enum(['true', 'false']).default('true'),
  SESSION_SAME_SITE: z.enum(['strict', 'lax', 'none']).default('strict'),
  
  // Two-Factor Authentication
  TOTP_SERVICE_NAME: z.string().default('Smart School'),
  TOTP_WINDOW: z.string().transform(Number).pipe(z.number().min(1).max(5)).default('2'),
  BACKUP_CODE_LENGTH: z.string().transform(Number).pipe(z.number().min(8)).default('10'),
  
  // File Upload Security
  UPLOAD_MAX_SIZE: z.string().transform(Number).default('10485760'), // 10MB
  UPLOAD_ALLOWED_TYPES: z.string().default('image/jpeg,image/png,application/pdf,text/plain'),
  UPLOAD_DESTINATION: z.string().default('./uploads'),
  UPLOAD_VIRUS_SCAN: z.enum(['true', 'false']).default('true'),
  UPLOAD_QUARANTINE_PATH: z.string().default('./quarantine'),
  
  // AWS Configuration (for production)
  AWS_REGION: z.string().default('us-east-1'),
  AWS_ACCESS_KEY_ID: z.string().optional(),
  AWS_SECRET_ACCESS_KEY: z.string().optional(),
  AWS_S3_BUCKET: z.string().optional(),
  AWS_S3_ENCRYPTION: z.enum(['AES256', 'aws:kms']).default('aws:kms'),
  AWS_KMS_KEY_ID: z.string().optional(),
  
  // Email Configuration
  SMTP_HOST: z.string().optional(),
  SMTP_PORT: z.string().transform(Number).pipe(z.number().min(25).max(587)).default('587'),
  SMTP_SECURE: z.enum(['true', 'false']).default('true'),
  SMTP_USER: z.string().optional(),
  SMTP_PASS: z.string().optional(),
  EMAIL_FROM: z.string().email().optional(),
  EMAIL_RATE_LIMIT: z.string().transform(Number).default('100'), // emails per hour
  
  // SMS Configuration (Twilio)
  TWILIO_ACCOUNT_SID: z.string().optional(),
  TWILIO_AUTH_TOKEN: z.string().optional(),
  TWILIO_PHONE_NUMBER: z.string().optional(),
  SMS_RATE_LIMIT: z.string().transform(Number).default('10'), // SMS per hour
  
  // Monitoring and Logging
  LOG_LEVEL: z.enum(['error', 'warn', 'info', 'debug']).default('info'),
  LOG_FORMAT: z.enum(['json', 'pretty']).default('json'),
  LOG_MAX_FILES: z.string().transform(Number).default('30'),
  LOG_MAX_SIZE: z.string().default('100m'),
  AUDIT_LOG_ENABLED: z.enum(['true', 'false']).default('true'),
  
  // APM and Monitoring
  NEW_RELIC_LICENSE_KEY: z.string().optional(),
  NEW_RELIC_APP_NAME: z.string().optional(),
  ELASTIC_APM_SERVER_URL: z.string().url().optional(),
  ELASTIC_APM_SECRET_TOKEN: z.string().optional(),
  
  // Security Scanning
  SNYK_TOKEN: z.string().optional(),
  CLAMAV_HOST: z.string().default('localhost'),
  CLAMAV_PORT: z.string().transform(Number).default('3310'),
  
  // Backup and Recovery
  BACKUP_ENCRYPTION_KEY: z.string().min(64).optional(),
  BACKUP_RETENTION_DAYS: z.string().transform(Number).default('90'),
  BACKUP_SCHEDULE: z.string().default('0 2 * * *'), // Daily at 2 AM
  
  // Feature Flags
  FEATURE_TWO_FACTOR: z.enum(['true', 'false']).default('true'),
  FEATURE_BIOMETRIC_AUTH: z.enum(['true', 'false']).default('true'),
  FEATURE_AUDIT_LOG: z.enum(['true', 'false']).default('true'),
  FEATURE_REAL_TIME: z.enum(['true', 'false']).default('true'),
  FEATURE_MOBILE_PUSH: z.enum(['true', 'false']).default('true'),
  
  // Development Only
  DEV_DISABLE_AUTH: z.enum(['true', 'false']).default('false'),
  DEV_MOCK_EXTERNAL: z.enum(['true', 'false']).default('false'),
  DEV_SEED_DATA: z.enum(['true', 'false']).default('false'),
});

// Type inference from schema
export type Environment = z.infer<typeof environmentSchema>;

class EnvironmentConfig {
  private static instance: EnvironmentConfig;
  private env: Environment;
  private secrets: Map<string, string> = new Map();

  private constructor() {
    this.validateAndLoadEnvironment();
  }

  public static getInstance(): EnvironmentConfig {
    if (!EnvironmentConfig.instance) {
      EnvironmentConfig.instance = new EnvironmentConfig();
    }
    return EnvironmentConfig.instance;
  }

  private validateAndLoadEnvironment(): void {
    try {
      // Parse and validate environment
      this.env = environmentSchema.parse(process.env);
      
      // Security validations for production
      if (this.env.NODE_ENV === 'production') {
        this.validateProductionSecurity();
      }
      
      // Load and validate cryptographic keys
      this.validateCryptographicKeys();
      
      // Initialize security secrets
      this.initializeSecrets();
      
      console.log('✅ Environment configuration validated successfully');
      console.log(`🔐 Security Level: ${this.getSecurityLevel()}`);
      
    } catch (error) {
      console.error('❌ Environment validation failed:', error);
      process.exit(1);
    }
  }

  private validateProductionSecurity(): void {
    const productionRequirements = [
      { check: this.env.DATABASE_SSL === 'require', error: 'Database SSL is required in production' },
      { check: this.env.REDIS_TLS === 'true', error: 'Redis TLS is required in production' },
      { check: this.env.SESSION_SECURE === 'true', error: 'Secure sessions required in production' },
      { check: this.env.JWT_ALGORITHM === 'RS256', error: 'RS256 JWT algorithm required in production' },
      { check: this.env.UPLOAD_VIRUS_SCAN === 'true', error: 'Virus scanning required in production' },
      { check: this.env.AUDIT_LOG_ENABLED === 'true', error: 'Audit logging required in production' },
      { check: this.env.DEV_DISABLE_AUTH === 'false', error: 'Authentication cannot be disabled in production' },
    ];

    const violations = productionRequirements.filter(req => !req.check);
    if (violations.length > 0) {
      console.error('🚨 SECURITY VIOLATIONS DETECTED:');
      violations.forEach(v => console.error(`  - ${v.error}`));
      throw new Error('Production security requirements not met');
    }
  }

  private validateCryptographicKeys(): void {
    // Validate JWT keys
    if (!this.isValidBase64(this.env.JWT_PRIVATE_KEY)) {
      throw new Error('Invalid JWT private key format');
    }
    if (!this.isValidBase64(this.env.JWT_PUBLIC_KEY)) {
      throw new Error('Invalid JWT public key format');
    }

    // Validate encryption key
    if (!/^[0-9a-fA-F]{64}$/.test(this.env.ENCRYPTION_KEY)) {
      throw new Error('Encryption key must be 64 hex characters (256-bit)');
    }

    // Validate secrets entropy
    if (this.calculateEntropy(this.env.JWT_SECRET) < 4.5) {
      throw new Error('JWT secret has insufficient entropy');
    }
    if (this.calculateEntropy(this.env.SESSION_SECRET) < 4.5) {
      throw new Error('Session secret has insufficient entropy');
    }
  }

  private initializeSecrets(): void {
    // Store sensitive configuration in secure map
    this.secrets.set('jwt_private_key', Buffer.from(this.env.JWT_PRIVATE_KEY, 'base64').toString());
    this.secrets.set('jwt_public_key', Buffer.from(this.env.JWT_PUBLIC_KEY, 'base64').toString());
    this.secrets.set('encryption_key', Buffer.from(this.env.ENCRYPTION_KEY, 'hex'));
    this.secrets.set('master_key', this.deriveKey(this.env.JWT_SECRET + this.env.SESSION_SECRET));
  }

  private isValidBase64(str: string): boolean {
    try {
      return Buffer.from(str, 'base64').toString('base64') === str;
    } catch {
      return false;
    }
  }

  private calculateEntropy(str: string): number {
    const freq: Record<string, number> = {};
    for (const char of str) {
      freq[char] = (freq[char] || 0) + 1;
    }
    
    let entropy = 0;
    for (const count of Object.values(freq)) {
      const p = count / str.length;
      entropy -= p * Math.log2(p);
    }
    
    return entropy;
  }

  private deriveKey(input: string): string {
    return crypto.pbkdf2Sync(input, 'smart-school-salt', 100000, 32, 'sha256').toString('hex');
  }

  private getSecurityLevel(): string {
    const features = [
      this.env.FEATURE_TWO_FACTOR === 'true',
      this.env.FEATURE_AUDIT_LOG === 'true',
      this.env.JWT_ALGORITHM === 'RS256',
      this.env.DATABASE_SSL === 'require',
      this.env.UPLOAD_VIRUS_SCAN === 'true',
    ];
    
    const enabledCount = features.filter(f => f).length;
    
    if (enabledCount >= 5) return 'MAXIMUM SECURITY';
    if (enabledCount >= 4) return 'HIGH SECURITY';
    if (enabledCount >= 3) return 'MEDIUM SECURITY';
    return 'BASIC SECURITY';
  }

  // Public getters for configuration
  public get(): Environment {
    return { ...this.env };
  }

  public getSecret(key: string): string | undefined {
    return this.secrets.get(key);
  }

  public isDevelopment(): boolean {
    return this.env.NODE_ENV === 'development';
  }

  public isProduction(): boolean {
    return this.env.NODE_ENV === 'production';
  }

  public isStaging(): boolean {
    return this.env.NODE_ENV === 'staging';
  }

  // Security configuration getters
  public getDatabaseConfig() {
    return {
      connectionString: this.env.DATABASE_URL,
      ssl: this.env.DATABASE_SSL !== 'disable',
      pool: {
        min: this.env.DATABASE_POOL_MIN,
        max: this.env.DATABASE_POOL_MAX,
      },
      acquireConnectionTimeout: this.env.DATABASE_CONNECTION_TIMEOUT,
      idleTimeoutMillis: this.env.DATABASE_IDLE_TIMEOUT,
    };
  }

  public getRedisConfig() {
    return {
      url: this.env.REDIS_URL,
      password: this.env.REDIS_PASSWORD,
      tls: this.env.REDIS_TLS === 'true',
      retryDelayOnFailover: 100,
      enableReadyCheck: false,
      maxRetriesPerRequest: 3,
    };
  }

  public getJWTConfig() {
    return {
      algorithm: this.env.JWT_ALGORITHM,
      expiresIn: this.env.JWT_ACCESS_EXPIRY,
      refreshExpiresIn: this.env.JWT_REFRESH_EXPIRY,
      issuer: this.env.JWT_ISSUER,
      audience: this.env.JWT_AUDIENCE,
      privateKey: this.getSecret('jwt_private_key'),
      publicKey: this.getSecret('jwt_public_key'),
    };
  }

  public getRateLimitConfig() {
    return {
      global: this.env.RATE_LIMIT_GLOBAL,
      login: this.env.RATE_LIMIT_LOGIN,
      api: this.env.RATE_LIMIT_API,
      upload: this.env.RATE_LIMIT_UPLOAD,
    };
  }

  public getSecurityConfig() {
    return {
      encryption: {
        algorithm: this.env.ENCRYPTION_ALGORITHM,
        key: this.getSecret('encryption_key'),
      },
      password: {
        minLength: this.env.PASSWORD_MIN_LENGTH,
        requireUppercase: this.env.PASSWORD_REQUIRE_UPPERCASE === 'true',
        requireLowercase: this.env.PASSWORD_REQUIRE_LOWERCASE === 'true',
        requireNumbers: this.env.PASSWORD_REQUIRE_NUMBERS === 'true',
        requireSymbols: this.env.PASSWORD_REQUIRE_SYMBOLS === 'true',
        maxAgeDays: this.env.PASSWORD_MAX_AGE_DAYS,
        saltRounds: this.env.HASH_SALT_ROUNDS,
      },
      session: {
        secret: this.env.SESSION_SECRET,
        maxAge: this.env.SESSION_MAX_AGE,
        rolling: this.env.SESSION_ROLLING === 'true',
        secure: this.env.SESSION_SECURE === 'true',
        httpOnly: this.env.SESSION_HTTP_ONLY === 'true',
        sameSite: this.env.SESSION_SAME_SITE,
      },
    };
  }
}

// Export singleton instance
export const config = EnvironmentConfig.getInstance();
export default config;