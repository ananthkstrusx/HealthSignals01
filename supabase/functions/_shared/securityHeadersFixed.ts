/**
 * SECURITY FIX: Enhanced security headers with proper CORS validation
 */

export interface SecurityConfig {
  allowedOrigins: string[];
  environment: 'development' | 'production';
}

export function getSecureHeaders(origin?: string | null): Record<string, string> {
  const allowedOrigins = [
    'https://lovable.dev',
    'https://lovable.app',
    'https://zoqyxfvwyxeufqeiltad.supabase.co'
  ];
  
  // Add localhost only in development
  if (Deno.env.get('DENO_ENV') === 'development' || 
      Deno.env.get('NODE_ENV') === 'development') {
    allowedOrigins.push('http://localhost:3000', 'http://localhost:5173');
  }
  
  // Check if origin matches allowed patterns
  const isOriginAllowed = origin && (
    allowedOrigins.includes(origin) ||
    origin.endsWith('.lovableproject.com')
  );
  
  return {
    'Access-Control-Allow-Origin': isOriginAllowed ? origin : 'null',
    'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
    'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
    'Access-Control-Max-Age': '86400',
    'Vary': 'Origin',
    'X-Content-Type-Options': 'nosniff',
    'X-Frame-Options': 'DENY',
    'X-XSS-Protection': '1; mode=block',
    'Referrer-Policy': 'strict-origin-when-cross-origin',
    'Content-Security-Policy': "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: https:; connect-src 'self' https://zoqyxfvwyxeufqeiltad.supabase.co; font-src 'self'; object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'none';"
  };
}

export function createSecureResponse(data: any, status: number = 200, origin?: string | null): Response {
  return new Response(
    JSON.stringify(data),
    {
      status,
      headers: {
        'Content-Type': 'application/json',
        ...getSecureHeaders(origin)
      }
    }
  );
}

export function handleCorsPreflightSecure(req: Request): Response | null {
  if (req.method === 'OPTIONS') {
    const origin = req.headers.get('origin');
    return new Response(null, { headers: getSecureHeaders(origin) });
  }
  return null;
}