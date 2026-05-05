/**
 * Licensing Module Barrel Export
 * Provides unified access to all licensing functionality
 */

// Types
export * from './licenseTypes';

// Offline License Validator
export {
  validateOfflineLicense,
  decodeLicenseKey,
  verifySignature,
  checkHardwareBinding,
  checkExpiration,
  detectClockDrift,
  storeLicenseLocally,
  getStoredLicense,
  clearStoredLicense,
  recordLocalAudit,
  getLocalAuditLog,
  clearSyncedAuditEntries,
} from './offlineLicenseValidator';

// Runtime Key Validator
export {
  validateRuntimeKey,
  generateRuntimeKeyFormat,
  hashRuntimeKey,
  getKeyPrefix,
  storeRuntimeKey,
  getStoredRuntimeKey,
  clearStoredRuntimeKey,
  checkQuotaAndRateLimit,
  recordUsage,
  revokeRuntimeKey,
  rotateRuntimeKey,
} from './runtimeKeyValidator';

// Unified License Service
export {
  getDeploymentModeFromConfig,
  setDeploymentMode,
  isOfflineMode,
  validateLicense,
  isModuleLicensed,
  getCapacityLimits,
  getEffectiveConfig,
  enforceLicense,
  recordLicenseUsage,
  syncOfflineAuditLogs,
  getLicenseStatusSummary,
  clearLicenseCache,
} from './licenseService';
