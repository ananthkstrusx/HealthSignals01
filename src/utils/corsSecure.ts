/**
 * SECURITY FIX: Secure CORS configuration
 * Restricts origins and provides proper security headers
 */

// SECURITY FIX: Environment-specific allowed origins with proper wildcard handling
const getAllowedOrigins = (): string[] => {
  const origins = [
    'https://lovable.dev',
    'https://lovable.app'
  ];
  
  // Add localhost only in development
  if (process.env.NODE_ENV === 'development') {
    origins.push('http://localhost:3000', 'http://localhost:5173');
  }
  
  return origins;
};

// Secure CORS headers with strict origin validation
export const getSecureCorsHeaders = (origin?: string): Record<string, string> => {
  const allowedOrigins = getAllowedOrigins();
  const isOriginAllowed = origin && allowedOrigins.includes(origin);

  // SECURITY: Reject unrecognized origins by omitting Access-Control-Allow-Origin header
  const headers: Record<string, string> = {
    'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
    'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
    'Access-Control-Max-Age': '86400', // Cache preflight for 24 hours
    'Vary': 'Origin', // Important for caching
    // Additional security headers
    'X-Content-Type-Options': 'nosniff',
    'X-Frame-Options': 'DENY',
    'X-XSS-Protection': '1; mode=block',
    'Referrer-Policy': 'strict-origin-when-cross-origin'
  };
  
  // Only set Access-Control-Allow-Origin for recognized origins
  if (isOriginAllowed && origin) {
    headers['Access-Control-Allow-Origin'] = origin;
  }
  
  return headers;
};

// Helper for edge functions
export const handleCorsRequest = (request: Request): Response | null => {
  if (request.method === 'OPTIONS') {
    const origin = request.headers.get('origin');
    return new Response(null, { 
      headers: getSecureCorsHeaders(origin) 
    });
  }
  return null;
};