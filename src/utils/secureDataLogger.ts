/**
 * SECURITY FIX: Enhanced secure logging to prevent PII exposure
 */

interface LogMetadata {
  userId?: string;
  component?: string;
  operation?: string;
  timestamp: string;
  level: 'info' | 'warn' | 'error' | 'debug';
}

interface SecureLogOptions {
  excludeKeys?: string[];
  maxDepth?: number;
  environment?: 'development' | 'production';
}

// Patterns for PII detection
const PII_PATTERNS = {
  email: /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Z|a-z]{2,}\b/gi,
  phone: /(\+?1[-.\s]?)?\(?([0-9]{3})\)?[-.\s]?([0-9]{3})[-.\s]?([0-9]{4})/g,
  ssn: /\b\d{3}-?\d{2}-?\d{4}\b/g,
  creditCard: /\b\d{4}[\s-]?\d{4}[\s-]?\d{4}[\s-]?\d{4}\b/g,
  medicalId: /\b[A-Z]{2}\d{6,}\b/g,
  password: /password|passwd|pwd|token|secret|key|auth/gi,
  address: /\d+\s+[A-Za-z\s]+(?:street|st|avenue|ave|road|rd|drive|dr|lane|ln|boulevard|blvd)/gi
};

// Keys that should always be redacted
const SENSITIVE_KEYS = [
  'password', 'passwd', 'pwd', 'token', 'secret', 'key', 'auth', 'authorization',
  'apiKey', 'api_key', 'accessToken', 'access_token', 'refreshToken', 'refresh_token',
  'ssn', 'social_security_number', 'credit_card', 'creditCard', 'medical_id',
  'phone', 'email', 'address', 'dob', 'date_of_birth', 'emergency_contact'
];

export class SecureDataLogger {
  private static sanitizeValue(value: any, options: SecureLogOptions = {}, depth = 0): any {
    const { maxDepth = 3, environment = 'production' } = options;
    
    if (depth > maxDepth) return '[MAX_DEPTH_REACHED]';
    
    if (value === null || value === undefined) return value;
    
    if (typeof value === 'string') {
      // Check for PII patterns
      let sanitized = value;
      Object.entries(PII_PATTERNS).forEach(([type, pattern]) => {
        if (pattern.test(sanitized)) {
          sanitized = `[REDACTED_${type.toUpperCase()}]`;
        }
      });
      
      // In production, limit string length for performance
      if (environment === 'production' && sanitized.length > 200) {
        sanitized = sanitized.substring(0, 200) + '...[TRUNCATED]';
      }
      
      return sanitized;
    }
    
    if (typeof value === 'number' || typeof value === 'boolean') {
      return value;
    }
    
    if (Array.isArray(value)) {
      return value.map((item, index) => {
        if (index > 10 && environment === 'production') {
          return '[ARRAY_TRUNCATED]';
        }
        return this.sanitizeValue(item, options, depth + 1);
      }).slice(0, environment === 'production' ? 10 : value.length);
    }
    
    if (typeof value === 'object') {
      const sanitized: any = {};
      let keyCount = 0;
      
      for (const [key, val] of Object.entries(value)) {
        if (environment === 'production' && keyCount > 20) {
          sanitized['[OBJECT_TRUNCATED]'] = `${Object.keys(value).length - keyCount} more keys...`;
          break;
        }
        
        const lowerKey = key.toLowerCase();
        if (SENSITIVE_KEYS.some(sensitiveKey => lowerKey.includes(sensitiveKey))) {
          sanitized[key] = '[REDACTED]';
        } else if (options.excludeKeys?.includes(key)) {
          sanitized[key] = '[EXCLUDED]';
        } else {
          sanitized[key] = this.sanitizeValue(val, options, depth + 1);
        }
        keyCount++;
      }
      
      return sanitized;
    }
    
    return '[UNKNOWN_TYPE]';
  }

  static logSecurely(
    level: 'info' | 'warn' | 'error' | 'debug',
    message: string,
    data?: any,
    metadata?: Partial<LogMetadata>,
    options?: SecureLogOptions
  ): void {
    const environment = process.env.NODE_ENV === 'production' ? 'production' as const : 'development' as const;
    const logOptions = { environment, ...options };
    
    // In production, only log errors and warnings unless debug is explicitly enabled
    if (environment === 'production' && !process.env.ENABLE_DEBUG_LOGGING) {
      if (level === 'debug' || level === 'info') return;
    }
    
    const logMetadata: LogMetadata = {
      timestamp: new Date().toISOString(),
      level,
      ...metadata
    };
    
    const sanitizedData = data ? this.sanitizeValue(data, logOptions) : undefined;
    
    const logEntry = {
      message,
      metadata: logMetadata,
      data: sanitizedData,
      secure: true
    };
    
    switch (level) {
      case 'error':
        console.error(JSON.stringify(logEntry));
        break;
      case 'warn':
        console.warn(JSON.stringify(logEntry));
        break;
      case 'info':
        console.info(JSON.stringify(logEntry));
        break;
      case 'debug':
        console.debug(JSON.stringify(logEntry));
        break;
    }
  }

  static error(message: string, data?: any, metadata?: Partial<LogMetadata>): void {
    this.logSecurely('error', message, data, metadata);
  }

  static warn(message: string, data?: any, metadata?: Partial<LogMetadata>): void {
    this.logSecurely('warn', message, data, metadata);
  }

  static info(message: string, data?: any, metadata?: Partial<LogMetadata>): void {
    this.logSecurely('info', message, data, metadata);
  }

  static debug(message: string, data?: any, metadata?: Partial<LogMetadata>): void {
    this.logSecurely('debug', message, data, metadata);
  }
}

// Convenience exports
export const secureLog = SecureDataLogger;
export default SecureDataLogger;