/**
 * Identity Provider Registry
 * Runtime registry for identity provider adapters
 * Allows dynamic registration without code changes
 */

import { CountryCode, ProviderMetadata } from '@/types/globalIdentity';
import { IdentityProviderAdapter } from './IdentityProviderAdapter';

class IdentityProviderRegistryImpl {
  private providers = new Map<CountryCode, IdentityProviderAdapter>();
  private initialized = false;

  /**
   * Register a provider adapter for a country
   * Will replace existing provider if one exists
   */
  registerProvider(adapter: IdentityProviderAdapter): void {
    const meta = adapter.getProviderMetadata();
    this.providers.set(meta.country_code, adapter);
    console.log(`[IdentityRegistry] Registered: ${meta.provider_name} (${meta.country_code})`);
  }

  /**
   * Get provider for a specific country
   * Returns undefined if no provider registered
   */
  getProvider(countryCode: CountryCode): IdentityProviderAdapter | undefined {
    return this.providers.get(countryCode);
  }

  /**
   * Check if a provider is registered for a country
   */
  hasProvider(countryCode: CountryCode): boolean {
    return this.providers.has(countryCode);
  }

  /**
   * List all supported country codes
   */
  listSupportedCountries(): CountryCode[] {
    return Array.from(this.providers.keys());
  }

  /**
   * Get metadata for all registered providers
   */
  listProviders(): ProviderMetadata[] {
    return Array.from(this.providers.values()).map(p => p.getProviderMetadata());
  }

  /**
   * Get provider count
   */
  getProviderCount(): number {
    return this.providers.size;
  }

  /**
   * Clear all providers (for testing)
   */
  clearProviders(): void {
    this.providers.clear();
    console.log('[IdentityRegistry] All providers cleared');
  }

  /**
   * Mark registry as initialized
   */
  markInitialized(): void {
    this.initialized = true;
    console.log(`[IdentityRegistry] Initialized with ${this.providers.size} providers`);
  }

  /**
   * Check if registry is initialized
   */
  isInitialized(): boolean {
    return this.initialized;
  }
}

// Singleton instance
export const IdentityProviderRegistry = new IdentityProviderRegistryImpl();
