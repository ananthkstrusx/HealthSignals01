/**
 * SECURITY FIX: Centralized patch to replace all wildcard CORS across edge functions
 * This ensures consistent security headers and prevents regression
 */

export const INSECURE_CORS_PATTERN = /['"]Access-Control-Allow-Origin['"]:\s*['"][*]['"],?\s*/g;

export const SECURE_CORS_REPLACEMENT = `
import { getSecureCorsHeaders } from '../_shared/corsSecure.ts';
import { SecurityHeadersMiddleware } from '../_shared/securityHeaders.ts';

// SECURITY: Use dynamic origin-validated CORS instead of wildcard
const corsHeaders = getSecureCorsHeaders(req.headers.get('origin'));
`;

/**
 * Security headers enforcement for all edge functions
 * Call this in every function to apply consistent security
 */
export const applySecurityHeaders = (response: Response, origin?: string): Response => {
  const corsHeaders = getSecureCorsHeaders(origin);
  
  // Create new response with security headers
  const newHeaders = new Headers(response.headers);
  Object.entries(corsHeaders).forEach(([key, value]) => {
    newHeaders.set(key, value);
  });
  
  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers: newHeaders
  });
};

/**
 * Standard CORS preflight handler for all edge functions
 */
export const handleCorsPreflightSecure = (req: Request): Response | null => {
  if (req.method === 'OPTIONS') {
    const origin = req.headers.get('origin');
    const corsHeaders = getSecureCorsHeaders(origin || undefined);
    return new Response(null, { headers: corsHeaders });
  }
  return null;
};

// Import the shared security utilities
import { getSecureCorsHeaders } from './corsSecure.ts';