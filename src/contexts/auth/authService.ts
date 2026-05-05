import { createClient } from '@supabase/supabase-js';
import { supabase } from '@/integrations/supabase/client';
import { secureLog } from '@/utils/secureLogger';
import { secureSignIn, isRateLimitError, formatRetryAfter } from '@/utils/secureAuth';

const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL || 'https://zoqyxfvwyxeufqeiltad.supabase.co';
const SUPABASE_PUBLISHABLE_KEY = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InpvcXl4ZnZ3eXhldWZxZWlsdGFkIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NDI5NDQzMDYsImV4cCI6MjA1ODUyMDMwNn0.Tf6E1QMLrti6_YNCetLJ2D-xIpD5yg1gc7xt86nUCrY';

async function retryWithBackoff<T>(fn: () => Promise<T>, maxRetries = 2, baseDelay = 500): Promise<T> {
  let lastError: any;

  for (let attempt = 0; attempt < maxRetries; attempt++) {
    try {
      return await fn();
    } catch (error: any) {
      lastError = error;
      if (!isTransportError(error) || attempt === maxRetries - 1) {
        throw error;
      }

      const delay = baseDelay * Math.pow(2, attempt);
      secureLog.warn(`AuthService: Retry attempt ${attempt + 1}/${maxRetries} after ${delay}ms`);
      await new Promise((resolve) => setTimeout(resolve, delay));
    }
  }

  throw lastError;
}

function isTransportError(error: any): boolean {
  const msg = error?.message || '';
  return (
    msg.includes('unavailable') ||
    msg.includes('503') ||
    msg.includes('fetch') ||
    msg.includes('upstream') ||
    msg.includes('AuthRetryableFetchError') ||
    msg.includes('SERVICE_UNAVAILABLE') ||
    msg.includes('FUNCTION_ERROR') ||
    msg === '{}' ||
    msg === '' ||
    error?.name === 'AuthRetryableFetchError'
  );
}

function isTransportErrorResponse(response: any): boolean {
  if (!response?.error) return false;
  return (
    response.error === '{}' ||
    response.error.includes('unavailable') ||
    response.error.includes('fetch') ||
    response.error.includes('SERVICE_UNAVAILABLE')
  );
}

function createIsolatedAuthClient() {
  return createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false,
      flowType: 'pkce',
    },
  });
}

async function resetLocalAuthState() {
  try {
    await supabase.auth.signOut({ scope: 'local' });
  } catch (error) {
    secureLog.warn('AuthService: Local signOut failed during reset', error);
  }

  if (typeof window !== 'undefined') {
    const localKeys = Object.keys(window.localStorage).filter(
      (key) => key.includes('supabase') || key.includes('auth-token') || key.startsWith('sb-')
    );
    for (const key of localKeys) {
      window.localStorage.removeItem(key);
    }

    const sessionKeys = Object.keys(window.sessionStorage).filter(
      (key) => key.includes('supabase') || key.includes('auth-token') || key.startsWith('sb-')
    );
    for (const key of sessionKeys) {
      window.sessionStorage.removeItem(key);
    }
  }
}

async function directSignInWithIsolatedClient(email: string, password: string): Promise<boolean> {
  const isolatedClient = createIsolatedAuthClient();
  const { data, error } = await isolatedClient.auth.signInWithPassword({
    email: email.trim().toLowerCase(),
    password,
  });

  if (error) {
    const errorMessage = error.message && error.message !== '{}' ? error.message : 'Authentication service error';
    secureLog.error('AuthService: Isolated direct sign in failed', { error: errorMessage });

    if (error.message === '{}' || !error.message || error.name === 'AuthRetryableFetchError') {
      throw new Error('Authentication service is temporarily unavailable. Please try again.');
    }

    throw new Error(errorMessage);
  }

  if (!data?.session) {
    return false;
  }

  const { error: sessionError } = await supabase.auth.setSession({
    access_token: data.session.access_token,
    refresh_token: data.session.refresh_token,
  });

  if (sessionError) {
    secureLog.error('AuthService: Error setting main client session from isolated auth', { errorType: sessionError.name });
    throw sessionError;
  }

  secureLog.info('AuthService: Isolated direct sign in successful', { userId: data.user?.id });
  return true;
}

export const authService = {
  signIn: async (email: string, password: string): Promise<boolean> => {
    secureLog.info('AuthService: Attempting parallel sign in (direct + secure)');

    const trimmedEmail = email.trim().toLowerCase();

    // Fast path: direct GoTrue auth (no DB rate-limit queries)
    const directPromise = directSignInWithIsolatedClient(trimmedEmail, password)
      .then(() => ({ source: 'direct' as const, success: true }))
      .catch((err: any) => {
        // Credentials errors should propagate immediately
        if (err.message?.includes('Invalid login credentials') ||
            err.message?.includes('Email not confirmed')) {
          throw err;
        }
        // Transport errors: let the race continue
        return { source: 'direct' as const, success: false, error: err };
      });

    // Secure path: edge function with rate limiting (may be slow if DB is degraded)
    const securePromise = secureSignIn(trimmedEmail, password)
      .then((response) => {
        if (response.success && response.session && response.user) {
          return { source: 'secure' as const, success: true, response };
        }
        // Rate limit and lockout errors should propagate
        if (isRateLimitError(response)) {
          const retryAfter = response.retry_after || 60;
          throw new Error(`Too many login attempts. Please try again in ${formatRetryAfter(retryAfter)}.`);
        }
        if (response.code === 'ACCOUNT_LOCKED') {
          throw new Error(response.error || 'Account locked due to multiple failed login attempts');
        }
        return { source: 'secure' as const, success: false, error: response.error };
      })
      .catch((err: any) => {
        // Re-throw rate limit / lockout errors
        if (err.message?.includes('Too many login attempts') || err.message?.includes('Account locked')) {
          throw err;
        }
        return { source: 'secure' as const, success: false, error: err };
      });

    try {
      // Race: use whichever succeeds first
      const winner = await Promise.race([directPromise, securePromise]);

      if (winner.success) {
        if (winner.source === 'secure' && (winner as any).response?.session) {
          // Secure path won — set session from edge function response
          const sess = (winner as any).response.session;
          const { error: sessionError } = await supabase.auth.setSession({
            access_token: sess.access_token,
            refresh_token: sess.refresh_token,
          });
          if (sessionError) throw sessionError;
        }
        // Direct path already sets session internally via setSession
        secureLog.info(`AuthService: Sign in succeeded via ${winner.source} path`);
        return true;
      }

      // If race winner failed but wasn't a credentials error, wait for the other
      const results = await Promise.allSettled([directPromise, securePromise]);
      for (const r of results) {
        if (r.status === 'fulfilled' && r.value.success) {
          if (r.value.source === 'secure' && (r.value as any).response?.session) {
            const sess = (r.value as any).response.session;
            await supabase.auth.setSession({
              access_token: sess.access_token,
              refresh_token: sess.refresh_token,
            });
          }
          secureLog.info(`AuthService: Sign in succeeded via ${r.value.source} path (after allSettled)`);
          return true;
        }
      }

      // Both failed — throw most useful error
      throw new Error('Authentication failed. Please check your credentials and try again.');
    } catch (error: any) {
      // Let meaningful errors through (credentials, rate limit, lockout)
      throw error;
    }
  },

  directSignInWithRetry: async (email: string, password: string): Promise<boolean> => {
    return retryWithBackoff(() => directSignInWithIsolatedClient(email, password), 2, 500);
  },

  directSignIn: async (email: string, password: string): Promise<boolean> => {
    return directSignInWithIsolatedClient(email, password);
  },

  signOut: async (): Promise<void> => {
    try {
      await supabase.auth.signOut({ scope: 'global' });
    } catch (error) {
      secureLog.error('AuthService: Sign out error', { errorType: error?.name });
      throw error;
    }
  },

  updateUserProfileImage: async (user: any, imageUrl: string): Promise<boolean> => {
    if (!user) return false;

    try {
      const { error } = await supabase.auth.updateUser({
        data: { avatar_url: imageUrl },
      });

      if (error) {
        secureLog.error('Error updating user profile image', { errorType: error.name });
        return false;
      }

      return true;
    } catch (error) {
      secureLog.error('Unexpected error updating profile image', { errorType: error?.name });
      return false;
    }
  },
};
