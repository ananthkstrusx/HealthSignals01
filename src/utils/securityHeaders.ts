/**
 * PHASE 3 SECURITY FIX: Security headers configuration
 * Implements CSP, HSTS, and other security headers for the application
 */

export interface SecurityHeadersConfig {
  enableCSP: boolean;
  enableHSTS: boolean;
  enableFrameProtection: boolean;
  customCSP?: string;
}

export const DEFAULT_SECURITY_HEADERS = {
  'X-Content-Type-Options': 'nosniff',
  'X-Frame-Options': 'DENY',
  'X-XSS-Protection': '1; mode=block',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  'Permissions-Policy': 'camera=(self), microphone=(self), geolocation=(self)',
};

export const HSTS_HEADER = {
  'Strict-Transport-Security': 'max-age=31536000; includeSubDomains; preload'
};

/**
 * Generate Content Security Policy header
 * Configured for Lovable/Supabase environment
 */
export const generateCSPHeader = (nonce?: string): string => {
  const nonceDirective = nonce ? `'nonce-${nonce}'` : '';
  
  return [
    `default-src 'self'`,
    `script-src 'self' ${nonceDirective} 'unsafe-inline' 'unsafe-eval' https://lovable.dev`,
    `style-src 'self' ${nonceDirective} 'unsafe-inline'`,
    `img-src 'self' data: https: blob:`,
    `font-src 'self' data:`,
    `connect-src 'self' https://zoqyxfvwyxeufqeiltad.supabase.co wss://zoqyxfvwyxeufqeiltad.supabase.co https://lovable.dev`,
    `media-src 'self' blob: data:`,
    `object-src 'none'`,
    `base-uri 'self'`,
    `form-action 'self'`,
    `frame-ancestors 'none'`,
    `upgrade-insecure-requests`
  ].join('; ');
};

/**
 * Get all security headers with optional configuration
 */
export const getSecurityHeaders = (config?: Partial<SecurityHeadersConfig>): Record<string, string> => {
  const {
    enableCSP = true,
    enableHSTS = true,
    enableFrameProtection = true,
    customCSP
  } = config || {};

  const headers: Record<string, string> = { ...DEFAULT_SECURITY_HEADERS };

  if (enableCSP) {
    headers['Content-Security-Policy'] = customCSP || generateCSPHeader();
  }

  if (enableHSTS) {
    Object.assign(headers, HSTS_HEADER);
  }

  if (!enableFrameProtection) {
    delete headers['X-Frame-Options'];
  }

  return headers;
};

/**
 * Apply security headers to fetch Response
 */
export const applySecurityHeaders = (response: Response, config?: Partial<SecurityHeadersConfig>): Response => {
  const headers = new Headers(response.headers);
  const securityHeaders = getSecurityHeaders(config);

  Object.entries(securityHeaders).forEach(([key, value]) => {
    headers.set(key, value);
  });

  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers
  });
};

/**
 * Security header middleware for API responses
 */
export const withSecurityHeaders = <T extends (...args: any[]) => Promise<Response>>(
  handler: T,
  config?: Partial<SecurityHeadersConfig>
): T => {
  return (async (...args: any[]) => {
    const response = await handler(...args);
    return applySecurityHeaders(response, config);
  }) as T;
};

/**
 * Generate nonce for CSP (use in index.html)
 */
export const generateNonce = (): string => {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) {
    return crypto.randomUUID().replace(/-/g, '');
  }
  return Math.random().toString(36).substring(2, 15) + Math.random().toString(36).substring(2, 15);
};
