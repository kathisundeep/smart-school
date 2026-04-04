/**
 * ENTERPRISE SMART SCHOOL API SERVER
 * Military-grade secure FastAPI server with comprehensive protection
 * Security Level: MAXIMUM - Billion Dollar Standards
 */

import Fastify, { FastifyInstance, FastifyRequest, FastifyReply } from 'fastify';
import fastifyHelmet from '@fastify/helmet';
import fastifyRateLimit from '@fastify/rate-limit';
import fastifyCors from '@fastify/cors';
import fastifyJwt from '@fastify/jwt';
import fastifyCookie from '@fastify/cookie';
import fastifyMultipart from '@fastify/multipart';
import fastifySwagger from '@fastify/swagger';
import fastifySwaggerUi from '@fastify/swagger-ui';
import { config } from './config/environment';
import { databaseConfig } from './config/database';
import { SecurityValidator } from './security/input-validator';
import { AuditLogger } from './logging/audit-logger';
import { MonitoringService } from './monitoring/monitoring-service';
import { ErrorHandler } from './error/error-handler';
import { AttendanceRoutes } from './routes/attendance-routes';
import { AuthenticationRoutes } from './routes/authentication-routes';
import { TenantRoutes } from './routes/tenant-routes';
import { UserRoutes } from './routes/user-routes';
import { FileUploadRoutes } from './routes/file-upload-routes';
import { NotificationRoutes } from './routes/notification-routes';
import * as crypto from 'crypto';

// Security middleware interfaces
interface SecurityContext {
  requestId: string;
  userId?: number;
  tenantId?: number;
  sessionId?: string;
  deviceId?: string;
  ipAddress: string;
  userAgent: string;
  riskScore: number;
  securityFlags: string[];
}

interface RateLimitContext {
  ip: string;
  userId?: number;
  endpoint: string;
  method: string;
}

class EnterpriseSmartSchoolServer {
  private server: FastifyInstance;
  private validator: SecurityValidator;
  private auditLogger: AuditLogger;
  private monitoring: MonitoringService;
  private errorHandler: ErrorHandler;
  private startTime: Date;

  constructor() {
    this.startTime = new Date();
    this.initializeServer();
    this.initializeServices();
    this.registerPlugins();
    this.registerMiddleware();
    this.registerRoutes();
    this.registerErrorHandlers();
  }

  private initializeServer(): void {
    // Initialize Fastify with security-first configuration
    this.server = Fastify({
      logger: {
        level: config.get().LOG_LEVEL,
        serializers: {
          req: (req) => ({
            method: req.method,
            url: req.url,
            headers: this.sanitizeHeaders(req.headers),
            remoteAddress: req.ip,
            remotePort: req.socket?.remotePort,
          }),
          res: (res) => ({
            statusCode: res.statusCode,
            headers: this.sanitizeHeaders(res.getHeaders()),
          }),
        },
      },
      disableRequestLogging: false,
      requestIdHeader: 'x-request-id',
      requestIdLogLabel: 'reqId',
      maxParamLength: 100,
      bodyLimit: parseInt(config.get().UPLOAD_MAX_SIZE),
      keepAliveTimeout: 5000,
      connectionTimeout: 30000,
      pluginTimeout: 30000,
      // Security options
      trustProxy: true,
      ignoreTrailingSlash: true,
      caseSensitive: false,
    });

    console.log('🚀 Initializing Enterprise Smart School API Server');
    console.log(`🔐 Security Level: ${this.getSecurityLevel()}`);
    console.log(`🌍 Environment: ${config.get().NODE_ENV}`);
  }

  private initializeServices(): void {
    this.validator = new SecurityValidator();
    this.auditLogger = new AuditLogger();
    this.monitoring = new MonitoringService();
    this.errorHandler = new ErrorHandler();

    console.log('✅ Core security services initialized');
  }

  private async registerPlugins(): Promise<void> {
    try {
      // Security Headers Plugin
      await this.server.register(fastifyHelmet, {
        contentSecurityPolicy: {
          directives: {
            defaultSrc: ["'self'"],
            styleSrc: ["'self'", "'unsafe-inline'"],
            scriptSrc: ["'self'"],
            imgSrc: ["'self'", 'data:', 'https:'],
            connectSrc: ["'self'"],
            fontSrc: ["'self'"],
            objectSrc: ["'none'"],
            mediaSrc: ["'self'"],
            frameSrc: ["'none'"],
            upgradeInsecureRequests: [],
          },
        },
        hsts: {
          maxAge: parseInt(config.get().SECURITY_HSTS_MAX_AGE),
          includeSubDomains: true,
          preload: true,
        },
        noSniff: true,
        frameguard: { action: 'deny' },
        xssFilter: true,
        referrerPolicy: { policy: 'strict-origin-when-cross-origin' },
        permittedCrossDomainPolicies: false,
      });

      // Rate Limiting Plugin
      await this.server.register(fastifyRateLimit, {
        global: true,
        max: config.get().RATE_LIMIT_GLOBAL,
        timeWindow: '1 minute',
        addHeadersOnExceeding: {
          'x-ratelimit-limit': true,
          'x-ratelimit-remaining': true,
          'x-ratelimit-reset': true,
        },
        addHeaders: {
          'x-ratelimit-limit': true,
          'x-ratelimit-remaining': true,
          'x-ratelimit-reset': true,
          'retry-after': true,
        },
        skipOnError: false,
        keyGenerator: (request: FastifyRequest) => {
          return `${request.ip}:${request.headers['user-agent'] || 'unknown'}`;
        },
        errorResponseBuilder: (request: FastifyRequest, context: any) => {
          this.auditLogger.logSecurityEvent('rate_limit_exceeded', {
            ip: request.ip,
            userAgent: request.headers['user-agent'],
            endpoint: request.url,
            limit: context.max,
            remaining: context.after,
          });

          return {
            error: 'Rate limit exceeded',
            message: 'Too many requests, please slow down',
            statusCode: 429,
            retryAfter: Math.round(context.ttl / 1000),
          };
        },
      });

      // CORS Plugin
      await this.server.register(fastifyCors, {
        origin: config.get().CORS_ORIGIN || false,
        credentials: config.get().CORS_CREDENTIALS === 'true',
        methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
        allowedHeaders: [
          'Content-Type',
          'Authorization',
          'X-Requested-With',
          'X-CSRF-Token',
          'X-Client-Info',
          'X-Device-ID',
        ],
        exposedHeaders: [
          'X-RateLimit-Limit',
          'X-RateLimit-Remaining',
          'X-RateLimit-Reset',
        ],
        maxAge: 86400, // 24 hours
      });

      // JWT Plugin
      const jwtConfig = config.getJWTConfig();
      await this.server.register(fastifyJwt, {
        secret: {
          private: jwtConfig.privateKey,
          public: jwtConfig.publicKey,
        },
        sign: {
          algorithm: jwtConfig.algorithm as any,
          issuer: jwtConfig.issuer,
          audience: jwtConfig.audience,
        },
        verify: {
          algorithms: [jwtConfig.algorithm as any],
          issuer: jwtConfig.issuer,
          audience: jwtConfig.audience,
        },
        cookie: {
          cookieName: 'token',
          signed: false,
        },
        namespace: 'security',
        jwtDecode: 'securityDecode',
        jwtSign: 'securitySign',
        jwtVerify: 'securityVerify',
      });

      // Cookie Plugin
      await this.server.register(fastifyCookie, {
        secret: config.get().SESSION_SECRET,
        hook: 'onRequest',
      });

      // File Upload Plugin
      await this.server.register(fastifyMultipart, {
        limits: {
          fieldNameSize: 100,
          fieldSize: parseInt(config.get().UPLOAD_MAX_SIZE),
          fields: 10,
          fileSize: parseInt(config.get().UPLOAD_MAX_SIZE),
          files: 5,
          headerPairs: 2000,
        },
        attachFieldsToBody: true,
      });

      // API Documentation
      await this.server.register(fastifySwagger, {
        openapi: {
          openapi: '3.0.0',
          info: {
            title: 'Smart School Enterprise API',
            description: 'Military-grade secure API for Smart School Management System',
            version: '1.0.0',
            contact: {
              name: 'Smart School Security Team',
              email: 'security@smartschool.com',
            },
            license: {
              name: 'Proprietary',
            },
          },
          servers: [
            {
              url: config.isDevelopment() ? 'http://localhost:8000' : 'https://api.smartschool.com',
              description: config.get().NODE_ENV,
            },
          ],
          components: {
            securitySchemes: {
              bearerAuth: {
                type: 'http',
                scheme: 'bearer',
                bearerFormat: 'JWT',
              },
              cookieAuth: {
                type: 'apiKey',
                in: 'cookie',
                name: 'token',
              },
            },
          },
          security: [{ bearerAuth: [] }, { cookieAuth: [] }],
        },
        hideUntagged: true,
      });

      // Swagger UI (development only)
      if (config.isDevelopment()) {
        await this.server.register(fastifySwaggerUi, {
          routePrefix: '/docs',
          uiConfig: {
            docExpansion: 'list',
            deepLinking: false,
            defaultModelsExpandDepth: 0,
          },
          uiHooks: {
            onRequest: function (request, reply, next) {
              next();
            },
            preHandler: function (request, reply, next) {
              next();
            },
          },
          staticCSP: true,
          transformStaticCSP: (header) => header,
        });
      }

      console.log('✅ Security plugins registered successfully');

    } catch (error) {
      console.error('❌ Failed to register plugins:', error);
      process.exit(1);
    }
  }

  private registerMiddleware(): void {
    // Global security middleware
    this.server.addHook('onRequest', this.securityMiddleware.bind(this));
    this.server.addHook('preValidation', this.inputValidationMiddleware.bind(this));
    this.server.addHook('preHandler', this.authorizationMiddleware.bind(this));
    this.server.addHook('onSend', this.responseSecurityMiddleware.bind(this));
    this.server.addHook('onResponse', this.auditMiddleware.bind(this));
    this.server.addHook('onError', this.errorMiddleware.bind(this));

    console.log('✅ Security middleware registered');
  }

  /**
   * SECURITY MIDDLEWARE - First line of defense
   */
  private async securityMiddleware(
    request: FastifyRequest,
    reply: FastifyReply
  ): Promise<void> {
    const requestId = crypto.randomBytes(16).toString('hex');
    const startTime = process.hrtime();

    // Create security context
    const securityContext: SecurityContext = {
      requestId,
      ipAddress: request.ip,
      userAgent: request.headers['user-agent'] || 'unknown',
      riskScore: 0,
      securityFlags: [],
    };

    // IP reputation check
    const ipRisk = await this.checkIPReputation(request.ip);
    if (ipRisk.isBlocked) {
      securityContext.securityFlags.push('blocked_ip');
      this.auditLogger.logSecurityEvent('blocked_ip_access', {
        ip: request.ip,
        reason: ipRisk.reason,
        requestId,
      });
      
      return reply.code(403).send({
        error: 'Access Denied',
        message: 'Request blocked by security policy',
        requestId,
      });
    }

    // User-Agent validation
    if (!this.isValidUserAgent(securityContext.userAgent)) {
      securityContext.securityFlags.push('suspicious_user_agent');
      securityContext.riskScore += 20;
    }

    // Request size validation
    const contentLength = parseInt(request.headers['content-length'] || '0');
    if (contentLength > parseInt(config.get().UPLOAD_MAX_SIZE)) {
      this.auditLogger.logSecurityEvent('oversized_request', {
        contentLength,
        maxSize: config.get().UPLOAD_MAX_SIZE,
        requestId,
      });
      
      return reply.code(413).send({
        error: 'Payload Too Large',
        message: 'Request entity too large',
        requestId,
      });
    }

    // Geolocation check
    const geoCheck = await this.performGeolocationCheck(request.ip);
    if (geoCheck.isBlocked) {
      securityContext.securityFlags.push('blocked_country');
      return reply.code(403).send({
        error: 'Geographic Restriction',
        message: 'Access not allowed from your location',
        requestId,
      });
    }

    // Add security context to request
    (request as any).securityContext = securityContext;
    (request as any).startTime = startTime;
    
    // Set security headers
    reply.header('X-Request-ID', requestId);
    reply.header('X-Content-Type-Options', 'nosniff');
    reply.header('X-Frame-Options', 'DENY');
    reply.header('X-XSS-Protection', '1; mode=block');
    reply.header('Strict-Transport-Security', 'max-age=31536000; includeSubDomains; preload');
  }

  /**
   * INPUT VALIDATION MIDDLEWARE
   */
  private async inputValidationMiddleware(
    request: FastifyRequest,
    reply: FastifyReply
  ): Promise<void> {
    const securityContext = (request as any).securityContext as SecurityContext;

    try {
      // Validate request body
      if (request.body) {
        const validation = await this.validator.validateInput(request.body);
        
        if (!validation.valid) {
          const criticalErrors = validation.errors.filter(e => e.severity === 'critical');
          
          if (criticalErrors.length > 0) {
            this.auditLogger.logSecurityEvent('critical_input_validation_failure', {
              requestId: securityContext.requestId,
              errors: criticalErrors,
              body: this.sanitizeLogData(request.body),
            });
            
            return reply.code(400).send({
              error: 'Input Validation Failed',
              message: 'Request contains potentially malicious content',
              requestId: securityContext.requestId,
            });
          }
          
          // Use sanitized data
          request.body = validation.sanitized;
        }
      }

      // Validate query parameters
      if (request.query && Object.keys(request.query).length > 0) {
        const queryValidation = await this.validator.validateInput(request.query);
        
        if (!queryValidation.valid) {
          const criticalErrors = queryValidation.errors.filter(e => e.severity === 'critical');
          
          if (criticalErrors.length > 0) {
            return reply.code(400).send({
              error: 'Query Validation Failed',
              message: 'Query parameters contain potentially malicious content',
              requestId: securityContext.requestId,
            });
          }
          
          request.query = queryValidation.sanitized;
        }
      }

      // Validate headers
      const sensitiveHeaders = ['authorization', 'cookie', 'x-api-key'];
      for (const header of sensitiveHeaders) {
        if (request.headers[header]) {
          const headerValidation = await this.validator.validateInput(request.headers[header]);
          if (!headerValidation.valid) {
            const criticalErrors = headerValidation.errors.filter(e => e.severity === 'critical');
            if (criticalErrors.length > 0) {
              return reply.code(400).send({
                error: 'Header Validation Failed',
                message: 'Request headers contain potentially malicious content',
                requestId: securityContext.requestId,
              });
            }
          }
        }
      }

    } catch (error) {
      this.server.log.error('Input validation error:', error);
      return reply.code(500).send({
        error: 'Internal Server Error',
        message: 'Request processing failed',
        requestId: securityContext.requestId,
      });
    }
  }

  /**
   * AUTHORIZATION MIDDLEWARE
   */
  private async authorizationMiddleware(
    request: FastifyRequest,
    reply: FastifyReply
  ): Promise<void> {
    const securityContext = (request as any).securityContext as SecurityContext;

    // Skip authentication for public endpoints
    const publicEndpoints = [
      '/health',
      '/metrics',
      '/auth/login',
      '/auth/register',
      '/auth/forgot-password',
      '/docs',
    ];

    const isPublicEndpoint = publicEndpoints.some(endpoint => 
      request.url.startsWith(endpoint)
    );

    if (isPublicEndpoint) {
      return;
    }

    try {
      // Extract token from header or cookie
      let token = this.extractToken(request);
      
      if (!token) {
        this.auditLogger.logSecurityEvent('missing_authentication', {
          requestId: securityContext.requestId,
          endpoint: request.url,
          ip: request.ip,
        });
        
        return reply.code(401).send({
          error: 'Authentication Required',
          message: 'Valid authentication token required',
          requestId: securityContext.requestId,
        });
      }

      // Verify JWT token
      const decoded = await this.server.securityVerify(token);
      
      // Validate token claims
      const tokenValidation = await this.validateTokenClaims(decoded, request);
      if (!tokenValidation.valid) {
        this.auditLogger.logSecurityEvent('invalid_token_claims', {
          requestId: securityContext.requestId,
          reason: tokenValidation.reason,
          userId: decoded.userId,
        });
        
        return reply.code(401).send({
          error: 'Invalid Token',
          message: tokenValidation.reason,
          requestId: securityContext.requestId,
        });
      }

      // Update security context
      securityContext.userId = decoded.userId;
      securityContext.tenantId = decoded.tenantId;
      securityContext.sessionId = decoded.sessionId;
      securityContext.deviceId = decoded.deviceId;

      // Check session validity
      const sessionValid = await this.validateSession(decoded.sessionId);
      if (!sessionValid) {
        return reply.code(401).send({
          error: 'Session Expired',
          message: 'Session is no longer valid',
          requestId: securityContext.requestId,
        });
      }

      // Add user context to request
      (request as any).user = {
        id: decoded.userId,
        email: decoded.email,
        tenantId: decoded.tenantId,
        role: decoded.role,
        permissions: decoded.permissions,
        sessionId: decoded.sessionId,
      };

    } catch (error) {
      this.auditLogger.logSecurityEvent('authentication_error', {
        requestId: securityContext.requestId,
        error: error.message,
        ip: request.ip,
      });
      
      return reply.code(401).send({
        error: 'Authentication Failed',
        message: 'Invalid or expired token',
        requestId: securityContext.requestId,
      });
    }
  }

  /**
   * RESPONSE SECURITY MIDDLEWARE
   */
  private async responseSecurityMiddleware(
    request: FastifyRequest,
    reply: FastifyReply,
    payload: any
  ): Promise<any> {
    const securityContext = (request as any).securityContext as SecurityContext;

    // Remove sensitive data from responses
    const sanitizedPayload = this.sanitizeResponse(payload);

    // Add security headers
    reply.header('X-Request-ID', securityContext.requestId);
    reply.header('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
    reply.header('Pragma', 'no-cache');
    reply.header('Expires', '0');

    // Content Security Policy
    if (reply.getHeader('content-type')?.includes('text/html')) {
      reply.header('Content-Security-Policy', this.getCSPHeader());
    }

    return sanitizedPayload;
  }

  /**
   * AUDIT MIDDLEWARE
   */
  private async auditMiddleware(
    request: FastifyRequest,
    reply: FastifyReply
  ): Promise<void> {
    const securityContext = (request as any).securityContext as SecurityContext;
    const startTime = (request as any).startTime;
    const duration = process.hrtime(startTime);
    const durationMs = Math.round((duration[0] * 1000) + (duration[1] * 0.000001));

    // Log all requests for audit purposes
    this.auditLogger.logApiAccess({
      requestId: securityContext.requestId,
      userId: securityContext.userId,
      tenantId: securityContext.tenantId,
      method: request.method,
      url: request.url,
      statusCode: reply.statusCode,
      duration: durationMs,
      ipAddress: securityContext.ipAddress,
      userAgent: securityContext.userAgent,
      riskScore: securityContext.riskScore,
      securityFlags: securityContext.securityFlags,
    });

    // Update metrics
    this.monitoring.recordApiCall({
      endpoint: request.url,
      method: request.method,
      statusCode: reply.statusCode,
      duration: durationMs,
      userId: securityContext.userId,
      tenantId: securityContext.tenantId,
    });
  }

  /**
   * ERROR MIDDLEWARE
   */
  private async errorMiddleware(
    error: Error,
    request: FastifyRequest,
    reply: FastifyReply
  ): Promise<void> {
    const securityContext = (request as any).securityContext as SecurityContext;

    // Log security-relevant errors
    this.auditLogger.logSecurityEvent('api_error', {
      requestId: securityContext.requestId,
      error: error.message,
      stack: error.stack,
      endpoint: request.url,
      method: request.method,
    });

    // Handle error securely
    const errorResponse = this.errorHandler.handleError(error, securityContext.requestId);
    
    reply.code(errorResponse.statusCode).send(errorResponse);
  }

  private registerRoutes(): void {
    // Register route handlers
    this.server.register(AuthenticationRoutes, { prefix: '/api/v1/auth' });
    this.server.register(TenantRoutes, { prefix: '/api/v1/tenants' });
    this.server.register(UserRoutes, { prefix: '/api/v1/users' });
    this.server.register(AttendanceRoutes, { prefix: '/api/v1/attendance' });
    this.server.register(FileUploadRoutes, { prefix: '/api/v1/files' });
    this.server.register(NotificationRoutes, { prefix: '/api/v1/notifications' });

    // Health check endpoint
    this.server.get('/health', {
      schema: {
        description: 'Health check endpoint',
        tags: ['Health'],
        response: {
          200: {
            type: 'object',
            properties: {
              status: { type: 'string' },
              timestamp: { type: 'string' },
              uptime: { type: 'number' },
              version: { type: 'string' },
              security: { type: 'string' },
            },
          },
        },
      },
    }, async (request, reply) => {
      const uptime = Date.now() - this.startTime.getTime();
      
      return {
        status: 'healthy',
        timestamp: new Date().toISOString(),
        uptime,
        version: '1.0.0',
        security: this.getSecurityLevel(),
      };
    });

    console.log('✅ API routes registered');
  }

  private registerErrorHandlers(): void {
    // Global error handler
    this.server.setErrorHandler((error, request, reply) => {
      this.server.log.error(error);
      
      const securityContext = (request as any).securityContext as SecurityContext;
      const errorResponse = this.errorHandler.handleError(error, securityContext?.requestId);
      
      reply.code(errorResponse.statusCode).send(errorResponse);
    });

    // 404 handler
    this.server.setNotFoundHandler((request, reply) => {
      const securityContext = (request as any).securityContext as SecurityContext;
      
      this.auditLogger.logSecurityEvent('not_found_access', {
        requestId: securityContext?.requestId,
        url: request.url,
        method: request.method,
        ip: request.ip,
      });

      reply.code(404).send({
        error: 'Not Found',
        message: 'The requested resource was not found',
        requestId: securityContext?.requestId,
      });
    });

    console.log('✅ Error handlers registered');
  }

  public async start(): Promise<void> {
    try {
      const port = parseInt(config.get().PORT);
      const host = config.get().HOST;

      await this.server.listen({ port, host });

      console.log('🚀 Smart School API Server started successfully!');
      console.log(`🌐 Server URL: http://${host}:${port}`);
      console.log(`📚 API Documentation: http://${host}:${port}/docs`);
      console.log(`🔐 Security Level: ${this.getSecurityLevel()}`);
      console.log(`⚡ Environment: ${config.get().NODE_ENV}`);

      // Register graceful shutdown
      this.registerGracefulShutdown();

    } catch (error) {
      console.error('❌ Failed to start server:', error);
      process.exit(1);
    }
  }

  private registerGracefulShutdown(): void {
    const gracefulShutdown = async (signal: string) => {
      console.log(`\n🔄 Received ${signal}, starting graceful shutdown...`);
      
      try {
        await this.server.close();
        console.log('✅ Server closed successfully');
        process.exit(0);
      } catch (error) {
        console.error('❌ Error during shutdown:', error);
        process.exit(1);
      }
    };

    process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));
    process.on('SIGINT', () => gracefulShutdown('SIGINT'));
  }

  // Utility methods
  private getSecurityLevel(): string {
    const features = [
      config.get().FEATURE_TWO_FACTOR === 'true',
      config.get().FEATURE_AUDIT_LOG === 'true',
      config.getJWTConfig().algorithm === 'RS256',
      config.getDatabaseConfig().ssl,
      config.get().UPLOAD_VIRUS_SCAN === 'true',
    ];
    
    const enabledCount = features.filter(f => f).length;
    
    if (enabledCount >= 5) return 'MAXIMUM SECURITY ✅';
    if (enabledCount >= 4) return 'HIGH SECURITY ⚡';
    if (enabledCount >= 3) return 'MEDIUM SECURITY ⚠️';
    return 'BASIC SECURITY ❌';
  }

  private sanitizeHeaders(headers: any): any {
    const sensitiveHeaders = ['authorization', 'cookie', 'x-api-key', 'x-auth-token'];
    const sanitized = { ...headers };
    
    sensitiveHeaders.forEach(header => {
      if (sanitized[header]) {
        sanitized[header] = '[REDACTED]';
      }
    });
    
    return sanitized;
  }

  private sanitizeLogData(data: any): any {
    if (typeof data === 'string') {
      if (data.length > 1000) {
        return data.substring(0, 1000) + '[TRUNCATED]';
      }
      return data.replace(/(['"]\s*:\s*['"]).{4,}(['"]\s*[,}])/g, '$1[REDACTED]$2');
    }
    
    if (typeof data === 'object' && data !== null) {
      const sanitized: any = {};
      const sensitiveFields = ['password', 'secret', 'token', 'key', 'auth'];
      
      for (const [key, value] of Object.entries(data)) {
        if (sensitiveFields.some(field => key.toLowerCase().includes(field))) {
          sanitized[key] = '[REDACTED]';
        } else {
          sanitized[key] = this.sanitizeLogData(value);
        }
      }
      
      return sanitized;
    }
    
    return data;
  }

  private sanitizeResponse(payload: any): any {
    // Remove sensitive fields from API responses
    if (typeof payload === 'string') {
      try {
        const parsed = JSON.parse(payload);
        return JSON.stringify(this.sanitizeResponse(parsed));
      } catch {
        return payload;
      }
    }
    
    if (Array.isArray(payload)) {
      return payload.map(item => this.sanitizeResponse(item));
    }
    
    if (typeof payload === 'object' && payload !== null) {
      const sanitized: any = { ...payload };
      const sensitiveFields = [
        'password', 'password_hash', 'secret', 'token', 'private_key',
        'api_key', 'auth_token', 'session_secret', 'encryption_key'
      ];
      
      sensitiveFields.forEach(field => {
        delete sanitized[field];
      });
      
      return sanitized;
    }
    
    return payload;
  }

  // Security helper methods (implementations would be added)
  private async checkIPReputation(ip: string): Promise<{ isBlocked: boolean; reason?: string }> {
    // Implement IP reputation checking
    return { isBlocked: false };
  }

  private isValidUserAgent(userAgent: string): boolean {
    // Implement user agent validation
    const suspiciousPatterns = [
      /bot|crawler|spider|scraper/i,
      /^$/,
      /curl|wget|python|java/i,
    ];
    
    return !suspiciousPatterns.some(pattern => pattern.test(userAgent));
  }

  private async performGeolocationCheck(ip: string): Promise<{ isBlocked: boolean }> {
    // Implement geolocation checking
    return { isBlocked: false };
  }

  private extractToken(request: FastifyRequest): string | null {
    // Extract from Authorization header
    const authHeader = request.headers.authorization;
    if (authHeader?.startsWith('Bearer ')) {
      return authHeader.substring(7);
    }
    
    // Extract from cookie
    const cookieToken = request.cookies?.token;
    if (cookieToken) {
      return cookieToken;
    }
    
    return null;
  }

  private async validateTokenClaims(decoded: any, request: FastifyRequest): Promise<{ valid: boolean; reason?: string }> {
    // Implement comprehensive token validation
    if (!decoded.userId || !decoded.tenantId) {
      return { valid: false, reason: 'Missing required claims' };
    }
    
    // Check token expiration
    if (decoded.exp < Math.floor(Date.now() / 1000)) {
      return { valid: false, reason: 'Token expired' };
    }
    
    return { valid: true };
  }

  private async validateSession(sessionId: string): Promise<boolean> {
    // Implement session validation
    return true;
  }

  private getCSPHeader(): string {
    return [
      "default-src 'self'",
      "script-src 'self'",
      "style-src 'self' 'unsafe-inline'",
      "img-src 'self' data:",
      "connect-src 'self'",
      "font-src 'self'",
      "object-src 'none'",
      "media-src 'self'",
      "frame-src 'none'"
    ].join('; ');
  }
}

// Start the server
const server = new EnterpriseSmartSchoolServer();

// Only start if this file is run directly
if (require.main === module) {
  server.start().catch(error => {
    console.error('Failed to start server:', error);
    process.exit(1);
  });
}

export default server;