/**
 * SECURITY FIX: Rate limiting utility for sensitive operations
 */

import { RATE_LIMITS } from './securityConstants';

interface RateLimitEntry {
  count: number;
  resetTime: number;
}

// In-memory store for rate limiting (in production, use Redis or similar)
const rateLimitStore = new Map<string, RateLimitEntry>();

export class RateLimiter {
  /**
   * Check if an action is rate limited
   * @param key - Unique identifier (user ID, IP, etc.)
   * @param limit - Maximum requests allowed
   * @param windowMs - Time window in milliseconds
   * @returns true if rate limited, false if allowed
   */
  static isRateLimited(key: string, limit: number = RATE_LIMITS.DEFAULT, windowMs: number = 60000): boolean {
    const now = Date.now();
    const entry = rateLimitStore.get(key);

    if (!entry || now > entry.resetTime) {
      // Reset or create new entry
      rateLimitStore.set(key, {
        count: 1,
        resetTime: now + windowMs
      });
      return false;
    }

    if (entry.count >= limit) {
      return true; // Rate limited
    }

    // Increment count
    entry.count++;
    rateLimitStore.set(key, entry);
    return false;
  }

  /**
   * Get remaining requests for a key
   */
  static getRemainingRequests(key: string, limit: number): number {
    const entry = rateLimitStore.get(key);
    if (!entry || Date.now() > entry.resetTime) {
      return limit;
    }
    return Math.max(0, limit - entry.count);
  }

  /**
   * Reset rate limit for a key
   */
  static reset(key: string): void {
    rateLimitStore.delete(key);
  }

  /**
   * Clean up expired entries
   */
  static cleanup(): void {
    const now = Date.now();
    for (const [key, entry] of rateLimitStore.entries()) {
      if (now > entry.resetTime) {
        rateLimitStore.delete(key);
      }
    }
  }
}

// Auto cleanup every 5 minutes
setInterval(() => {
  RateLimiter.cleanup();
}, 5 * 60 * 1000);

// Specific rate limiters for common operations
export const authRateLimiter = (key: string) => 
  RateLimiter.isRateLimited(`auth:${key}`, RATE_LIMITS.AUTH, 60000);

export const sensitiveOpRateLimiter = (key: string) => 
  RateLimiter.isRateLimited(`sensitive:${key}`, RATE_LIMITS.SENSITIVE, 60000);