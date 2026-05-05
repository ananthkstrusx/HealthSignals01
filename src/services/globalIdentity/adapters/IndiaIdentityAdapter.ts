/**
 * India Identity Adapter
 * Implements Aadhaar and DigiLocker integration
 * 
 * Constraints:
 * - Aadhaar number MUST NEVER be stored
 * - UID masking enforced
 * - Explicit UIDAI consent required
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

export class IndiaIdentityAdapter extends BaseIdentityAdapter {
  private readonly SALT = 'in_aadhaar_salt_v1'; // Would be environment variable

  getProviderMetadata(): ProviderMetadata {
    return {
      provider_name: 'Aadhaar / DigiLocker',
      country_code: 'IN',
      supported_auth_methods: ['OTP', 'OFFLINE_XML'],
      min_assurance_level: 'IAL2',
      regulatory_authority: 'UIDAI',
      requires_redirect: false, // OTP-based inline flow
      inline_otp_supported: true
    };
  }

  async initiateAuthentication(request: AuthRequest): Promise<AuthInitiationResult> {
    // Validate request
    const validation = this.validateRequest(request);
    if (!validation.valid) {
      throw new Error(`Invalid request: ${validation.errors.join(', ')}`);
    }

    // In production: Call UIDAI e-KYC API to initiate OTP
    // This would trigger OTP to registered mobile number

    const sessionId = `aadhaar_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    
    console.log(`[IndiaAdapter] Initiating Aadhaar OTP flow for session ${sessionId}`);

    return {
      provider_session_id: sessionId,
      expires_at: new Date(Date.now() + 10 * 60 * 1000), // 10 minutes
      inline_flow: true,
      otp_required: true,
      phone_hint: '+91 XXXXX XX***' // Masked phone from Aadhaar
    };
  }

  async handleCallback(response: ProviderCallback): Promise<AuthVerificationResult> {
    console.log(`[IndiaAdapter] Handling callback for session ${response.provider_session_id}`);

    // Validate session hasn't expired
    if (!response.provider_session_id.startsWith('aadhaar_')) {
      return {
        is_verified: false,
        verification_method: 'OTP',
        assurance_level_achieved: 'IAL1',
        errors: ['Invalid session']
      };
    }

    // For OTP flow
    if (response.otp) {
      // In production: Verify OTP with UIDAI
      // Simulate successful OTP verification
      const isValidOtp = response.otp.length === 6 && /^\d+$/.test(response.otp);

      if (!isValidOtp) {
        return {
          is_verified: false,
          verification_method: 'OTP',
          assurance_level_achieved: 'IAL1',
          errors: ['Invalid OTP format']
        };
      }

      // Simulated identity response from UIDAI
      const rawIdentity = {
        name: 'Test User',
        dob: '1990-01-15',
        gender: 'M',
        address: 'Test Address, City, State, India',
        phone: '+91XXXXXXXXXX',
        // CRITICAL: We receive but DO NOT store the actual Aadhaar number
        uidToken: `uid_token_${Date.now()}`, // Virtual ID token
        aadhaarLast4: '1234' // Only last 4 for display
      };

      return {
        is_verified: true,
        provider_reference_id: rawIdentity.uidToken,
        raw_identity_payload: rawIdentity,
        verification_method: 'OTP',
        assurance_level_achieved: 'IAL2'
      };
    }

    // For Offline XML flow
    if (response.signed_payload) {
      // In production: Parse and verify signed XML from Aadhaar app
      // Validate digital signature
      return {
        is_verified: true,
        provider_reference_id: `offline_${Date.now()}`,
        raw_identity_payload: { source: 'offline_xml' },
        verification_method: 'OFFLINE_XML',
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
    // CRITICAL: Hash the UID token, never store actual Aadhaar number
    const uidToken = rawIdentity.uidToken as string || '';
    
    return {
      global_user_id: this.generateGlobalUserId(),
      country_code: 'IN',
      national_id_hash: this.hashNationalId(uidToken, this.SALT),
      verified_name: rawIdentity.name as string || 'Unknown',
      verified_dob: rawIdentity.dob as string,
      verification_source: 'UIDAI Aadhaar',
      verification_method: 'OTP',
      assurance_level: 'IAL2',
      consent_timestamp: new Date(),
      verified_phone: this.maskPhone(rawIdentity.phone as string),
      verified_address: rawIdentity.address as string,
      regulatory_reference: 'UIDAI-EKYC-2023'
    };
  }

  /**
   * Mask phone number per UIDAI guidelines
   */
  private maskPhone(phone: string | undefined): string | undefined {
    if (!phone) return undefined;
    // Show only last 4 digits
    return phone.replace(/\d(?=\d{4})/g, 'X');
  }
}
