/**
 * SECURITY FIX: Centralized secure CORS and security headers
 */

export interface SecurityConfig {
  allowedOrigins: string[];
  environment: 'development' | 'production';
}

export function getSecureCorsHeaders(config?: SecurityConfig): Record<string, string> {
  const defaultConfig: SecurityConfig = {
    allowedOrigins: [
      'https://zoqyxfvwyxeufqeiltad.supabase.co',
      'http://localhost:3000', // Only for development
    ],
    environment: Deno.env.get('NODE_ENV') === 'production' ? 'production' : 'development'
  };
  
  const finalConfig = { ...defaultConfig, ...config };
  
  // Production: Restrict origins strictly
  const allowedOrigin = finalConfig.environment === 'production' 
    ? finalConfig.allowedOrigins[0] // Only production origin
    : finalConfig.allowedOrigins.join(', '); // Dev can be more permissive
  
  return {
    'Access-Control-Allow-Origin': allowedOrigin,
    'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
    'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
    'Access-Control-Max-Age': '86400',
    'X-Content-Type-Options': 'nosniff',
    'X-Frame-Options': 'DENY', 
    'X-XSS-Protection': '1; mode=block',
    'Referrer-Policy': 'strict-origin-when-cross-origin',
    'Content-Security-Policy': "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: https:; connect-src 'self' https://zoqyxfvwyxeufqeiltad.supabase.co; font-src 'self'; object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'none';"
  };
}

export function createSecureResponse(data: any, status: number = 200, config?: SecurityConfig): Response {
  return new Response(
    JSON.stringify(data),
    {
      status,
      headers: {
        'Content-Type': 'application/json',
        ...getSecureCorsHeaders(config)
      }
    }
  );
}

export function createSecureErrorResponse(message: string, status: number = 400, config?: SecurityConfig): Response {
  return new Response(
    JSON.stringify({ 
      error: message,
      timestamp: new Date().toISOString(),
      secure: true
    }),
    {
      status,
      headers: {
        'Content-Type': 'application/json',
        ...getSecureCorsHeaders(config)
      }
    }
  );
}

export class SecurityHeadersMiddleware {
  static applyHeaders(response: Response, corsHeaders: Record<string, string>): Response {
    const newHeaders = new Headers(response.headers);
    Object.entries(corsHeaders).forEach(([key, value]) => {
      newHeaders.set(key, value);
    });
    
    return new Response(response.body, {
      status: response.status,
      statusText: response.statusText,
      headers: newHeaders
    });
  }
}