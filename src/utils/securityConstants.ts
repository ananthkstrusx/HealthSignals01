/**
 * SECURITY FIX: Centralized security constants and validation
 */

// Security headers for API responses
export const SECURITY_HEADERS = {
  'X-Content-Type-Options': 'nosniff',
  'X-Frame-Options': 'DENY',
  'X-XSS-Protection': '1; mode=block',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  'Content-Security-Policy': "default-src 'self'; script-src 'self' 'nonce-{NONCE}'; style-src 'self' 'nonce-{NONCE}'; img-src 'self' data: https: blob:; connect-src 'self' https://zoqyxfvwyxeufqeiltad.supabase.co wss://zoqyxfvwyxeufqeiltad.supabase.co; font-src 'self' data:; object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'none';",
};

// Rate limiting constants
export const RATE_LIMITS = {
  DEFAULT: 100, // requests per minute
  AUTH: 5,      // auth attempts per minute
  SENSITIVE: 10, // sensitive operations per minute
};

// Validation patterns
export const VALIDATION_PATTERNS = {
  EMAIL: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
  STRONG_PASSWORD: /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]{8,}$/,
  UUID: /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i,
};

// Security error messages (user-facing)
export const SECURITY_MESSAGES = {
  UNAUTHORIZED: 'You do not have permission to access this resource.',
  INVALID_TOKEN: 'Your session has expired. Please log in again.',
  RATE_LIMITED: 'Too many requests. Please try again later.',
  INVALID_INPUT: 'Invalid input provided.',
  ACCESS_DENIED: 'Access denied. Contact your administrator.',
};

// Internal security error codes (for logging)
export const SECURITY_ERROR_CODES = {
  PRIVILEGE_ESCALATION: 'SEC_001',
  UNAUTHORIZED_ACCESS: 'SEC_002',
  ROLE_MANIPULATION: 'SEC_003',
  DATA_EXPOSURE: 'SEC_004',
  INJECTION_ATTEMPT: 'SEC_005',
};

export const validateInput = (input: string, pattern: RegExp): boolean => {
  return pattern.test(input);
};

export const sanitizeInput = (input: string): string => {
  return input.replace(/[<>\"'%;()&+]/g, '');
};