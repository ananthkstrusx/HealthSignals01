/**
 * SECURITY FIX: Secure logging utility that sanitizes sensitive data
 */

const SENSITIVE_PATTERNS = [
  /password/i,
  /token/i,
  /api[_-]?key/i,
  /secret/i,
  /oauth[_-]?password/i,
  /ssn|social.security/i,
  /credit.card|cc.number/i,
  /\b\d{4}[-\s]?\d{4}[-\s]?\d{4}[-\s]?\d{4}\b/, // Credit card numbers
  /\b\d{3}-\d{2}-\d{4}\b/, // SSN pattern
];

const sanitizeValue = (value: any): any => {
  if (typeof value === 'string') {
    let sanitized = value;
    SENSITIVE_PATTERNS.forEach(pattern => {
      sanitized = sanitized.replace(pattern, '[REDACTED]');
    });
    return sanitized;
  }
  
  if (typeof value === 'object' && value !== null) {
    if (Array.isArray(value)) {
      return value.map(sanitizeValue);
    }
    
    const sanitized: any = {};
    Object.keys(value).forEach(key => {
      const keyLower = key.toLowerCase();
      if (SENSITIVE_PATTERNS.some(pattern => {
        // Create non-global copy for test()
        const nonGlobalPattern = new RegExp(pattern.source, pattern.flags.replace('g', ''));
        return nonGlobalPattern.test(keyLower);
      })) {
        sanitized[key] = '[REDACTED]';
      } else {
        sanitized[key] = sanitizeValue(value[key]);
      }
    });
    return sanitized;
  }
  
  return value;
};

export const secureLog = {
  log: (...args: any[]) => {
    if (process.env.NODE_ENV === 'development') {
      console.log(...args.map(sanitizeValue));
    }
  },
  
  error: (...args: any[]) => {
    console.error(...args.map(sanitizeValue));
  },
  
  warn: (...args: any[]) => {
    if (process.env.NODE_ENV === 'development') {
      console.warn(...args.map(sanitizeValue));
    }
  },
  
  info: (...args: any[]) => {
    if (process.env.NODE_ENV === 'development') {
      console.info(...args.map(sanitizeValue));
    }
  }
};

export const replaceUnsafeLogging = () => {
  if (process.env.NODE_ENV === 'production') {
    // Override console methods in production to prevent data leaks
    const originalError = console.error;
    console.log = () => {}; // Completely disable logging in production
    console.warn = () => {};
    console.info = () => {};
    console.error = (...args: any[]) => {
      // Sanitize error messages in production
      originalError(...args.map(sanitizeValue));
    };
  }
};
