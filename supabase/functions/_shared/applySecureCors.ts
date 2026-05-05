/**
 * SECURITY FIX: Universal CORS security helper for all edge functions
 * Usage: Import this and replace all wildcard CORS headers
 */

import { getSecureCorsHeaders } from './corsSecure.ts';

/**
 * Get secure CORS headers for a request
 * @param req - The incoming request
 * @returns Secure CORS headers with origin validation
 */
export function getRequestCorsHeaders(req: Request): Record<string, string> {
  const origin = req.headers.get('origin');
  return getSecureCorsHeaders(origin || undefined);
}

/**
 * Handle CORS preflight requests
 * @param req - The incoming request
 * @returns Response for preflight or null if not a preflight request
 */
export function handleCorsPreflightRequest(req: Request): Response | null {
  if (req.method === 'OPTIONS') {
    return new Response(null, { 
      headers: getRequestCorsHeaders(req),
      status: 204
    });
  }
  return null;
}

/**
 * Create error response with secure CORS headers
 * @param req - The incoming request
 * @param error - Error message
 * @param status - HTTP status code
 * @returns Error response with secure headers
 */
export function createErrorResponse(
  req: Request,
  error: string | Error,
  status: number = 400
): Response {
  const message = error instanceof Error ? error.message : error;
  return new Response(
    JSON.stringify({ error: message }),
    {
      status,
      headers: {
        ...getRequestCorsHeaders(req),
        'Content-Type': 'application/json'
      }
    }
  );
}

/**
 * Create success response with secure CORS headers
 * @param req - The incoming request
 * @param data - Response data
 * @param status - HTTP status code
 * @returns Success response with secure headers
 */
export function createSuccessResponse(
  req: Request,
  data: any,
  status: number = 200
): Response {
  return new Response(
    JSON.stringify(data),
    {
      status,
      headers: {
        ...getRequestCorsHeaders(req),
        'Content-Type': 'application/json'
      }
    }
  );
}
