/**
 * SECURITY FIX: Secure rate limiting for edge functions
 */

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.49.5';

interface RateLimitOptions {
  limit?: number;
  windowSeconds?: number;
  keyPrefix?: string;
}

export class EdgeRateLimit {
  private supabase;

  constructor(supabaseUrl: string, supabaseKey: string) {
    this.supabase = createClient(supabaseUrl, supabaseKey);
  }

  /**
   * Check if a request should be rate limited
   * @param identifier - Unique identifier (user ID, IP, etc.)
   * @param options - Rate limiting options
   * @returns Promise<boolean> - true if rate limited, false if allowed
   */
  async isRateLimited(
    identifier: string,
    options: RateLimitOptions = {}
  ): Promise<boolean> {
    const {
      limit = 100,
      windowSeconds = 60,
      keyPrefix = 'edge'
    } = options;

    try {
      const key = `${keyPrefix}:${identifier}`;
      
      const { data, error } = await this.supabase
        .rpc('check_rate_limit', {
          p_key: key,
          p_limit: limit,
          p_window_seconds: windowSeconds
        });

      if (error) {
        console.error('Rate limit check error:', error);
        // Fail closed for edge functions - block request if rate limiting fails
        return true;
      }

      return data || false;
    } catch (error) {
      console.error('Rate limiting error:', error);
      // Fail closed for edge functions - block request if rate limiting fails
      return true;
    }
  }

  /**
   * Get client IP from request headers
   */
  static getClientIP(request: Request): string {
    // Try multiple headers in order of preference
    const headers = [
      'cf-connecting-ip', // Cloudflare
      'x-forwarded-for',
      'x-real-ip',
      'x-client-ip'
    ];

    for (const header of headers) {
      const value = request.headers.get(header);
      if (value) {
        // Take first IP if comma-separated
        return value.split(',')[0].trim();
      }
    }

    return 'unknown';
  }

  /**
   * Create rate limit key from request
   */
  static createRateLimitKey(request: Request, userId?: string): string {
    if (userId) {
      return `user:${userId}`;
    }
    
    const ip = this.getClientIP(request);
    return `ip:${ip}`;
  }
}

// Rate limiting presets
export const RATE_LIMITS = {
  AUTH: { limit: 5, windowSeconds: 300 }, // 5 per 5 minutes
  API: { limit: 100, windowSeconds: 60 }, // 100 per minute
  SENSITIVE: { limit: 10, windowSeconds: 60 }, // 10 per minute
  PUBLIC: { limit: 1000, windowSeconds: 3600 } // 1000 per hour
};