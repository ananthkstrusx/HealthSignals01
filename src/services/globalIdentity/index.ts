/**
 * Global Identity Service
 * Pluggable identity-integration layer for government-backed digital identity services
 * 
 * Phase 1 Supported Countries:
 * 🇮🇳 India - Aadhaar / DigiLocker
 * 🇺🇸 United States - ID.me
 * 🇲🇾 Malaysia - MyKad / MyDigital ID
 * 🇸🇬 Singapore - Singpass
 * 
 * Adding a new country:
 * 1. Create adapter in ./adapters/[Country]IdentityAdapter.ts
 * 2. Implement IdentityProviderAdapter interface
 * 3. Register in this file
 * 4. Zero changes to core flows, UI, or schemas
 */

import { IdentityProviderRegistry } from './IdentityProviderRegistry';
import { IndiaIdentityAdapter } from './adapters/IndiaIdentityAdapter';
import { USIdentityAdapter } from './adapters/USIdentityAdapter';
import { MalaysiaIdentityAdapter } from './adapters/MalaysiaIdentityAdapter';
import { SingaporeIdentityAdapter } from './adapters/SingaporeIdentityAdapter';

// Auto-register Phase 1 providers on module load
function initializeProviders() {
  console.log('[GlobalIdentity] Initializing identity providers...');
  
  // 🇮🇳 India - Aadhaar / DigiLocker
  IdentityProviderRegistry.registerProvider(new IndiaIdentityAdapter());
  
  // 🇺🇸 United States - ID.me
  IdentityProviderRegistry.registerProvider(new USIdentityAdapter());
  
  // 🇲🇾 Malaysia - MyKad / MyDigital ID
  IdentityProviderRegistry.registerProvider(new MalaysiaIdentityAdapter());
  
  // 🇸🇬 Singapore - Singpass
  IdentityProviderRegistry.registerProvider(new SingaporeIdentityAdapter());
  
  IdentityProviderRegistry.markInitialized();
  
  console.log(`[GlobalIdentity] Registered ${IdentityProviderRegistry.getProviderCount()} providers:`,
    IdentityProviderRegistry.listSupportedCountries()
  );
}

// Initialize on first import
initializeProviders();

// Core exports
export type { IdentityProviderAdapter } from './IdentityProviderAdapter';
export { BaseIdentityAdapter } from './IdentityProviderAdapter';
export { IdentityProviderRegistry } from './IdentityProviderRegistry';
export { GlobalIdentityService, globalIdentityService } from './GlobalIdentityService';
export { ConsentService, CONSENT_SCOPES } from './ConsentService';
export { AuditService } from './AuditService';

// Adapter exports (for testing/extension)
export { IndiaIdentityAdapter } from './adapters/IndiaIdentityAdapter';
export { USIdentityAdapter } from './adapters/USIdentityAdapter';
export { MalaysiaIdentityAdapter } from './adapters/MalaysiaIdentityAdapter';
export { SingaporeIdentityAdapter } from './adapters/SingaporeIdentityAdapter';

// Type re-exports for convenience
export type {
  CountryCode,
  AssuranceLevel,
  AuthMethod,
  ProviderMetadata,
  AuthRequest,
  AuthInitiationResult,
  ProviderCallback,
  AuthVerificationResult,
  VerifiedIdentity,
  ConsentArtifact,
  AuditLogEntry,
  CountryConfig
} from '@/types/globalIdentity';

import { PHASE1_COUNTRIES as _PHASE1_COUNTRIES } from '@/types/globalIdentity';
export const PHASE1_COUNTRIES = _PHASE1_COUNTRIES;
