/**
 * SECURITY FIX: Mass security update utility
 */

import { getSecureCorsHeaders } from './corsSecure.ts';
import { createSecureErrorResponse, handleSecureError } from './errorHandler.ts';

export interface SecurityUpdateConfig {
  enableRateLimit: boolean;
  enableAuditLogging: boolean;
  strictOriginValidation: boolean;
}

export class MassSecurityUpdater {
  static applySecurityFixes(
    request: Request,
    config: SecurityUpdateConfig = {
      enableRateLimit: true,
      enableAuditLogging: true,
      strictOriginValidation: true
    }
  ) {
    const origin = request.headers.get('origin');
    const corsHeaders = getSecureCorsHeaders(origin || undefined);
    
    // Handle CORS preflight
    if (request.method === 'OPTIONS') {
      return new Response(null, { headers: corsHeaders });
    }
    
    return { corsHeaders, config };
  }
  
  static createSecureResponse(data: any, status: number = 200, corsHeaders: Record<string, string>) {
    return new Response(JSON.stringify(data), {
      status,
      headers: {
        'Content-Type': 'application/json',
        ...corsHeaders
      }
    });
  }
  
  static handleError(error: unknown, corsHeaders: Record<string, string>) {
    return createSecureErrorResponse(error, 500, corsHeaders);
  }
}

export { getSecureCorsHeaders, createSecureErrorResponse, handleSecureError };