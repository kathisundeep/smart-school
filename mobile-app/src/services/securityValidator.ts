/**
 * CLIENT-SIDE SECURITY VALIDATOR
 * Input validation and security checks for mobile client
 */

interface ValidationResult {
  isValid: boolean;
  errors: string[];
}

interface RequestOptions {
  method?: string;
  body?: any;
}

export class SecurityValidator {
  private maliciousPatterns: RegExp[];
  private maxStringLength: number = 1000;
  private maxObjectDepth: number = 5;

  constructor() {
    this.initializePatterns();
  }

  private initializePatterns(): void {
    this.maliciousPatterns = [
      // Basic injection patterns
      /<script[^>]*>.*?<\/script>/gi,
      /javascript\s*:/gi,
      /(\b(SELECT|INSERT|UPDATE|DELETE|DROP|CREATE|ALTER|EXEC|UNION)\b)/gi,
      /[;&|`$(){}[\]\\]/g,
      /\.\./gi,
      /%2e%2e/gi,
      /&#\d+;?/gi,
    ];
  }

  public async validateRequest(endpoint: string, options: RequestOptions): Promise<ValidationResult> {
    const errors: string[] = [];

    try {
      // Validate endpoint
      if (!this.isValidEndpoint(endpoint)) {
        errors.push('Invalid endpoint format');
      }

      // Validate request body
      if (options.body) {
        const bodyValidation = this.validateData(options.body);
        if (!bodyValidation.isValid) {
          errors.push(...bodyValidation.errors);
        }
      }

      // Check for suspicious patterns
      const suspiciousContent = this.detectSuspiciousContent(options.body || {});
      if (suspiciousContent.length > 0) {
        errors.push('Suspicious content detected');
      }

      return {
        isValid: errors.length === 0,
        errors,
      };

    } catch (error) {
      return {
        isValid: false,
        errors: ['Validation error occurred'],
      };
    }
  }

  private validateData(data: any, depth: number = 0): ValidationResult {
    const errors: string[] = [];

    if (depth > this.maxObjectDepth) {
      errors.push('Object depth exceeds maximum allowed');
      return { isValid: false, errors };
    }

    if (typeof data === 'string') {
      if (data.length > this.maxStringLength) {
        errors.push('String length exceeds maximum allowed');
      }

      // Check for malicious patterns
      for (const pattern of this.maliciousPatterns) {
        if (pattern.test(data)) {
          errors.push('Potentially malicious content detected');
          break;
        }
      }
    } else if (Array.isArray(data)) {
      if (data.length > 100) {
        errors.push('Array length exceeds maximum allowed');
      }
      
      for (const item of data) {
        const itemValidation = this.validateData(item, depth + 1);
        if (!itemValidation.isValid) {
          errors.push(...itemValidation.errors);
        }
      }
    } else if (typeof data === 'object' && data !== null) {
      for (const [key, value] of Object.entries(data)) {
        // Validate key
        if (typeof key === 'string' && key.length > 100) {
          errors.push('Object key too long');
        }
        
        // Validate value
        const valueValidation = this.validateData(value, depth + 1);
        if (!valueValidation.isValid) {
          errors.push(...valueValidation.errors);
        }
      }
    }

    return {
      isValid: errors.length === 0,
      errors,
    };
  }

  private isValidEndpoint(endpoint: string): boolean {
    // Basic endpoint validation
    if (!endpoint.startsWith('/')) {
      return false;
    }

    // Check for path traversal
    if (endpoint.includes('..') || endpoint.includes('%2e%2e')) {
      return false;
    }

    // Check length
    if (endpoint.length > 200) {
      return false;
    }

    return true;
  }

  private detectSuspiciousContent(data: any): string[] {
    const suspicious: string[] = [];
    const dataString = JSON.stringify(data).toLowerCase();

    // Check for suspicious keywords
    const suspiciousKeywords = [
      'script', 'javascript', 'eval', 'exec', 'system',
      'select', 'insert', 'update', 'delete', 'drop',
      'union', 'alter', 'create'
    ];

    for (const keyword of suspiciousKeywords) {
      if (dataString.includes(keyword)) {
        suspicious.push(keyword);
      }
    }

    return suspicious;
  }

  public sanitizeInput(input: string): string {
    if (typeof input !== 'string') {
      return '';
    }

    return input
      .replace(/[<>\"\']/g, '') // Remove potentially harmful characters
      .substring(0, this.maxStringLength) // Truncate if too long
      .trim();
  }

  public validateEmail(email: string): boolean {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email) && email.length <= 255;
  }

  public validatePhone(phone: string): boolean {
    const phoneRegex = /^[\+]?[1-9][\d]{0,15}$/;
    return phoneRegex.test(phone.replace(/[\s\-\(\)]/g, ''));
  }

  public validatePassword(password: string): { isValid: boolean; errors: string[] } {
    const errors: string[] = [];

    if (password.length < 8) {
      errors.push('Password must be at least 8 characters long');
    }

    if (password.length > 128) {
      errors.push('Password must not exceed 128 characters');
    }

    if (!/[A-Z]/.test(password)) {
      errors.push('Password must contain at least one uppercase letter');
    }

    if (!/[a-z]/.test(password)) {
      errors.push('Password must contain at least one lowercase letter');
    }

    if (!/\d/.test(password)) {
      errors.push('Password must contain at least one number');
    }

    if (!/[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\?]/.test(password)) {
      errors.push('Password must contain at least one special character');
    }

    return {
      isValid: errors.length === 0,
      errors,
    };
  }
}

export default SecurityValidator;