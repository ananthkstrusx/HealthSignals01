/**
 * Consent Service
 * Manages consent capture, validation, and retrieval
 * Required for regulatory compliance across all identity providers
 */

import { CountryCode, ConsentArtifact } from '@/types/globalIdentity';

// In-memory store for development (use Supabase in production)
const consentStore = new Map<string, ConsentArtifact>();

/**
 * Consent scope definitions
 */
export const CONSENT_SCOPES = {
  IDENTITY_VERIFICATION: 'identity_verification',
  DEMOGRAPHIC_DATA: 'demographic_data',
  CONTACT_INFO: 'contact_info',
  PHOTO: 'photo',
  BIOMETRIC_MATCH: 'biometric_match',
  HEALTH_DATA_ACCESS: 'health_data_access',
} as const;

export type ConsentScope = typeof CONSENT_SCOPES[keyof typeof CONSENT_SCOPES];

/**
 * Capture consent from user before identity verification
 */
export async function captureConsent(
  userId: string,
  countryCode: CountryCode,
  purpose: string,
  scopes: ConsentScope[] = [CONSENT_SCOPES.IDENTITY_VERIFICATION]
): Promise<ConsentArtifact> {
  const consentId = `consent_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  const now = new Date();
  
  // Consent validity varies by regulation
  const expiryHours = getConsentExpiryByCountry(countryCode);
  const expiresAt = new Date(now.getTime() + expiryHours * 60 * 60 * 1000);

  const artifact: ConsentArtifact = {
    consent_id: consentId,
    user_id: userId,
    country_code: countryCode,
    purpose,
    scope: scopes,
    captured_at: now,
    expires_at: expiresAt,
    signature: generateConsentSignature(userId, purpose, now),
    ip_address: 'client', // Would be captured server-side
    user_agent: typeof navigator !== 'undefined' ? navigator.userAgent : 'unknown'
  };

  consentStore.set(consentId, artifact);
  
  console.log(`[ConsentService] Captured consent ${consentId} for ${countryCode}`);
  
  return artifact;
}

/**
 * Validate that consent is still valid
 */
export async function validateConsent(consentId: string): Promise<boolean> {
  const consent = consentStore.get(consentId);
  
  if (!consent) {
    console.log(`[ConsentService] Consent ${consentId} not found`);
    return false;
  }

  const now = new Date();
  if (now > consent.expires_at) {
    console.log(`[ConsentService] Consent ${consentId} expired`);
    return false;
  }

  return true;
}

/**
 * Retrieve consent artifact for audit
 */
export async function retrieveConsentArtifact(consentId: string): Promise<ConsentArtifact | null> {
  return consentStore.get(consentId) || null;
}

/**
 * Revoke consent
 */
export async function revokeConsent(consentId: string): Promise<boolean> {
  const exists = consentStore.has(consentId);
  if (exists) {
    consentStore.delete(consentId);
    console.log(`[ConsentService] Consent ${consentId} revoked`);
  }
  return exists;
}

/**
 * Get all consents for a user
 */
export async function getUserConsents(userId: string): Promise<ConsentArtifact[]> {
  const consents: ConsentArtifact[] = [];
  consentStore.forEach(consent => {
    if (consent.user_id === userId) {
      consents.push(consent);
    }
  });
  return consents;
}

/**
 * Get consent expiry hours by country (regulatory compliance)
 */
function getConsentExpiryByCountry(countryCode: CountryCode): number {
  switch (countryCode) {
    case 'IN': return 24; // UIDAI: 24 hours
    case 'US': return 168; // 7 days
    case 'MY': return 48; // PDPA: 48 hours
    case 'SG': return 72; // PDPA: 72 hours
    default: return 24;
  }
}

/**
 * Generate consent signature (simplified - use proper signing in production)
 */
function generateConsentSignature(userId: string, purpose: string, timestamp: Date): string {
  const data = `${userId}:${purpose}:${timestamp.toISOString()}`;
  // In production, use crypto.subtle.sign with HMAC or RSA
  let hash = 0;
  for (let i = 0; i < data.length; i++) {
    hash = ((hash << 5) - hash) + data.charCodeAt(i);
    hash = hash & hash;
  }
  return `sig_${Math.abs(hash).toString(16)}`;
}

// Export as object for convenience
export const ConsentService = {
  captureConsent,
  validateConsent,
  retrieveConsentArtifact,
  revokeConsent,
  getUserConsents,
  SCOPES: CONSENT_SCOPES
};
