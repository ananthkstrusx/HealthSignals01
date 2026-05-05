/**
 * Malaysia Identity Adapter
 * Implements MyKad and MyDigital ID integration
 * 
 * Constraints:
 * - PDPA compliance required
 * - JPN registry confirmation needed
 * - Biometric assertions must be licensed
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

export class MalaysiaIdentityAdapter extends BaseIdentityAdapter {
  private readonly SALT = 'my_mykad_salt_v1';
  private readonly MYDIGITAL_CLIENT_ID = 'demo_client_id';
  private readonly REDIRECT_URI = typeof window !== 'undefined'
    ? `${window.location.origin}/auth/callback/mydigital`
    : 'http://localhost:3000/auth/callback/mydigital';

  getProviderMetadata(): ProviderMetadata {
    return {
      provider_name: 'MyKad / MyDigital ID',
      country_code: 'MY',
      supported_auth_methods: ['OTP', 'BIOMETRIC', 'SMARTCARD'],
      min_assurance_level: 'IAL2',
      regulatory_authority: 'JPN',
      requires_redirect: false, // OTP-based inline flow
      inline_otp_supported: true
    };
  }

  async initiateAuthentication(request: AuthRequest): Promise<AuthInitiationResult> {
    const validation = this.validateRequest(request);
    if (!validation.valid) {
      throw new Error(`Invalid request: ${validation.errors.join(', ')}`);
    }

    const sessionId = `mykad_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;

    console.log(`[MalaysiaAdapter] Initiating MyDigital ID flow for session ${sessionId}`);

    // MyDigital ID uses OTP-based verification
    return {
      provider_session_id: sessionId,
      expires_at: new Date(Date.now() + 10 * 60 * 1000),
      inline_flow: true,
      otp_required: true,
      phone_hint: '+60 XX-XXX XX**' // Masked Malaysian phone
    };
  }

  async handleCallback(response: ProviderCallback): Promise<AuthVerificationResult> {
    console.log(`[MalaysiaAdapter] Handling callback for session ${response.provider_session_id}`);

    if (!response.provider_session_id.startsWith('mykad_')) {
      return {
        is_verified: false,
        verification_method: 'OTP',
        assurance_level_achieved: 'IAL1',
        errors: ['Invalid session']
      };
    }

    // OTP verification
    if (response.otp) {
      const isValidOtp = response.otp.length === 6 && /^\d+$/.test(response.otp);

      if (!isValidOtp) {
        return {
          is_verified: false,
          verification_method: 'OTP',
          assurance_level_achieved: 'IAL1',
          errors: ['Invalid OTP format']
        };
      }

      // Simulated identity from JPN registry
      const rawIdentity = {
        name: 'Ahmad bin Abdullah',
        ic_number_last4: '1234', // Only last 4 digits of IC
        ic_token: `ic_token_${Date.now()}`, // Virtual ID token
        dob: '1988-03-25',
        gender: 'L', // Lelaki
        address: 'No. 123, Jalan Test, 50000 Kuala Lumpur',
        phone: '+60123456789',
        // PDPA: Minimize data collection
        state: 'Wilayah Persekutuan',
        nationality: 'Malaysian'
      };

      return {
        is_verified: true,
        provider_reference_id: rawIdentity.ic_token,
        raw_identity_payload: rawIdentity,
        verification_method: 'OTP',
        assurance_level_achieved: 'IAL2'
      };
    }

    return {
      is_verified: false,
      verification_method: 'OTP',
      assurance_level_achieved: 'IAL1',
      errors: ['Missing verification data']
    };
  }

  normalizeIdentity(rawIdentity: Record<string, unknown>): VerifiedIdentity {
    const icToken = rawIdentity.ic_token as string || '';
    
    return {
      global_user_id: this.generateGlobalUserId(),
      country_code: 'MY',
      national_id_hash: this.hashNationalId(icToken, this.SALT),
      verified_name: rawIdentity.name as string || 'Unknown',
      verified_dob: rawIdentity.dob as string,
      verification_source: 'JPN MyDigital ID',
      verification_method: 'OTP',
      assurance_level: 'IAL2',
      consent_timestamp: new Date(),
      verified_phone: this.maskPhone(rawIdentity.phone as string),
      verified_address: rawIdentity.address as string,
      regulatory_reference: 'PDPA-MY-2010'
    };
  }

  /**
   * Mask phone number per PDPA guidelines
   */
  private maskPhone(phone: string | undefined): string | undefined {
    if (!phone) return undefined;
    // Show only last 4 digits
    return phone.replace(/\d(?=\d{4})/g, 'X');
  }
}
