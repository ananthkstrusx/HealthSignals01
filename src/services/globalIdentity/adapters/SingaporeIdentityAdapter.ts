/**
 * Singapore Identity Adapter
 * Implements Singpass OAuth2 and MyInfo integration
 * 
 * Constraints:
 * - GovTech-approved redirect flows only
 * - Session-bound authentication
 * - PDPA compliance required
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

export class SingaporeIdentityAdapter extends BaseIdentityAdapter {
  private readonly SALT = 'sg_singpass_salt_v1';
  private readonly SINGPASS_CLIENT_ID = 'demo_client_id';
  private readonly REDIRECT_URI = typeof window !== 'undefined'
    ? `${window.location.origin}/auth/callback/singpass`
    : 'http://localhost:3000/auth/callback/singpass';

  getProviderMetadata(): ProviderMetadata {
    return {
      provider_name: 'Singpass',
      country_code: 'SG',
      supported_auth_methods: ['OAUTH2', 'MYINFO'],
      min_assurance_level: 'IAL2',
      regulatory_authority: 'GovTech',
      requires_redirect: true,
      inline_otp_supported: false
    };
  }

  async initiateAuthentication(request: AuthRequest): Promise<AuthInitiationResult> {
    const validation = this.validateRequest(request);
    if (!validation.valid) {
      throw new Error(`Invalid request: ${validation.errors.join(', ')}`);
    }

    const sessionId = `singpass_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    const state = btoa(JSON.stringify({
      session_id: sessionId,
      consent_ref: request.consent_reference
    }));

    // Build Singpass authorization URL
    // In production: Use actual Singpass endpoints
    const authUrl = new URL('https://stg-id.singpass.gov.sg/auth');
    authUrl.searchParams.set('client_id', this.SINGPASS_CLIENT_ID);
    authUrl.searchParams.set('redirect_uri', this.REDIRECT_URI);
    authUrl.searchParams.set('response_type', 'code');
    authUrl.searchParams.set('scope', 'openid');
    authUrl.searchParams.set('state', state);
    authUrl.searchParams.set('nonce', crypto.randomUUID());

    console.log(`[SingaporeAdapter] Initiating Singpass OAuth flow for session ${sessionId}`);

    return {
      provider_session_id: sessionId,
      redirect_url: authUrl.toString(),
      expires_at: new Date(Date.now() + 5 * 60 * 1000), // 5 minutes (shorter for Singpass)
      inline_flow: false
    };
  }

  async handleCallback(response: ProviderCallback): Promise<AuthVerificationResult> {
    console.log(`[SingaporeAdapter] Handling callback for session ${response.provider_session_id}`);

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

    // In production: Exchange code for tokens, verify with Singpass, get MyInfo data
    // Simulated successful verification
    const rawIdentity = {
      sub: `singpass_${Date.now()}`,
      nric_last4: '123A', // Only last 4 characters
      nric_token: `nric_token_${Date.now()}`, // Virtual ID token
      name: 'Tan Ah Kow',
      dob: '1982-08-15',
      sex: 'M',
      nationality: 'Singaporean',
      // MyInfo data (if authorized)
      regadd: {
        type: 'SG',
        block: '123',
        building: '',
        floor: '08',
        unit: '888',
        street: 'Test Street',
        postal: '123456',
        country: 'SG'
      },
      email: 'tan.ahkow@example.com',
      mobileno: {
        prefix: '+65',
        areacode: '',
        nbr: '91234567'
      }
    };

    return {
      is_verified: true,
      provider_reference_id: rawIdentity.nric_token,
      raw_identity_payload: rawIdentity,
      verification_method: 'OAUTH2',
      assurance_level_achieved: 'IAL2'
    };
  }

  normalizeIdentity(rawIdentity: Record<string, unknown>): VerifiedIdentity {
    const nricToken = rawIdentity.nric_token as string || '';
    const regadd = rawIdentity.regadd as Record<string, string> | undefined;
    const mobileno = rawIdentity.mobileno as Record<string, string> | undefined;
    
    return {
      global_user_id: this.generateGlobalUserId(),
      country_code: 'SG',
      national_id_hash: this.hashNationalId(nricToken, this.SALT),
      verified_name: rawIdentity.name as string || 'Unknown',
      verified_dob: rawIdentity.dob as string,
      verification_source: 'Singpass',
      verification_method: 'OAUTH2',
      assurance_level: 'IAL2',
      consent_timestamp: new Date(),
      verified_email: rawIdentity.email as string,
      verified_phone: mobileno ? this.formatPhone(mobileno) : undefined,
      verified_address: regadd ? this.formatAddress(regadd) : undefined,
      regulatory_reference: 'PDPA-SG-2012'
    };
  }

  private formatPhone(mobileno: Record<string, string>): string {
    return `${mobileno.prefix || ''}${mobileno.areacode || ''}${mobileno.nbr || ''}`;
  }

  private formatAddress(regadd: Record<string, string>): string {
    const parts = [
      regadd.block ? `Blk ${regadd.block}` : '',
      regadd.street,
      regadd.floor && regadd.unit ? `#${regadd.floor}-${regadd.unit}` : '',
      regadd.building,
      regadd.postal ? `Singapore ${regadd.postal}` : ''
    ].filter(Boolean);
    return parts.join(' ');
  }
}
