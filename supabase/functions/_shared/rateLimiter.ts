/**
 * SECURITY FIX: Rate limiting for edge functions
 */

interface RateLimitEntry {
  count: number;
  resetTime: number;
}

// In-memory store for rate limiting
const rateLimitStore = new Map<string, RateLimitEntry>();

export class RateLimiter {
  static isRateLimited(key: string, limit: number = 100, windowMs: number = 60000): boolean {
    const now = Date.now();
    const entry = rateLimitStore.get(key);

    if (!entry || now > entry.resetTime) {
      rateLimitStore.set(key, {
        count: 1,
        resetTime: now + windowMs
      });
      return false;
    }

    if (entry.count >= limit) {
      return true;
    }

    entry.count++;
    rateLimitStore.set(key, entry);
    return false;
  }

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