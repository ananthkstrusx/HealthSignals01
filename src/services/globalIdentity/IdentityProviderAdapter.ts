/**
 * Identity Provider Adapter Interface
 * All country integrations MUST implement this interface
 * This is the primary contract for pluggable identity providers
 */

import {
  ProviderMetadata,
  AuthRequest,
  AuthInitiationResult,
  ProviderCallback,
  AuthVerificationResult,
  VerifiedIdentity,
  AssuranceLevel
} from '@/types/globalIdentity';

/**
 * Core adapter interface that all identity providers must implement
 * No country-specific logic should exist outside of adapter implementations
 */
export interface IdentityProviderAdapter {
  /**
   * Get metadata about this provider
   * Used for UI display and capability checking
   */
  getProviderMetadata(): ProviderMetadata;

  /**
   * Initiate the authentication flow
   * Returns either a redirect URL (OAuth) or inline flow data (OTP)
   */
  initiateAuthentication(request: AuthRequest): Promise<AuthInitiationResult>;

  /**
   * Handle the callback from the identity provider
   * Validates signatures, verifies tokens, processes OTPs
   */
  handleCallback(response: ProviderCallback): Promise<AuthVerificationResult>;

  /**
   * Normalize raw identity data to our standard VerifiedIdentity format
   * This MUST be implemented - no raw provider data should leak out
   */
  normalizeIdentity(rawIdentity: Record<string, unknown>): VerifiedIdentity;

  /**
   * Determine the achieved assurance level from verification result
   */
  getAssuranceLevel(result: AuthVerificationResult): AssuranceLevel;

  /**
   * Validate that a request meets minimum requirements for this provider
   */
  validateRequest(request: AuthRequest): { valid: boolean; errors: string[] };

  /**
   * Clean up any session data (optional)
   */
  cleanup?(sessionId: string): Promise<void>;
}

/**
 * Base class with common functionality for adapters
 * Adapters can extend this for shared utilities
 */
export abstract class BaseIdentityAdapter implements IdentityProviderAdapter {
  abstract getProviderMetadata(): ProviderMetadata;
  abstract initiateAuthentication(request: AuthRequest): Promise<AuthInitiationResult>;
  abstract handleCallback(response: ProviderCallback): Promise<AuthVerificationResult>;
  abstract normalizeIdentity(rawIdentity: Record<string, unknown>): VerifiedIdentity;

  getAssuranceLevel(result: AuthVerificationResult): AssuranceLevel {
    return result.assurance_level_achieved || 'IAL1';
  }

  validateRequest(request: AuthRequest): { valid: boolean; errors: string[] } {
    const errors: string[] = [];
    
    if (!request.global_session_id) {
      errors.push('Missing global_session_id');
    }
    if (!request.consent_reference) {
      errors.push('Missing consent_reference');
    }
    if (!request.requested_assurance_level) {
      errors.push('Missing requested_assurance_level');
    }

    return { valid: errors.length === 0, errors };
  }

  /**
   * Hash a national ID for storage (never store raw IDs)
   */
  protected hashNationalId(nationalId: string, salt: string): string {
    // In production, use crypto.subtle.digest with proper salting
    const combined = `${salt}:${nationalId}`;
    let hash = 0;
    for (let i = 0; i < combined.length; i++) {
      const char = combined.charCodeAt(i);
      hash = ((hash << 5) - hash) + char;
      hash = hash & hash;
    }
    return `hash_${Math.abs(hash).toString(16)}`;
  }

  /**
   * Generate a global user ID (UUID v4)
   */
  protected generateGlobalUserId(): string {
    return crypto.randomUUID();
  }
}
