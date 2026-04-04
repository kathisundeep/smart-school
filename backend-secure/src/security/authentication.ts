/**
 * ENTERPRISE AUTHENTICATION SYSTEM
 * Multi-factor authentication with biometric support
 * Security Level: MAXIMUM - Military Grade
 */

import { SignJWT, jwtVerify, JWTPayload } from 'jose';
import * as argon2 from 'argon2';
import * as speakeasy from 'speakeasy';
import * as QRCode from 'qrcode';
import * as crypto from 'crypto';
import { config } from '../config/environment';
import { databaseConfig, SecureQueryBuilder } from '../config/database';
import { AuditLogger } from '../logging/audit-logger';
import { SecurityValidator } from './input-validator';

interface UserCredentials {
  email: string;
  password: string;
  tenantId: number;
  deviceId?: string;
  deviceFingerprint?: string;
  biometricData?: string;
  totpToken?: string;
  backupCode?: string;
}

interface AuthenticatedUser {
  id: number;
  email: string;
  tenantId: number;
  role: string;
  permissions: string[];
  sessionId: string;
  deviceId: string;
  lastLogin: Date;
  requiresPasswordChange: boolean;
  requiresTwoFactor: boolean;
  twoFactorEnabled: boolean;
}

interface JWTClaims extends JWTPayload {
  userId: number;
  email: string;
  tenantId: number;
  role: string;
  permissions: string[];
  sessionId: string;
  deviceId: string;
  iat: number;
  exp: number;
  aud: string;
  iss: string;
  type: 'access' | 'refresh';
  security: {
    passwordLastChanged: number;
    lastActivity: number;
    deviceFingerprint: string;
    ipAddress: string;
    riskScore: number;
  };
}

interface AuthenticationResult {
  success: boolean;
  user?: AuthenticatedUser;
  accessToken?: string;
  refreshToken?: string;
  requiresTwoFactor?: boolean;
  totpQRCode?: string;
  backupCodes?: string[];
  error?: string;
  riskAssessment?: RiskAssessment;
  challenges?: AuthChallenge[];
}

interface RiskAssessment {
  score: number; // 0-100
  factors: RiskFactor[];
  action: 'allow' | 'challenge' | 'deny';
  reason: string;
}

interface RiskFactor {
  type: string;
  value: number;
  description: string;
}

interface AuthChallenge {
  type: 'totp' | 'sms' | 'email' | 'biometric' | 'backup_code';
  message: string;
  required: boolean;
  expiresAt: Date;
}

interface DeviceInfo {
  id: string;
  fingerprint: string;
  userAgent: string;
  platform: string;
  trusted: boolean;
  lastSeen: Date;
  ipAddress: string;
  location?: string;
}

export class EnterpriseAuthenticationSystem {
  private knex: any;
  private auditLogger: AuditLogger;
  private validator: SecurityValidator;
  private jwtConfig: any;

  constructor() {
    this.knex = databaseConfig.createConnection();
    this.auditLogger = new AuditLogger();
    this.validator = new SecurityValidator();
    this.jwtConfig = config.getJWTConfig();
  }

  /**
   * PHASE 1: PRIMARY AUTHENTICATION
   * Validates user credentials with advanced security checks
   */
  public async authenticateUser(
    credentials: UserCredentials,
    ipAddress: string,
    userAgent: string
  ): Promise<AuthenticationResult> {
    try {
      // Input validation
      await this.validator.validateAuthCredentials(credentials);

      // Rate limiting check
      await this.checkRateLimiting(credentials.email, ipAddress);

      // Risk assessment
      const riskAssessment = await this.assessAuthenticationRisk(credentials, ipAddress, userAgent);

      if (riskAssessment.action === 'deny') {
        await this.auditLogger.logSecurityEvent('authentication_denied', {
          email: credentials.email,
          reason: riskAssessment.reason,
          riskScore: riskAssessment.score,
          ipAddress,
        });
        return {
          success: false,
          error: 'Authentication denied due to security policy',
          riskAssessment,
        };
      }

      // Fetch user from database
      const user = await this.getUserByEmail(credentials.email, credentials.tenantId);
      if (!user) {
        await this.recordFailedAttempt(credentials.email, ipAddress, 'user_not_found');
        return { success: false, error: 'Invalid credentials' };
      }

      // Account status validation
      const statusValidation = await this.validateAccountStatus(user);
      if (!statusValidation.valid) {
        await this.auditLogger.logSecurityEvent('authentication_blocked', {
          userId: user.id,
          reason: statusValidation.reason,
          ipAddress,
        });
        return { success: false, error: statusValidation.reason };
      }

      // Password verification
      const passwordValid = await this.verifyPassword(credentials.password, user.password_hash);
      if (!passwordValid) {
        await this.recordFailedAttempt(credentials.email, ipAddress, 'invalid_password');
        return { success: false, error: 'Invalid credentials' };
      }

      // Device validation
      const deviceInfo = await this.validateDevice(credentials, ipAddress, userAgent);

      // Check if two-factor authentication is required
      if (user.two_factor_enabled && riskAssessment.action === 'challenge') {
        const challenges = await this.generateAuthChallenges(user, deviceInfo);
        return {
          success: false,
          requiresTwoFactor: true,
          challenges,
          riskAssessment,
        };
      }

      // Password expiration check
      const requiresPasswordChange = await this.checkPasswordExpiration(user);

      // Generate tokens
      const { accessToken, refreshToken } = await this.generateTokens(user, deviceInfo, ipAddress);

      // Create user session
      const session = await this.createUserSession(user, deviceInfo, ipAddress, accessToken);

      // Update last login
      await this.updateLastLogin(user.id, ipAddress, deviceInfo.id);

      await this.auditLogger.logSecurityEvent('authentication_success', {
        userId: user.id,
        sessionId: session.sessionId,
        deviceId: deviceInfo.id,
        ipAddress,
      });

      return {
        success: true,
        user: {
          id: user.id,
          email: user.email,
          tenantId: user.tenant_id,
          role: user.role,
          permissions: user.permissions || [],
          sessionId: session.sessionId,
          deviceId: deviceInfo.id,
          lastLogin: new Date(),
          requiresPasswordChange,
          requiresTwoFactor: false,
          twoFactorEnabled: user.two_factor_enabled,
        },
        accessToken,
        refreshToken,
        riskAssessment,
      };

    } catch (error) {
      console.error('Authentication error:', error);
      await this.auditLogger.logSecurityEvent('authentication_error', {
        email: credentials.email,
        error: error.message,
        ipAddress,
      });
      return { success: false, error: 'Authentication failed' };
    }
  }

  /**
   * PHASE 2: MULTI-FACTOR AUTHENTICATION
   * Validates second factor authentication
   */
  public async verifyTwoFactorAuthentication(
    email: string,
    tenantId: number,
    totpCode?: string,
    backupCode?: string,
    biometricData?: string,
    sessionChallenge?: string
  ): Promise<AuthenticationResult> {
    try {
      const user = await this.getUserByEmail(email, tenantId);
      if (!user) {
        return { success: false, error: 'Invalid session' };
      }

      let verified = false;
      let usedBackupCode = false;

      // TOTP verification
      if (totpCode && user.totp_secret) {
        verified = speakeasy.totp.verify({
          secret: this.decryptTOTPSecret(user.totp_secret),
          token: totpCode,
          window: config.get().TOTP_WINDOW,
        });

        if (verified) {
          await this.auditLogger.logSecurityEvent('totp_verification_success', {
            userId: user.id,
            method: 'totp',
          });
        }
      }

      // Backup code verification
      if (!verified && backupCode) {
        const backupCodes = await this.getBackupCodes(user.id);
        const codeHash = await argon2.hash(backupCode);
        
        const validCode = backupCodes.find(code => 
          code.used === false && argon2.verify(code.code_hash, backupCode)
        );

        if (validCode) {
          verified = true;
          usedBackupCode = true;
          await this.markBackupCodeAsUsed(validCode.id);
          
          await this.auditLogger.logSecurityEvent('backup_code_used', {
            userId: user.id,
            backupCodeId: validCode.id,
          });
        }
      }

      // Biometric verification
      if (!verified && biometricData && user.biometric_data) {
        verified = await this.verifyBiometricData(biometricData, user.biometric_data);
        
        if (verified) {
          await this.auditLogger.logSecurityEvent('biometric_verification_success', {
            userId: user.id,
            method: 'biometric',
          });
        }
      }

      if (!verified) {
        await this.auditLogger.logSecurityEvent('two_factor_verification_failed', {
          userId: user.id,
          attempts: await this.get2FAAttempts(user.id),
        });
        return { success: false, error: 'Invalid verification code' };
      }

      // Generate new backup codes if one was used
      let newBackupCodes;
      if (usedBackupCode) {
        newBackupCodes = await this.generateBackupCodes(user.id);
      }

      return {
        success: true,
        user: {
          id: user.id,
          email: user.email,
          tenantId: user.tenant_id,
          role: user.role,
          permissions: user.permissions || [],
          sessionId: '', // Will be set after full authentication
          deviceId: '',
          lastLogin: new Date(),
          requiresPasswordChange: false,
          requiresTwoFactor: false,
          twoFactorEnabled: true,
        },
        backupCodes: newBackupCodes,
      };

    } catch (error) {
      console.error('Two-factor authentication error:', error);
      return { success: false, error: 'Two-factor authentication failed' };
    }
  }

  /**
   * BIOMETRIC AUTHENTICATION
   * Enterprise-grade biometric authentication
   */
  public async setupBiometricAuthentication(
    userId: number,
    biometricData: string,
    biometricType: 'fingerprint' | 'face' | 'voice'
  ): Promise<{ success: boolean; error?: string }> {
    try {
      // Validate biometric data format and quality
      const validation = await this.validateBiometricData(biometricData, biometricType);
      if (!validation.valid) {
        return { success: false, error: validation.error };
      }

      // Encrypt biometric template
      const encryptedBiometric = await this.encryptBiometricTemplate(biometricData);

      // Store in database
      await this.knex('user_biometric_data').insert({
        user_id: userId,
        biometric_type: biometricType,
        biometric_hash: encryptedBiometric,
        created_at: new Date(),
        is_active: true,
      });

      await this.auditLogger.logSecurityEvent('biometric_enrollment', {
        userId,
        biometricType,
      });

      return { success: true };

    } catch (error) {
      console.error('Biometric setup error:', error);
      return { success: false, error: 'Biometric setup failed' };
    }
  }

  /**
   * TOKEN MANAGEMENT
   * JWT token generation and validation with advanced security
   */
  private async generateTokens(
    user: any,
    deviceInfo: DeviceInfo,
    ipAddress: string
  ): Promise<{ accessToken: string; refreshToken: string }> {
    const now = Math.floor(Date.now() / 1000);
    const sessionId = crypto.randomBytes(32).toString('hex');

    // Access token claims
    const accessClaims: JWTClaims = {
      userId: user.id,
      email: user.email,
      tenantId: user.tenant_id,
      role: user.role,
      permissions: user.permissions || [],
      sessionId,
      deviceId: deviceInfo.id,
      iat: now,
      exp: now + this.parseTimeToSeconds(this.jwtConfig.expiresIn),
      aud: this.jwtConfig.audience,
      iss: this.jwtConfig.issuer,
      type: 'access',
      security: {
        passwordLastChanged: Math.floor(new Date(user.password_changed_at).getTime() / 1000),
        lastActivity: now,
        deviceFingerprint: deviceInfo.fingerprint,
        ipAddress,
        riskScore: 0,
      },
    };

    // Refresh token claims
    const refreshClaims: JWTClaims = {
      ...accessClaims,
      type: 'refresh',
      exp: now + this.parseTimeToSeconds(this.jwtConfig.refreshExpiresIn),
    };

    const privateKey = new TextEncoder().encode(this.jwtConfig.privateKey);

    const accessToken = await new SignJWT(accessClaims)
      .setProtectedHeader({ alg: this.jwtConfig.algorithm })
      .sign(privateKey);

    const refreshToken = await new SignJWT(refreshClaims)
      .setProtectedHeader({ alg: this.jwtConfig.algorithm })
      .sign(privateKey);

    return { accessToken, refreshToken };
  }

  public async verifyToken(token: string): Promise<JWTClaims | null> {
    try {
      const publicKey = new TextEncoder().encode(this.jwtConfig.publicKey);
      
      const { payload } = await jwtVerify(token, publicKey, {
        issuer: this.jwtConfig.issuer,
        audience: this.jwtConfig.audience,
      });

      const claims = payload as JWTClaims;

      // Verify session is still active
      const session = await this.getActiveSession(claims.sessionId);
      if (!session) {
        throw new Error('Session expired or invalid');
      }

      // Security validations
      await this.validateTokenSecurity(claims);

      return claims;

    } catch (error) {
      console.error('Token verification failed:', error);
      return null;
    }
  }

  /**
   * RISK ASSESSMENT ENGINE
   * Advanced risk scoring for authentication attempts
   */
  private async assessAuthenticationRisk(
    credentials: UserCredentials,
    ipAddress: string,
    userAgent: string
  ): Promise<RiskAssessment> {
    const factors: RiskFactor[] = [];
    let totalScore = 0;

    // IP address reputation check
    const ipRisk = await this.assessIPRisk(ipAddress);
    factors.push(ipRisk);
    totalScore += ipRisk.value;

    // Geolocation risk
    const geoRisk = await this.assessGeolocationRisk(credentials.email, ipAddress);
    factors.push(geoRisk);
    totalScore += geoRisk.value;

    // Device fingerprint risk
    if (credentials.deviceFingerprint) {
      const deviceRisk = await this.assessDeviceRisk(credentials.email, credentials.deviceFingerprint);
      factors.push(deviceRisk);
      totalScore += deviceRisk.value;
    }

    // Time-based risk
    const timeRisk = await this.assessTimeBasedRisk(credentials.email);
    factors.push(timeRisk);
    totalScore += timeRisk.value;

    // Behavioral risk
    const behaviorRisk = await this.assessBehavioralRisk(credentials.email, userAgent);
    factors.push(behaviorRisk);
    totalScore += behaviorRisk.value;

    // Failed attempts risk
    const failureRisk = await this.assessFailureHistoryRisk(credentials.email, ipAddress);
    factors.push(failureRisk);
    totalScore += failureRisk.value;

    // Determine action based on score
    let action: 'allow' | 'challenge' | 'deny' = 'allow';
    let reason = 'Low risk authentication';

    if (totalScore >= 80) {
      action = 'deny';
      reason = 'High risk authentication attempt blocked';
    } else if (totalScore >= 40) {
      action = 'challenge';
      reason = 'Medium risk - additional verification required';
    }

    return {
      score: Math.min(totalScore, 100),
      factors,
      action,
      reason,
    };
  }

  private async assessIPRisk(ipAddress: string): Promise<RiskFactor> {
    // Check against threat intelligence feeds
    const isKnownThreat = await this.checkThreatIntelligence(ipAddress);
    const isVPN = await this.detectVPN(ipAddress);
    const isTor = await this.detectTor(ipAddress);

    let value = 0;
    let description = 'IP address appears safe';

    if (isKnownThreat) {
      value += 50;
      description = 'IP address flagged in threat intelligence';
    }
    if (isVPN) {
      value += 20;
      description += ', VPN detected';
    }
    if (isTor) {
      value += 30;
      description += ', Tor network detected';
    }

    return {
      type: 'ip_reputation',
      value: Math.min(value, 50),
      description,
    };
  }

  private async assessGeolocationRisk(email: string, ipAddress: string): Promise<RiskFactor> {
    try {
      const currentLocation = await this.getLocationFromIP(ipAddress);
      const userLocationHistory = await this.getUserLocationHistory(email);

      if (!userLocationHistory.length) {
        return {
          type: 'geolocation',
          value: 5,
          description: 'New user, no location history',
        };
      }

      const isKnownLocation = userLocationHistory.some(loc =>
        this.calculateDistance(currentLocation, loc) < 100 // 100km radius
      );

      if (!isKnownLocation) {
        return {
          type: 'geolocation',
          value: 25,
          description: 'Login from new geographic location',
        };
      }

      return {
        type: 'geolocation',
        value: 0,
        description: 'Login from known location',
      };

    } catch (error) {
      return {
        type: 'geolocation',
        value: 10,
        description: 'Unable to verify location',
      };
    }
  }

  /**
   * PASSWORD SECURITY
   * Enterprise-grade password hashing and validation
   */
  public async hashPassword(password: string): Promise<string> {
    // Validate password strength
    const strengthCheck = await this.validatePasswordStrength(password);
    if (!strengthCheck.valid) {
      throw new Error(`Password does not meet security requirements: ${strengthCheck.issues.join(', ')}`);
    }

    // Use Argon2id - most secure password hashing algorithm
    return argon2.hash(password, {
      type: argon2.argon2id,
      memoryCost: 2 ** 16, // 64 MB
      timeCost: 3, // 3 iterations
      parallelism: 1,
      saltLength: 32,
    });
  }

  private async verifyPassword(password: string, hash: string): Promise<boolean> {
    try {
      return await argon2.verify(hash, password);
    } catch (error) {
      console.error('Password verification error:', error);
      return false;
    }
  }

  private async validatePasswordStrength(password: string): Promise<{ valid: boolean; issues: string[] }> {
    const issues: string[] = [];
    const config = config.getSecurityConfig().password;

    if (password.length < config.minLength) {
      issues.push(`Password must be at least ${config.minLength} characters long`);
    }

    if (config.requireUppercase && !/[A-Z]/.test(password)) {
      issues.push('Password must contain at least one uppercase letter');
    }

    if (config.requireLowercase && !/[a-z]/.test(password)) {
      issues.push('Password must contain at least one lowercase letter');
    }

    if (config.requireNumbers && !/\d/.test(password)) {
      issues.push('Password must contain at least one number');
    }

    if (config.requireSymbols && !/[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\?]/.test(password)) {
      issues.push('Password must contain at least one special character');
    }

    // Check against common passwords
    const isCommon = await this.isCommonPassword(password);
    if (isCommon) {
      issues.push('Password is too common');
    }

    // Check for patterns
    if (this.hasRepeatingPatterns(password)) {
      issues.push('Password contains repeating patterns');
    }

    return {
      valid: issues.length === 0,
      issues,
    };
  }

  // Utility methods
  private parseTimeToSeconds(timeStr: string): number {
    const units: Record<string, number> = {
      s: 1,
      m: 60,
      h: 3600,
      d: 86400,
    };

    const match = timeStr.match(/^(\d+)([smhd])$/);
    if (!match) {
      throw new Error('Invalid time format');
    }

    const [, value, unit] = match;
    return parseInt(value) * units[unit];
  }

  private async getUserByEmail(email: string, tenantId: number): Promise<any> {
    const queryBuilder = new SecureQueryBuilder(this.knex, tenantId);
    return queryBuilder.table('users').where({ email }).first();
  }

  private async recordFailedAttempt(email: string, ipAddress: string, reason: string): Promise<void> {
    await this.knex('failed_login_attempts').insert({
      email,
      ip_address: ipAddress,
      reason,
      attempted_at: new Date(),
    });
  }

  private async checkRateLimiting(email: string, ipAddress: string): Promise<void> {
    const config = config.getRateLimitConfig();
    const now = new Date();
    const oneMinuteAgo = new Date(now.getTime() - 60000);

    // Check per-email rate limit
    const emailAttempts = await this.knex('failed_login_attempts')
      .where('email', email)
      .where('attempted_at', '>', oneMinuteAgo)
      .count('* as count')
      .first();

    if (emailAttempts.count >= config.login) {
      throw new Error('Too many login attempts for this email address');
    }

    // Check per-IP rate limit
    const ipAttempts = await this.knex('failed_login_attempts')
      .where('ip_address', ipAddress)
      .where('attempted_at', '>', oneMinuteAgo)
      .count('* as count')
      .first();

    if (ipAttempts.count >= config.login * 3) {
      throw new Error('Too many login attempts from this IP address');
    }
  }

  // Additional helper methods would continue...
  // [Implementation continues with remaining security methods]
}

export default EnterpriseAuthenticationSystem;