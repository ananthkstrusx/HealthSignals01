/**
 * SECURITY FIX: Client-side security utilities
 */

import { SecureRateLimit } from './secureRateLimit';
import { secureLog } from './secureLogger';

export class ClientSecurity {
  /**
   * Validate and sanitize user input
   */
  static sanitizeInput(input: string): string {
    if (typeof input !== 'string') return '';
    
    // Remove potentially dangerous characters
    return input
      .replace(/[<>\"'%;()&+]/g, '')
      .trim()
      .substring(0, 1000); // Limit length
  }

  /**
   * Check if an operation should be rate limited
   */
  static async checkRateLimit(operation: string, userId?: string): Promise<boolean> {
    const identifier = userId || 'anonymous';
    
    try {
      return await SecureRateLimit.isRateLimited(identifier, {
        keyPrefix: operation,
        limit: 100,
        windowSeconds: 60
      });
    } catch (error) {
      secureLog.error('Rate limit check failed:', { operation });
      return false; // Fail open for client-side checks
    }
  }

  /**
   * Validate that a string is a valid UUID
   */
  static isValidUUID(uuid: string): boolean {
    const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
    return uuidRegex.test(uuid);
  }

  /**
   * Secure cookie settings for sidebar state
   */
  static getSecureCookieOptions() {
    return {
      secure: window.location.protocol === 'https:',
      sameSite: 'lax' as const,
      httpOnly: false, // Needed for client-side access
      maxAge: 86400 // 24 hours
    };
  }

  /**
   * Validate email format
   */
  static isValidEmail(email: string): boolean {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
  }

  /**
   * Generate secure random string
   */
  static generateSecureRandom(length: number = 32): string {
    const array = new Uint8Array(length);
    crypto.getRandomValues(array);
    return Array.from(array, byte => byte.toString(16).padStart(2, '0')).join('');
  }
}