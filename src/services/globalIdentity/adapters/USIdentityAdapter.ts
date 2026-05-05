/**
 * US Identity Adapter
 * Implements ID.me OAuth2/OpenID Connect integration
 * 
 * Constraints:
 * - Token signature verification mandatory
 * - Attribute minimization required
 * - IAL2 enforcement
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
import { BaseIdentityAdapter } from '../IdentityProviderAdapter';

export class USIdentityAdapter extends BaseIdentityAdapter {
  private readonly SALT = 'us_idme_salt_v1';
  private readonly IDME_CLIENT_ID = 'demo_client_id'; // Would be environment variable
  private readonly IDME_REDIRECT_URI = typeof window !== 'undefined' 
    ? `${window.location.origin}/auth/callback/idme`
    : 'http://localhost:3000/auth/callback/idme';

  getProviderMetadata(): ProviderMetadata {
    return {
      provider_name: 'ID.me',
      country_code: 'US',
      supported_auth_methods: ['OAUTH2', 'OIDC'],
      min_assurance_level: 'IAL2',
      regulatory_authority: 'NIST',
      requires_redirect: true,
      inline_otp_supported: false
    };
  }

  async initiateAuthentication(request: AuthRequest): Promise<AuthInitiationResult> {
    const validation = this.validateRequest(request);
    if (!validation.valid) {
      throw new Error(`Invalid request: ${validation.errors.join(', ')}`);
    }

    const sessionId = `idme_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    const state = btoa(JSON.stringify({
      session_id: sessionId,
      consent_ref: request.consent_reference
    }));

    // Build OAuth2 authorization URL
    // In production: Use actual ID.me endpoints
    const authUrl = new URL('https://api.id.me/oauth/authorize');
    authUrl.searchParams.set('client_id', this.IDME_CLIENT_ID);
    authUrl.searchParams.set('redirect_uri', this.IDME_REDIRECT_URI);
    authUrl.searchParams.set('response_type', 'code');
    authUrl.searchParams.set('scope', 'openid profile verified_address');
    authUrl.searchParams.set('state', state);
    authUrl.searchParams.set('nonce', crypto.randomUUID());
    
    // Request IAL2 verification level
    authUrl.searchParams.set('ial', '2');

    console.log(`[USAdapter] Initiating ID.me OAuth flow for session ${sessionId}`);

    return {
      provider_session_id: sessionId,
      redirect_url: authUrl.toString(),
      expires_at: new Date(Date.now() + 10 * 60 * 1000),
      inline_flow: false
    };
  }

  async handleCallback(response: ProviderCallback): Promise<AuthVerificationResult> {
    console.log(`[USAdapter] Handling callback for session ${response.provider_session_id}`);

    if (response.error_code) {
      return {
        is_verified: false,
        verification_method: 'OAUTH2',
        assurance_level_achieved: 'IAL1',
        errors: [response.error_description || response.error_code]
      };
    }

    if (!response.authorization_code) {
      return {
        is_verified: false,
        verification_method: 'OAUTH2',
        assurance_level_achieved: 'IAL1',
        errors: ['Missing authorization code']
      };
    }

    // In production: Exchange code for tokens, verify signature, get user info
    // Simulated successful verification
    const rawIdentity = {
      sub: `idme_user_${Date.now()}`,
      given_name: 'John',
      family_name: 'Doe',
      birthdate: '1985-06-20',
      email: 'john.doe@example.com',
      email_verified: true,
      verified_address: {
        street_address: '123 Main St',
        locality: 'Anytown',
        region: 'CA',
        postal_code: '90210',
        country: 'US'
      },
      ial: 2,
      aal: 2
    };

    return {
      is_verified: true,
      provider_reference_id: rawIdentity.sub,
      raw_identity_payload: rawIdentity,
      verification_method: 'OAUTH2',
      assurance_level_achieved: this.mapIalToAssurance(rawIdentity.ial)
    };
  }

  normalizeIdentity(rawIdentity: Record<string, unknown>): VerifiedIdentity {
    const sub = rawIdentity.sub as string || '';
    const address = rawIdentity.verified_address as Record<string, string> | undefined;
    
    return {
      global_user_id: this.generateGlobalUserId(),
      country_code: 'US',
      national_id_hash: this.hashNationalId(sub, this.SALT),
      verified_name: `${rawIdentity.given_name || ''} ${rawIdentity.family_name || ''}`.trim() || 'Unknown',
      verified_dob: rawIdentity.birthdate as string,
      verification_source: 'ID.me',
      verification_method: 'OAUTH2',
      assurance_level: this.mapIalToAssurance(rawIdentity.ial as number),
      consent_timestamp: new Date(),
      verified_email: rawIdentity.email as string,
      verified_address: address ? this.formatAddress(address) : undefined,
      regulatory_reference: 'NIST-800-63-3'
    };
  }

  private mapIalToAssurance(ial: number | undefined): AssuranceLevel {
    switch (ial) {
      case 3: return 'IAL3';
      case 2: return 'IAL2';
      default: return 'IAL1';
    }
  }

  private formatAddress(address: Record<string, string>): string {
    const parts = [
      address.street_address,
      address.locality,
      address.region,
      address.postal_code,
      address.country
    ].filter(Boolean);
    return parts.join(', ');
  }
}
