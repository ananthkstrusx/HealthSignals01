/**
 * Global Identity Service
 * Unified API for identity verification across all countries
 * Orchestrates adapters, consent, and audit logging
 */

import {
  CountryCode,
  AssuranceLevel,
  AuthInitiationResult,
  ProviderCallback,
  VerifiedIdentity
} from '@/types/globalIdentity';
import { IdentityProviderRegistry } from './IdentityProviderRegistry';
import { ConsentService, CONSENT_SCOPES } from './ConsentService';
import { AuditService } from './AuditService';

export class GlobalIdentityService {
  private static instance: GlobalIdentityService;

  private constructor() {}

  static getInstance(): GlobalIdentityService {
    if (!GlobalIdentityService.instance) {
      GlobalIdentityService.instance = new GlobalIdentityService();
    }
    return GlobalIdentityService.instance;
  }

  /**
   * Initiate identity verification for a user
   * This is the main entry point for starting verification
   */
  async initiateVerification(
    userId: string,
    countryCode: CountryCode,
    assuranceLevel: AssuranceLevel = 'IAL2'
  ): Promise<AuthInitiationResult> {
    // 1. Get provider for country
    const provider = IdentityProviderRegistry.getProvider(countryCode);
    if (!provider) {
      throw new Error(`No identity provider registered for country: ${countryCode}`);
    }

    const providerMeta = provider.getProviderMetadata();

    // 2. Validate assurance level
    if (!this.meetsAssuranceLevel(providerMeta.min_assurance_level, assuranceLevel)) {
      throw new Error(
        `Provider ${providerMeta.provider_name} cannot meet requested assurance level ${assuranceLevel}`
      );
    }

    // 3. Capture consent (REQUIRED before any identity operation)
    const consent = await ConsentService.captureConsent(
      userId,
      countryCode,
      'identity_verification',
      [CONSENT_SCOPES.IDENTITY_VERIFICATION, CONSENT_SCOPES.DEMOGRAPHIC_DATA]
    );

    // 4. Log audit event
    await AuditService.logAuthAttempt(
      userId,
      countryCode,
      providerMeta.provider_name
    );

    await AuditService.logConsentCaptured(
      userId,
      countryCode,
      consent.consent_id
    );

    // 5. Initiate authentication with provider
    const sessionId = crypto.randomUUID();
    const result = await provider.initiateAuthentication({
      global_session_id: sessionId,
      country_code: countryCode,
      requested_assurance_level: assuranceLevel,
      consent_reference: consent.consent_id
    });

    console.log(`[GlobalIdentityService] Verification initiated for ${countryCode}`, {
      sessionId: result.provider_session_id,
      inlineFlow: result.inline_flow,
      expiresAt: result.expires_at
    });

    return result;
  }

  /**
   * Complete verification after callback from provider
   */
  async completeVerification(
    countryCode: CountryCode,
    callback: ProviderCallback
  ): Promise<VerifiedIdentity | null> {
    // 1. Get provider
    const provider = IdentityProviderRegistry.getProvider(countryCode);
    if (!provider) {
      console.error(`[GlobalIdentityService] No provider for ${countryCode}`);
      return null;
    }

    const providerMeta = provider.getProviderMetadata();

    // 2. Handle callback
    const result = await provider.handleCallback(callback);

    // 3. Log result
    await AuditService.logVerificationResult(
      callback.provider_session_id,
      countryCode,
      result.is_verified,
      result.assurance_level_achieved,
      providerMeta.provider_name,
      result.errors?.join(', ')
    );

    // 4. If not verified, return null (fail closed)
    if (!result.is_verified) {
      console.log(`[GlobalIdentityService] Verification failed for ${countryCode}`, result.errors);
      return null;
    }

    // 5. Normalize identity (MANDATORY - no raw data leaks)
    const identity = provider.normalizeIdentity(result.raw_identity_payload || {});

    console.log(`[GlobalIdentityService] Verification completed for ${countryCode}`, {
      assuranceLevel: identity.assurance_level,
      source: identity.verification_source
    });

    return identity;
  }

  /**
   * Verify OTP for inline flows (Aadhaar, MyKad)
   */
  async verifyOtp(
    countryCode: CountryCode,
    sessionId: string,
    otp: string
  ): Promise<VerifiedIdentity | null> {
    return this.completeVerification(countryCode, {
      provider_session_id: sessionId,
      otp,
      callback_timestamp: new Date()
    });
  }

  /**
   * Handle OAuth callback (Singpass, ID.me)
   */
  async handleOAuthCallback(
    countryCode: CountryCode,
    sessionId: string,
    authorizationCode: string
  ): Promise<VerifiedIdentity | null> {
    return this.completeVerification(countryCode, {
      provider_session_id: sessionId,
      authorization_code: authorizationCode,
      callback_timestamp: new Date()
    });
  }

  /**
   * Get list of supported countries
   */
  getSupportedCountries(): CountryCode[] {
    return IdentityProviderRegistry.listSupportedCountries();
  }

  /**
   * Check if a country is supported
   */
  isCountrySupported(countryCode: CountryCode): boolean {
    return IdentityProviderRegistry.hasProvider(countryCode);
  }

  /**
   * Get provider metadata for a country
   */
  getProviderInfo(countryCode: CountryCode) {
    const provider = IdentityProviderRegistry.getProvider(countryCode);
    return provider?.getProviderMetadata();
  }

  /**
   * Check if assurance level can be met
   */
  private meetsAssuranceLevel(providerLevel: AssuranceLevel, requested: AssuranceLevel): boolean {
    const levels = { 'IAL1': 1, 'IAL2': 2, 'IAL3': 3 };
    return levels[providerLevel] >= levels[requested] || levels[providerLevel] >= 2;
  }
}

// Export singleton instance
export const globalIdentityService = GlobalIdentityService.getInstance();
