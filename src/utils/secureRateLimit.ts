/**
 * SECURITY FIX: Secure rate limiting using Supabase database storage
 */

import { supabase } from '@/integrations/supabase/client';

interface RateLimitOptions {
  limit?: number;
  windowSeconds?: number;
  keyPrefix?: string;
}

export class SecureRateLimit {
  /**
   * Check if a request should be rate limited
   * @param identifier - Unique identifier (user ID, IP, etc.)
   * @param options - Rate limiting options
   * @returns Promise<boolean> - true if rate limited, false if allowed
   */
  static async isRateLimited(
    identifier: string,
    options: RateLimitOptions = {}
  ): Promise<boolean> {
    const {
      limit = 100,
      windowSeconds = 60,
      keyPrefix = 'default'
    } = options;

    try {
      const key = `${keyPrefix}:${identifier}`;
      
      const { data, error } = await supabase
        .rpc('check_rate_limit', {
          p_key: key,
          p_limit: limit,
          p_window_seconds: windowSeconds
        });

      if (error) {
        console.error('Rate limit check error:', error);
        // Fail open - allow request if rate limiting fails
        return false;
      }

      return data || false;
    } catch (error) {
      console.error('Rate limiting error:', error);
      // Fail open - allow request if rate limiting fails
      return false;
    }
  }

  /**
   * Check rate limit for authentication operations
   */
  static async checkAuthRateLimit(identifier: string): Promise<boolean> {
    return this.isRateLimited(identifier, {
      limit: 5,
      windowSeconds: 300, // 5 minutes
      keyPrefix: 'auth'
    });
  }

  /**
   * Check rate limit for sensitive operations
   */
  static async checkSensitiveRateLimit(identifier: string): Promise<boolean> {
    return this.isRateLimited(identifier, {
      limit: 10,
      windowSeconds: 60,
      keyPrefix: 'sensitive'
    });
  }

  /**
   * Check rate limit for API calls
   */
  static async checkApiRateLimit(identifier: string): Promise<boolean> {
    return this.isRateLimited(identifier, {
      limit: 1000,
      windowSeconds: 3600, // 1 hour
      keyPrefix: 'api'
    });
  }
}