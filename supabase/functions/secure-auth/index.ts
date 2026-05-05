/**
 * SECURITY: Secure Authentication Endpoint with Rate Limiting, Account Lockout, and direct GoTrue transport
 */

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.49.5';
import { z } from 'https://deno.land/x/zod@v3.22.4/mod.ts';
import { getSecureCorsHeaders } from '../_shared/corsSecure.ts';
import { emailSchema, handleValidationError } from '../_shared/inputValidation.ts';

interface RateLimitCheck {
  is_blocked: boolean;
  email_attempts: number;
  ip_attempts: number;
  block_reason?: string;
  retry_after: number;
}

interface AccountLockoutCheck {
  is_locked: boolean;
  locked_at?: string;
  locked_reason?: string;
  failed_attempts?: number;
  unlock_token?: string;
}

interface GoTrueSessionResponse {
  access_token: string;
  refresh_token: string;
  expires_in?: number;
  expires_at?: number;
  token_type?: string;
  user: any;
}

function getClientIP(request: Request): string {
  for (const header of ['cf-connecting-ip', 'x-forwarded-for', 'x-real-ip', 'x-client-ip']) {
    const value = request.headers.get(header);
    if (value) return value.split(',')[0].trim();
  }
  return 'unknown';
}

function getUserAgent(request: Request): string {
  return request.headers.get('user-agent') || 'unknown';
}

const authRequestSchema = z.object({
  email: emailSchema,
  password: z.string().min(6).max(128),
  action: z.enum(['login', 'signup'])
});

async function retryHttpAuthCall(fn: () => Promise<Response>, maxRetries = 3): Promise<Response> {
  let lastResponse: Response | null = null;
  let lastError: unknown;

  for (let attempt = 0; attempt < maxRetries; attempt++) {
    try {
      const response = await fn();
      if (response.status < 500) {
        return response;
      }

      lastResponse = response;
      if (attempt === maxRetries - 1) {
        return response;
      }
    } catch (error) {
      lastError = error;
      if (attempt === maxRetries - 1) {
        throw error;
      }
    }

    const delay = 500 * Math.pow(2, attempt);
    console.log(`Auth HTTP retry attempt ${attempt + 1}/${maxRetries} after ${delay}ms`);
    await new Promise((resolve) => setTimeout(resolve, delay));
  }

  if (lastResponse) return lastResponse;
  throw lastError;
}

async function loginWithPasswordDirect(supabaseUrl: string, anonKey: string, email: string, password: string): Promise<{ data: { session: any; user: any } | null; error: { message: string; name: string; code?: string } | null; }> {
  try {
    const response = await retryHttpAuthCall(() => fetch(`${supabaseUrl}/auth/v1/token?grant_type=password`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'apikey': anonKey,
        'Authorization': `Bearer ${anonKey}`,
      },
      body: JSON.stringify({ email, password }),
    }));

    const text = await response.text();
    let payload: any = {};
    try {
      payload = text ? JSON.parse(text) : {};
    } catch {
      // GoTrue returned non-JSON (e.g. 503 "upstream connect error...")
      if (!response.ok) {
        return {
          data: null,
          error: { message: 'Authentication service temporarily unavailable', name: 'ServiceUnavailable', code: 'SERVICE_UNAVAILABLE' },
        };
      }
      payload = {};
    }

    if (!response.ok) {
      return {
        data: null,
        error: {
          message: payload?.msg || payload?.error_description || payload?.error || 'Authentication failed',
          name: payload?.error_code || payload?.code || payload?.error || `HTTP_${response.status}`,
          code: payload?.code || payload?.error_code,
        },
      };
    }

    const sessionPayload = payload as GoTrueSessionResponse;
    return {
      data: {
        session: {
          access_token: sessionPayload.access_token,
          refresh_token: sessionPayload.refresh_token,
          expires_in: sessionPayload.expires_in,
          expires_at: sessionPayload.expires_at,
          token_type: sessionPayload.token_type,
          user: sessionPayload.user,
        },
        user: sessionPayload.user,
      },
      error: null,
    };
  } catch (error: any) {
    return {
      data: null,
      error: {
        message: error?.message || 'Authentication transport failed',
        name: error?.name || 'AuthRetryableFetchError',
      },
    };
  }
}

async function signupDirect(supabaseUrl: string, anonKey: string, email: string, password: string, emailRedirectTo: string): Promise<{ data: { session: any; user: any } | null; error: { message: string; name: string; code?: string } | null; }> {
  try {
    const response = await retryHttpAuthCall(() => fetch(`${supabaseUrl}/auth/v1/signup`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'apikey': anonKey,
        'Authorization': `Bearer ${anonKey}`,
      },
      body: JSON.stringify({
        email,
        password,
        data: {},
        gotrue_meta_security: {},
        code_challenge_method: 's256',
        redirect_to: emailRedirectTo,
      }),
    }));

    const text = await response.text();
    let payload: any = {};
    try {
      payload = text ? JSON.parse(text) : {};
    } catch {
      if (!response.ok) {
        return {
          data: null,
          error: { message: 'Authentication service temporarily unavailable', name: 'ServiceUnavailable', code: 'SERVICE_UNAVAILABLE' },
        };
      }
      payload = {};
    }

    if (!response.ok) {
      return {
        data: null,
        error: {
          message: payload?.msg || payload?.error_description || payload?.error || 'Signup failed',
          name: payload?.error_code || payload?.code || payload?.error || `HTTP_${response.status}`,
          code: payload?.code || payload?.error_code,
        },
      };
    }

    return {
      data: {
        session: payload?.session ?? null,
        user: payload?.user ?? null,
      },
      error: null,
    };
  } catch (error: any) {
    return {
      data: null,
      error: {
        message: error?.message || 'Signup transport failed',
        name: error?.name || 'AuthRetryableFetchError',
      },
    };
  }
}

Deno.serve(async (req) => {
  const origin = req.headers.get('origin');
  const corsHeaders = getSecureCorsHeaders(origin);

  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
  const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
  const supabaseAnonKey = Deno.env.get('SUPABASE_ANON_KEY')!;

  const supabaseAdmin = createClient(supabaseUrl, supabaseServiceKey);

  try {
    if (req.method !== 'POST') {
      return new Response(JSON.stringify({ error: 'Method not allowed' }), {
        status: 405,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const body = await req.json();
    const validationResult = authRequestSchema.safeParse(body);
    if (!validationResult.success) {
      return handleValidationError(validationResult.error, corsHeaders);
    }

    const { email, password, action } = validationResult.data;
    const normalizedEmail = email.toLowerCase().trim();
    const clientIP = getClientIP(req);
    const userAgent = getUserAgent(req);

    console.log('Auth attempt:', { email: normalizedEmail, action, clientIP });

    const { data: lockoutData, error: lockoutError } = await supabaseAdmin.rpc('check_account_lockout', {
      p_email: normalizedEmail,
    });

    if (!lockoutError && lockoutData && lockoutData.length > 0) {
      const lockout = lockoutData[0] as AccountLockoutCheck;
      if (lockout.is_locked) {
        return new Response(JSON.stringify({
          error: lockout.locked_reason || 'Account is locked due to multiple failed login attempts',
          code: 'ACCOUNT_LOCKED',
          locked_at: lockout.locked_at,
          failed_attempts: lockout.failed_attempts,
          message: 'Your account has been temporarily locked. Check your email for unlock instructions.'
        }), {
          status: 403,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }
    }

    const { data: rateLimitData, error: rateLimitError } = await supabaseAdmin.rpc('check_auth_rate_limit', {
      p_email: normalizedEmail,
      p_ip_address: clientIP,
    });

    if (rateLimitError) {
      return new Response(JSON.stringify({ error: 'Service temporarily unavailable', code: 'RATE_LIMIT_CHECK_FAILED' }), {
        status: 503,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const rateLimit = rateLimitData as RateLimitCheck;

    if (rateLimit.is_blocked) {
      await supabaseAdmin.rpc('log_auth_attempt', {
        p_email: normalizedEmail,
        p_ip_address: clientIP,
        p_attempt_type: action,
        p_status: 'rate_limited',
        p_failure_reason: rateLimit.block_reason || 'Rate limit exceeded',
        p_user_agent: userAgent,
        p_metadata: { email_attempts: rateLimit.email_attempts, ip_attempts: rateLimit.ip_attempts },
      });

      return new Response(JSON.stringify({
        error: rateLimit.block_reason || 'Too many authentication attempts',
        code: 'RATE_LIMITED',
        retry_after: rateLimit.retry_after,
      }), {
        status: 429,
        headers: { ...corsHeaders, 'Content-Type': 'application/json', 'Retry-After': String(rateLimit.retry_after) },
      });
    }

    if (rateLimit.retry_after > 0 && !rateLimit.is_blocked) {
      await new Promise((resolve) => setTimeout(resolve, rateLimit.retry_after * 1000));
    }

    const authResult = action === 'login'
      ? await loginWithPasswordDirect(supabaseUrl, supabaseAnonKey, normalizedEmail, password)
      : await signupDirect(supabaseUrl, supabaseAnonKey, normalizedEmail, password, `${req.headers.get('origin') || supabaseUrl}/`);

    const { data, error: authError } = authResult;

    await supabaseAdmin.rpc('log_auth_attempt', {
      p_email: normalizedEmail,
      p_ip_address: clientIP,
      p_attempt_type: action,
      p_status: authError ? 'failed' : 'success',
      p_failure_reason: authError?.message || null,
      p_user_agent: userAgent,
      p_metadata: { has_session: !!data?.session, user_id: data?.user?.id || null },
    });

    if (authError) {
      const errorMessage = authError.message || 'Authentication failed';
      const errorCode = authError.name || authError.code || 'AUTH_ERROR';
      console.error('Authentication failed:', { email: normalizedEmail, action, error: errorMessage, errorCode });

      if (
        errorCode.includes('500') ||
        errorCode.includes('HTTP_5') ||
        errorMessage.includes('transport') ||
        errorMessage.includes('temporarily unavailable') ||
        errorMessage.includes('fetch')
      ) {
        return new Response(JSON.stringify({
          error: 'Authentication service temporarily unavailable. Please try again.',
          code: 'SERVICE_UNAVAILABLE',
          is_retryable: true,
        }), {
          status: 503,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }

      const { count } = await supabaseAdmin
        .from('auth_attempts')
        .select('id', { count: 'exact', head: true })
        .eq('email', normalizedEmail)
        .eq('status', 'failed')
        .gte('created_at', new Date(Date.now() - 60 * 60 * 1000).toISOString());

      const failedCount = count || 0;

      if (failedCount >= 10) {
        const { data: lockoutId, error: lockError } = await supabaseAdmin.rpc('lock_account', {
          p_email: normalizedEmail,
          p_user_id: null,
          p_ip_address: clientIP,
          p_user_agent: userAgent,
          p_failed_attempts: failedCount,
        });

        if (!lockError && lockoutId) {
          const { data: lockoutInfo } = await supabaseAdmin
            .from('account_lockouts')
            .select('unlock_token')
            .eq('id', lockoutId)
            .single();

          if (lockoutInfo?.unlock_token) {
            try {
              await fetch(`${supabaseUrl}/functions/v1/send-unlock-email`, {
                method: 'POST',
                headers: {
                  'Content-Type': 'application/json',
                  'Authorization': `Bearer ${supabaseAnonKey}`,
                },
                body: JSON.stringify({
                  email: normalizedEmail,
                  unlock_token: lockoutInfo.unlock_token,
                  failed_attempts: failedCount,
                  locked_until: new Date(Date.now() + 60 * 60 * 1000).toISOString(),
                }),
              });
            } catch (emailError) {
              console.error('Error sending unlock email:', emailError);
            }
          }

          return new Response(JSON.stringify({
            error: 'Account locked due to multiple failed login attempts',
            code: 'ACCOUNT_LOCKED',
            message: 'Check your email for unlock instructions.',
          }), {
            status: 403,
            headers: { ...corsHeaders, 'Content-Type': 'application/json' },
          });
        }
      }

      return new Response(JSON.stringify({
        error: errorMessage,
        code: errorCode,
        remaining_attempts: Math.max(0, 10 - failedCount),
      }), {
        status: 401,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    return new Response(JSON.stringify({
      session: data?.session ?? null,
      user: data?.user ?? null,
      success: true,
    }), {
      status: 200,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  } catch (error) {
    console.error('Secure auth error:', error);
    return new Response(JSON.stringify({ error: 'Internal server error', code: 'INTERNAL_ERROR' }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});
