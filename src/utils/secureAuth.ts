/**
 * SECURITY: Secure Authentication Utility
 * 
 * This utility provides a wrapper around authentication that uses
 * the rate-limited secure-auth edge function for enhanced security.
 * 
 * Benefits:
 * - Progressive rate limiting (5 attempts = delay, 10 = block)
 * - Brute force attack prevention
 * - Automatic logging of all auth attempts
 * - IP-based and email-based rate limiting
 */

import { supabase } from '@/integrations/supabase/client';
import { secureLog } from '@/utils/secureLogger';

interface SecureAuthResponse {
  session: any;
  user: any;
  success: boolean;
  error?: string;
  code?: string;
  retry_after?: number;
}

const TIMEOUT_MS = 10000;

/**
 * Create a timeout promise that rejects after the specified duration
 */
function createTimeoutPromise(ms: number, controller: AbortController): Promise<never> {
  return new Promise((_, reject) => {
    setTimeout(() => {
      controller.abort();
      reject(new Error('SECURE_AUTH_TIMEOUT'));
    }, ms);
  });
}

/**
 * Sign in using the secure authentication endpoint with rate limiting
 */
export async function secureSignIn(
  email: string, 
  password: string
): Promise<SecureAuthResponse> {
  const controller = new AbortController();
  
  try {
    let data: any;
    let error: any;

    try {
      const result = await Promise.race([
        supabase.functions.invoke('secure-auth', {
          body: {
            email: email.trim().toLowerCase(),
            password,
            action: 'login'
          },
          // @ts-ignore - signal may not be in type defs but is supported
          signal: controller.signal
        }),
        createTimeoutPromise(TIMEOUT_MS, controller)
      ]) as any;
      data = result.data;
      error = result.error;
    } catch (invokeErr: any) {
      if (invokeErr?.name === 'AbortError' || invokeErr?.message === 'SECURE_AUTH_TIMEOUT') {
        return {
          session: null,
          user: null,
          success: false,
          error: 'Authentication service timed out',
          code: 'SERVICE_UNAVAILABLE'
        };
      }
      throw invokeErr;
    }

    if (error) {
      secureLog.error('[secureSignIn] Edge function error', { code: error.name });
      
      let errorCode = 'FUNCTION_ERROR';
      let errorMessage = error.message || 'Authentication failed';
      
      if (error.message?.includes('503') || 
          error.message?.includes('unavailable') ||
          error.message?.includes('SERVICE_UNAVAILABLE') ||
          error.name === 'FunctionsHttpError') {
        errorCode = 'SERVICE_UNAVAILABLE';
        errorMessage = 'Authentication service temporarily unavailable';
      } else if (error.name === 'AuthRetryableFetchError' || 
                 error.message?.includes('fetch') ||
                 error.message?.includes('AuthRetryableFetchError')) {
        errorCode = 'AuthRetryableFetchError';
      }
      
      return {
        session: null,
        user: null,
        success: false,
        error: errorMessage,
        code: errorCode
      };
    }

    // Handle rate limiting response
    if (data.code === 'RATE_LIMITED') {
      return {
        session: null,
        user: null,
        success: false,
        error: data.error,
        code: 'RATE_LIMITED',
        retry_after: data.retry_after
      };
    }

    // Handle authentication error
    if (data.error) {
      return {
        session: null,
        user: null,
        success: false,
        error: data.error,
        code: data.code
      };
    }

    // Success
    return {
      session: data.session,
      user: data.user,
      success: true
    };
  } catch (error) {
    secureLog.error('[secureSignIn] Unexpected exception');
    return {
      session: null,
      user: null,
      success: false,
      error: 'An unexpected error occurred',
      code: 'EXCEPTION'
    };
  }
}

/**
 * Sign up using the secure authentication endpoint with rate limiting
 */
export async function secureSignUp(
  email: string, 
  password: string
): Promise<SecureAuthResponse> {
  const controller = new AbortController();
  
  try {
    let data: any;
    let error: any;

    try {
      const result = await Promise.race([
        supabase.functions.invoke('secure-auth', {
          body: {
            email: email.trim().toLowerCase(),
            password,
            action: 'signup'
          },
          // @ts-ignore - signal may not be in type defs but is supported
          signal: controller.signal
        }),
        createTimeoutPromise(TIMEOUT_MS, controller)
      ]) as any;
      data = result.data;
      error = result.error;
    } catch (invokeErr: any) {
      if (invokeErr?.name === 'AbortError' || invokeErr?.message === 'SECURE_AUTH_TIMEOUT') {
        return {
          session: null,
          user: null,
          success: false,
          error: 'Sign up service timed out',
          code: 'SERVICE_UNAVAILABLE'
        };
      }
      throw invokeErr;
    }

    if (error) {
      secureLog.error('[secureSignUp] Edge function error', { code: error.name });
      return {
        session: null,
        user: null,
        success: false,
        error: error.message || 'Sign up failed',
        code: 'FUNCTION_ERROR'
      };
    }

    // Handle rate limiting response
    if (data.code === 'RATE_LIMITED') {
      return {
        session: null,
        user: null,
        success: false,
        error: data.error,
        code: 'RATE_LIMITED',
        retry_after: data.retry_after
      };
    }

    // Handle authentication error
    if (data.error) {
      return {
        session: null,
        user: null,
        success: false,
        error: data.error,
        code: data.code
      };
    }

    // Success
    return {
      session: data.session,
      user: data.user,
      success: true
    };
  } catch (error) {
    secureLog.error('[secureSignUp] Unexpected exception');
    return {
      session: null,
      user: null,
      success: false,
      error: 'An unexpected error occurred',
      code: 'EXCEPTION'
    };
  }
}

/**
 * Format retry-after time for user display
 */
export function formatRetryAfter(seconds: number): string {
  if (seconds < 60) {
    return `${seconds} seconds`;
  }
  const minutes = Math.ceil(seconds / 60);
  return `${minutes} minute${minutes > 1 ? 's' : ''}`;
}

/**
 * Check if error is a rate limit error
 */
export function isRateLimitError(response: SecureAuthResponse): boolean {
  return response.code === 'RATE_LIMITED';
}
