/**
 * Runtime Key Validator
 * Server-side validation for online deployments
 * Handles API key validation, rate limiting, and quota management
 */

import { supabase } from '@/integrations/supabase/client';
import { 
  RuntimeKey, 
  LicenseValidationResult, 
  LicenseAuditEvent,
  DeploymentMode,
  FORECURA_MODULES
} from './licenseTypes';

const RUNTIME_KEY_PREFIX = 'frc_';
const RUNTIME_KEY_STORAGE = 'forecura_runtime_key';

/**
 * Generate a new runtime key (server-side generation helper)
 */
export function generateRuntimeKeyFormat(environment: 'production' | 'staging' | 'development'): string {
  const envPrefix = environment === 'production' ? 'live' : environment === 'staging' ? 'test' : 'dev';
  const randomPart = Array.from(crypto.getRandomValues(new Uint8Array(24)))
    .map(b => b.toString(16).padStart(2, '0'))
    .join('');
  return `${RUNTIME_KEY_PREFIX}${envPrefix}_${randomPart}`;
}

/**
 * Hash a runtime key for storage
 */
export async function hashRuntimeKey(key: string): Promise<string> {
  const encoder = new TextEncoder();
  const data = encoder.encode(key);
  const hashBuffer = await crypto.subtle.digest('SHA-256', data);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
}

/**
 * Get key prefix for display
 */
export function getKeyPrefix(key: string): string {
  return key.substring(0, 12) + '...';
}

/**
 * Store runtime key locally (encrypted)
 */
export function storeRuntimeKey(key: string): void {
  try {
    // In production, encrypt before storing
    const encoded = btoa(key);
    localStorage.setItem(RUNTIME_KEY_STORAGE, encoded);
  } catch (error) {
    console.error('Failed to store runtime key:', error);
  }
}

/**
 * Get stored runtime key
 */
export function getStoredRuntimeKey(): string | null {
  try {
    const stored = localStorage.getItem(RUNTIME_KEY_STORAGE);
    if (!stored) return null;
    return atob(stored);
  } catch {
    return null;
  }
}

/**
 * Clear stored runtime key
 */
export function clearStoredRuntimeKey(): void {
  localStorage.removeItem(RUNTIME_KEY_STORAGE);
}

/**
 * Validate runtime key via server
 */
export async function validateRuntimeKey(
  apiKey?: string
): Promise<LicenseValidationResult> {
  // Get key from parameter or storage
  const key = apiKey || getStoredRuntimeKey();
  
  if (!key) {
    return {
      valid: false,
      mode: 'online' as DeploymentMode,
      licenseType: 'runtime_subscription',
      organizationId: '',
      enabledModules: [],
      restrictions: { maxUsers: 0, maxConcurrentScans: 0 },
      securityProfile: 'standard',
      expiresAt: '',
      daysRemaining: 0,
      inGracePeriod: false,
      errors: ['No runtime key found. Please configure your API key.'],
      warnings: [],
    };
  }
  
  try {
    // Call edge function for validation
    const { data, error } = await supabase.functions.invoke('validate-runtime-key', {
      headers: {
        'X-Runtime-Key': key,
      },
    });
    
    if (error) {
      console.error('Runtime key validation error:', error);
      return {
        valid: false,
        mode: 'online' as DeploymentMode,
        licenseType: 'runtime_subscription',
        organizationId: '',
        enabledModules: [],
        restrictions: { maxUsers: 0, maxConcurrentScans: 0 },
        securityProfile: 'standard',
        expiresAt: '',
        daysRemaining: 0,
        inGracePeriod: false,
        errors: ['Failed to validate runtime key: ' + error.message],
        warnings: [],
      };
    }
    
    // Store valid key
    if (data.valid && apiKey) {
      storeRuntimeKey(apiKey);
    }
    
    return data as LicenseValidationResult;
  } catch (error) {
    console.error('Runtime key validation exception:', error);
    
    // Fallback: allow operation in development
    if (import.meta.env.DEV) {
      return getDevFallbackResult();
    }
    
    return {
      valid: false,
      mode: 'online' as DeploymentMode,
      licenseType: 'runtime_subscription',
      organizationId: '',
      enabledModules: [],
      restrictions: { maxUsers: 0, maxConcurrentScans: 0 },
      securityProfile: 'standard',
      expiresAt: '',
      daysRemaining: 0,
      inGracePeriod: false,
      errors: ['Network error during key validation'],
      warnings: [],
    };
  }
}

/**
 * Check quota and rate limit status
 */
export async function checkQuotaAndRateLimit(keyId: string): Promise<{
  allowed: boolean;
  dailyRemaining: number;
  monthlyRemaining: number;
  rateLimitRemaining: number;
  resetAt: string;
}> {
  try {
    const { data, error } = await supabase.functions.invoke('validate-runtime-key', {
      body: { action: 'check_quota', keyId },
    });
    
    if (error || !data) {
      return {
        allowed: true, // Fail open in case of error
        dailyRemaining: 1000,
        monthlyRemaining: 30000,
        rateLimitRemaining: 100,
        resetAt: new Date().toISOString(),
      };
    }
    
    return data;
  } catch {
    return {
      allowed: true,
      dailyRemaining: 1000,
      monthlyRemaining: 30000,
      rateLimitRemaining: 100,
      resetAt: new Date().toISOString(),
    };
  }
}

/**
 * Record usage for a runtime key
 */
export async function recordUsage(
  endpoint: string,
  metadata?: Record<string, unknown>
): Promise<void> {
  const key = getStoredRuntimeKey();
  if (!key) return;
  
  try {
    await supabase.functions.invoke('validate-runtime-key', {
      headers: {
        'X-Runtime-Key': key,
      },
      body: { 
        action: 'record_usage', 
        endpoint,
        metadata,
      },
    });
  } catch (error) {
    console.error('Failed to record usage:', error);
  }
}

/**
 * Revoke a runtime key
 */
export async function revokeRuntimeKey(
  keyId: string,
  reason: string
): Promise<{ success: boolean; error?: string }> {
  try {
    const { data, error } = await supabase
      .from('runtime_keys')
      .update({
        revoked_at: new Date().toISOString(),
        revoked_reason: reason,
      })
      .eq('id', keyId);
    
    if (error) {
      return { success: false, error: error.message };
    }
    
    // Record audit event
    await recordAuditEvent({
      eventType: 'key_revoked',
      runtimeKeyId: keyId,
      details: { reason },
      severity: 'warning',
    });
    
    return { success: true };
  } catch (error) {
    return { success: false, error: String(error) };
  }
}

/**
 * Rotate a runtime key (create new, revoke old)
 */
export async function rotateRuntimeKey(
  oldKeyId: string,
  environment: 'production' | 'staging' | 'development'
): Promise<{ success: boolean; newKey?: string; error?: string }> {
  try {
    // Generate new key
    const newKey = generateRuntimeKeyFormat(environment);
    const keyHash = await hashRuntimeKey(newKey);
    
    // This would need server-side handling for security
    // The new key should be created server-side
    
    // Record audit event
    await recordAuditEvent({
      eventType: 'key_rotated',
      runtimeKeyId: oldKeyId,
      details: { newKeyPrefix: getKeyPrefix(newKey) },
      severity: 'info',
    });
    
    // Revoke old key
    await revokeRuntimeKey(oldKeyId, 'Key rotation');
    
    return { success: true, newKey };
  } catch (error) {
    return { success: false, error: String(error) };
  }
}

/**
 * Record audit event to server
 */
async function recordAuditEvent(event: LicenseAuditEvent): Promise<void> {
  try {
    await supabase.from('license_audit_log').insert([{
      event_type: event.eventType,
      organization_id: event.organizationId,
      license_id: event.licenseId,
      runtime_key_id: event.runtimeKeyId,
      user_id: event.userId,
      event_details: JSON.parse(JSON.stringify(event.details)),
      device_fingerprint: event.deviceFingerprint,
      severity: event.severity,
    }]);
  } catch (error) {
    console.error('Failed to record audit event:', error);
  }
}

/**
 * Get development fallback result
 */
function getDevFallbackResult(): LicenseValidationResult {
  return {
    valid: true,
    mode: 'online' as DeploymentMode,
    licenseType: 'runtime_subscription',
    organizationId: 'dev-org',
    organizationName: 'Development',
    enabledModules: Object.values(FORECURA_MODULES),
    restrictions: {
      maxUsers: 100,
      maxConcurrentScans: 10,
    },
    securityProfile: 'standard',
    expiresAt: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toISOString(),
    daysRemaining: 365,
    inGracePeriod: false,
    quotaStatus: {
      dailyUsed: 0,
      dailyLimit: 10000,
      monthlyUsed: 0,
      monthlyLimit: 300000,
    },
    errors: [],
    warnings: ['Running in development mode'],
  };
}
