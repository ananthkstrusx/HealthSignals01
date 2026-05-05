/**
 * Unified License Service
 * Routes to appropriate validator based on deployment mode
 * Provides single interface for license operations
 */

import { 
  LicenseValidationResult, 
  DeploymentMode, 
  DeploymentConfig,
  ForecuraModule,
  FORECURA_MODULES,
  DEFAULT_DEV_LICENSE,
  LicenseAuditEvent,
  SecurityProfile
} from './licenseTypes';
import { 
  validateOfflineLicense, 
  getStoredLicense,
  recordLocalAudit,
  getLocalAuditLog,
  clearSyncedAuditEntries
} from './offlineLicenseValidator';
import { 
  validateRuntimeKey, 
  getStoredRuntimeKey,
  recordUsage 
} from './runtimeKeyValidator';
import { supabase } from '@/integrations/supabase/client';

// Cache validation result to avoid repeated checks
let cachedValidation: LicenseValidationResult | null = null;
let cacheTimestamp: number = 0;
const CACHE_TTL_MS = 5 * 60 * 1000; // 5 minutes

/**
 * Get deployment mode from environment or storage
 */
export function getDeploymentModeFromConfig(): DeploymentMode {
  // Check environment variable first
  const envMode = import.meta.env.VITE_DEPLOYMENT_MODE as DeploymentMode | undefined;
  if (envMode && ['offline', 'online', 'hybrid'].includes(envMode)) {
    return envMode;
  }
  
  // Check localStorage config
  try {
    const stored = localStorage.getItem('forecura_deployment_mode');
    if (stored && ['offline', 'online', 'hybrid'].includes(stored)) {
      return stored as DeploymentMode;
    }
  } catch {}
  
  // Default based on network availability
  if (!navigator.onLine) {
    return 'offline';
  }
  
  // Check if offline license exists
  const offlineLicense = getStoredLicense();
  if (offlineLicense) {
    return offlineLicense.deploymentMode;
  }
  
  // Default to online
  return 'online';
}

/**
 * Set deployment mode
 */
export function setDeploymentMode(mode: DeploymentMode): void {
  localStorage.setItem('forecura_deployment_mode', mode);
  // Clear cache to force revalidation
  cachedValidation = null;
  cacheTimestamp = 0;
}

/**
 * Check if currently in offline mode
 */
export function isOfflineMode(): boolean {
  const mode = getDeploymentModeFromConfig();
  return mode === 'offline' || (!navigator.onLine && mode !== 'online');
}

/**
 * Validate license based on deployment mode
 */
export async function validateLicense(forceRefresh = false): Promise<LicenseValidationResult> {
  // Return cached result if valid
  if (!forceRefresh && cachedValidation && Date.now() - cacheTimestamp < CACHE_TTL_MS) {
    return cachedValidation;
  }
  
  const mode = getDeploymentModeFromConfig();
  let result: LicenseValidationResult;
  
  try {
    if (mode === 'offline' || !navigator.onLine) {
      // Offline validation
      result = await validateOfflineLicense();
    } else {
      // Online validation
      result = await validateRuntimeKey();
      
      // If online validation fails, try offline fallback in hybrid mode
      if (!result.valid && mode === 'hybrid') {
        const offlineResult = await validateOfflineLicense();
        if (offlineResult.valid) {
          result = offlineResult;
          result.warnings.push('Using offline license (online validation failed)');
        }
      }
    }
  } catch (error) {
    console.error('License validation error:', error);
    
    // Development fallback
    if (import.meta.env.DEV) {
      result = {
        ...DEFAULT_DEV_LICENSE,
        organizationId: 'dev',
        expiresAt: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toISOString(),
      } as LicenseValidationResult;
    } else {
      result = {
        valid: false,
        mode,
        licenseType: 'runtime_subscription',
        organizationId: '',
        enabledModules: [],
        restrictions: { maxUsers: 0, maxConcurrentScans: 0 },
        securityProfile: 'standard',
        expiresAt: '',
        daysRemaining: 0,
        inGracePeriod: false,
        errors: ['License validation failed: ' + String(error)],
        warnings: [],
      };
    }
  }
  
  // Cache result
  cachedValidation = result;
  cacheTimestamp = Date.now();
  
  return result;
}

/**
 * Check if a specific module is licensed
 */
export async function isModuleLicensed(moduleId: ForecuraModule): Promise<boolean> {
  const validation = await validateLicense();
  if (!validation.valid) return false;
  
  // Check if module is in enabled list
  return validation.enabledModules.includes(moduleId);
}

/**
 * Get capacity limits from license
 */
export async function getCapacityLimits(): Promise<{
  maxUsers: number;
  maxConcurrentScans: number;
}> {
  const validation = await validateLicense();
  return validation.restrictions;
}

/**
 * Get effective deployment configuration
 */
export async function getEffectiveConfig(): Promise<DeploymentConfig> {
  const validation = await validateLicense();
  const mode = getDeploymentModeFromConfig();
  
  return {
    mode,
    securityProfile: validation.securityProfile,
    offlineCapabilities: {
      localFusionEngine: mode === 'offline' || mode === 'hybrid',
      localLLM: mode === 'offline' || mode === 'hybrid',
      localStorage: true,
      syncWhenOnline: mode === 'hybrid',
    },
    licenseInfo: {
      type: validation.licenseType,
      validUntil: validation.expiresAt,
      enabledModules: validation.enabledModules,
    },
    organizationId: validation.organizationId,
    organizationName: validation.organizationName,
  };
}

/**
 * Enforce license before allowing operation
 */
export async function enforceLicense(
  requiredModule?: ForecuraModule
): Promise<{ allowed: boolean; reason?: string }> {
  const validation = await validateLicense();
  
  if (!validation.valid) {
    return { 
      allowed: false, 
      reason: validation.errors[0] || 'License validation failed' 
    };
  }
  
  if (requiredModule && !validation.enabledModules.includes(requiredModule)) {
    await recordLicenseUsage('module_access_denied', {
      requestedModule: requiredModule,
      enabledModules: validation.enabledModules,
    });
    return { 
      allowed: false, 
      reason: `Module "${requiredModule}" is not included in your license` 
    };
  }
  
  return { allowed: true };
}

/**
 * Record license usage for compliance
 */
export async function recordLicenseUsage(
  action: string,
  details: Record<string, unknown>
): Promise<void> {
  const mode = getDeploymentModeFromConfig();
  
  if (mode === 'offline') {
    await recordLocalAudit({
      eventType: 'compliance_check',
      details: { action, ...details },
      severity: 'info',
    });
  } else {
    await recordUsage(action, details);
  }
}

/**
 * Sync offline audit logs when back online
 */
export async function syncOfflineAuditLogs(): Promise<{
  success: boolean;
  syncedCount: number;
  error?: string;
}> {
  if (!navigator.onLine) {
    return { success: false, syncedCount: 0, error: 'No network connection' };
  }
  
  const logs = getLocalAuditLog();
  if (logs.length === 0) {
    return { success: true, syncedCount: 0 };
  }
  
  try {
    // Batch insert to server
    const { error } = await supabase.from('license_audit_log').insert(
      logs.map((log: any) => ({
        event_type: log.eventType,
        organization_id: log.organizationId,
        license_id: log.licenseId,
        runtime_key_id: log.runtimeKeyId,
        user_id: log.userId,
        event_details: log.details,
        device_fingerprint: log.deviceFingerprint,
        severity: log.severity,
        created_at: log.timestamp,
      }))
    );
    
    if (error) {
      return { success: false, syncedCount: 0, error: error.message };
    }
    
    // Clear synced entries
    clearSyncedAuditEntries(logs.map((l: any) => l.id));
    
    return { success: true, syncedCount: logs.length };
  } catch (error) {
    return { success: false, syncedCount: 0, error: String(error) };
  }
}

/**
 * Get license status summary for display
 */
export async function getLicenseStatusSummary(): Promise<{
  valid: boolean;
  mode: DeploymentMode;
  daysRemaining: number;
  inGracePeriod: boolean;
  modulesCount: number;
  securityProfile: SecurityProfile;
  quotaStatus?: {
    dailyPercent: number;
    monthlyPercent: number;
  };
}> {
  const validation = await validateLicense();
  
  return {
    valid: validation.valid,
    mode: validation.mode,
    daysRemaining: validation.daysRemaining,
    inGracePeriod: validation.inGracePeriod,
    modulesCount: validation.enabledModules.length,
    securityProfile: validation.securityProfile,
    quotaStatus: validation.quotaStatus ? {
      dailyPercent: Math.round((validation.quotaStatus.dailyUsed / validation.quotaStatus.dailyLimit) * 100),
      monthlyPercent: Math.round((validation.quotaStatus.monthlyUsed / validation.quotaStatus.monthlyLimit) * 100),
    } : undefined,
  };
}

/**
 * Clear license cache (useful for testing or after license update)
 */
export function clearLicenseCache(): void {
  cachedValidation = null;
  cacheTimestamp = 0;
}
