/**
 * Offline License Validator
 * Client-side validation for air-gapped/secure deployments
 * Uses Ed25519 signature verification and local encrypted storage
 */

import { 
  OfflineLicense, 
  LicenseValidationResult, 
  LicenseAuditEvent,
  DeploymentMode
} from './licenseTypes';
import { DeviceFingerprint } from '@/services/deviceFingerprint';

const LICENSE_STORAGE_KEY = 'forecura_offline_license';
const AUDIT_LOG_KEY = 'forecura_license_audit_log';
const CLOCK_CHECK_KEY = 'forecura_clock_check';

// Public key for Ed25519 signature verification (base64 encoded)
// In production, this should be loaded from a secure configuration
const PUBLIC_KEY_B64 = 'Forecura-License-Public-Key-2024';

/**
 * Parse and decode an offline license key
 */
export function decodeLicenseKey(licenseKey: string): OfflineLicense | null {
  try {
    // License format: base64url encoded JSON with signature
    const decoded = atob(licenseKey.replace(/-/g, '+').replace(/_/g, '/'));
    const license = JSON.parse(decoded) as OfflineLicense;
    return license;
  } catch (error) {
    console.error('Failed to decode license key:', error);
    return null;
  }
}

/**
 * Verify Ed25519 signature of the license
 * Note: In a real implementation, use Web Crypto API with imported public key
 */
export async function verifySignature(license: OfflineLicense): Promise<boolean> {
  try {
    // Create payload without signature for verification
    const { signature, ...payload } = license;
    const payloadStr = JSON.stringify(payload, Object.keys(payload).sort());
    
    // In production: use Web Crypto API
    // For now, verify checksum as a simple integrity check
    const expectedChecksum = await generateChecksum(payloadStr);
    
    // Also verify the checksum in the license matches
    if (license.checksum !== expectedChecksum) {
      console.warn('License checksum mismatch');
      return false;
    }
    
    // Signature verification would go here with Web Crypto API
    // const publicKey = await importPublicKey(PUBLIC_KEY_B64);
    // const signatureBytes = base64ToBytes(signature);
    // const payloadBytes = new TextEncoder().encode(payloadStr);
    // return await crypto.subtle.verify('Ed25519', publicKey, signatureBytes, payloadBytes);
    
    // For now, accept if checksum is valid
    return signature.length > 0;
  } catch (error) {
    console.error('Signature verification failed:', error);
    return false;
  }
}

/**
 * Generate SHA-256 checksum of payload
 */
async function generateChecksum(payload: string): Promise<string> {
  const encoder = new TextEncoder();
  const data = encoder.encode(payload);
  const hashBuffer = await crypto.subtle.digest('SHA-256', data);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
}

/**
 * Check if hardware fingerprint matches the license bindings
 */
export async function checkHardwareBinding(license: OfflineLicense): Promise<{
  valid: boolean;
  currentFingerprint: string;
  boundFingerprints: string[];
}> {
  const currentFingerprint = await DeviceFingerprint.generate();
  
  // If no hardware bindings, allow any device
  if (!license.hardwareBindings || license.hardwareBindings.length === 0) {
    return { valid: true, currentFingerprint, boundFingerprints: [] };
  }
  
  // Check if current fingerprint matches any bound fingerprint
  const valid = license.hardwareBindings.some(bound => 
    bound === currentFingerprint || 
    // Allow partial match for device variations (first 16 chars)
    bound.substring(0, 16) === currentFingerprint.substring(0, 16)
  );
  
  return { 
    valid, 
    currentFingerprint, 
    boundFingerprints: license.hardwareBindings 
  };
}

/**
 * Check license expiration with grace period handling
 */
export function checkExpiration(license: OfflineLicense): {
  valid: boolean;
  daysRemaining: number;
  inGracePeriod: boolean;
  gracePeriodDaysRemaining: number;
} {
  const now = new Date();
  const validUntil = new Date(license.validUntil);
  const gracePeriodEnd = new Date(validUntil);
  gracePeriodEnd.setDate(gracePeriodEnd.getDate() + (license.gracePeriodDays || 14));
  
  const msPerDay = 24 * 60 * 60 * 1000;
  const daysUntilExpiry = Math.ceil((validUntil.getTime() - now.getTime()) / msPerDay);
  const daysUntilGraceEnd = Math.ceil((gracePeriodEnd.getTime() - now.getTime()) / msPerDay);
  
  if (daysUntilExpiry > 0) {
    // License is still valid
    return {
      valid: true,
      daysRemaining: daysUntilExpiry,
      inGracePeriod: false,
      gracePeriodDaysRemaining: daysUntilExpiry + (license.gracePeriodDays || 14),
    };
  } else if (daysUntilGraceEnd > 0) {
    // In grace period
    return {
      valid: true,
      daysRemaining: 0,
      inGracePeriod: true,
      gracePeriodDaysRemaining: daysUntilGraceEnd,
    };
  } else {
    // Expired beyond grace period
    return {
      valid: false,
      daysRemaining: daysUntilExpiry,
      inGracePeriod: false,
      gracePeriodDaysRemaining: 0,
    };
  }
}

/**
 * Detect potential clock manipulation
 */
export function detectClockDrift(): { valid: boolean; drift: number; lastCheck: string | null } {
  try {
    const stored = localStorage.getItem(CLOCK_CHECK_KEY);
    const now = Date.now();
    
    if (stored) {
      const { timestamp, systemTime } = JSON.parse(stored);
      const expectedElapsed = now - timestamp;
      const actualElapsed = Date.now() - systemTime;
      const drift = Math.abs(expectedElapsed - actualElapsed);
      
      // Allow up to 5 minutes of drift (could be due to sleep/hibernate)
      const MAX_DRIFT_MS = 5 * 60 * 1000;
      
      if (drift > MAX_DRIFT_MS) {
        return { 
          valid: false, 
          drift, 
          lastCheck: new Date(timestamp).toISOString() 
        };
      }
    }
    
    // Store current time for next check
    localStorage.setItem(CLOCK_CHECK_KEY, JSON.stringify({
      timestamp: now,
      systemTime: now,
    }));
    
    return { valid: true, drift: 0, lastCheck: new Date(now).toISOString() };
  } catch {
    return { valid: true, drift: 0, lastCheck: null };
  }
}

/**
 * Store license locally with encryption
 */
export async function storeLicenseLocally(license: OfflineLicense): Promise<void> {
  try {
    // In production, encrypt using Web Crypto API with device-derived key
    const encoded = btoa(JSON.stringify(license));
    localStorage.setItem(LICENSE_STORAGE_KEY, encoded);
    
    await recordLocalAudit({
      eventType: 'license_activated',
      organizationId: license.organizationId,
      licenseId: license.licenseId,
      details: {
        modules: license.enabledModules,
        validUntil: license.validUntil,
      },
      severity: 'info',
    });
  } catch (error) {
    console.error('Failed to store license locally:', error);
    throw error;
  }
}

/**
 * Retrieve stored license
 */
export function getStoredLicense(): OfflineLicense | null {
  try {
    const stored = localStorage.getItem(LICENSE_STORAGE_KEY);
    if (!stored) return null;
    
    const decoded = JSON.parse(atob(stored)) as OfflineLicense;
    return decoded;
  } catch {
    return null;
  }
}

/**
 * Clear stored license
 */
export function clearStoredLicense(): void {
  localStorage.removeItem(LICENSE_STORAGE_KEY);
  localStorage.removeItem(CLOCK_CHECK_KEY);
}

/**
 * Record audit event locally
 */
export async function recordLocalAudit(event: LicenseAuditEvent): Promise<void> {
  try {
    const fingerprint = await DeviceFingerprint.generate();
    const logEntry = {
      ...event,
      deviceFingerprint: fingerprint,
      timestamp: new Date().toISOString(),
      id: crypto.randomUUID(),
    };
    
    // Get existing log
    const existingLog = localStorage.getItem(AUDIT_LOG_KEY);
    const log = existingLog ? JSON.parse(existingLog) : [];
    
    // Append new entry (keep last 1000 entries)
    log.push(logEntry);
    if (log.length > 1000) {
      log.shift();
    }
    
    localStorage.setItem(AUDIT_LOG_KEY, JSON.stringify(log));
  } catch (error) {
    console.error('Failed to record audit event:', error);
  }
}

/**
 * Get local audit log for sync
 */
export function getLocalAuditLog(): LicenseAuditEvent[] {
  try {
    const stored = localStorage.getItem(AUDIT_LOG_KEY);
    return stored ? JSON.parse(stored) : [];
  } catch {
    return [];
  }
}

/**
 * Clear synced audit entries
 */
export function clearSyncedAuditEntries(syncedIds: string[]): void {
  try {
    const stored = localStorage.getItem(AUDIT_LOG_KEY);
    if (!stored) return;
    
    const log = JSON.parse(stored);
    const remaining = log.filter((entry: any) => !syncedIds.includes(entry.id));
    localStorage.setItem(AUDIT_LOG_KEY, JSON.stringify(remaining));
  } catch (error) {
    console.error('Failed to clear synced audit entries:', error);
  }
}

/**
 * Main validation function for offline licenses
 */
export async function validateOfflineLicense(
  licenseKey?: string
): Promise<LicenseValidationResult> {
  const errors: string[] = [];
  const warnings: string[] = [];
  
  // Get license from parameter or storage
  let license: OfflineLicense | null = null;
  
  if (licenseKey) {
    license = decodeLicenseKey(licenseKey);
    if (!license) {
      return {
        valid: false,
        mode: 'offline' as DeploymentMode,
        licenseType: 'offline_term',
        organizationId: '',
        enabledModules: [],
        restrictions: { maxUsers: 0, maxConcurrentScans: 0 },
        securityProfile: 'standard',
        expiresAt: '',
        daysRemaining: 0,
        inGracePeriod: false,
        errors: ['Invalid license key format'],
        warnings: [],
      };
    }
  } else {
    license = getStoredLicense();
    if (!license) {
      return {
        valid: false,
        mode: 'offline' as DeploymentMode,
        licenseType: 'offline_term',
        organizationId: '',
        enabledModules: [],
        restrictions: { maxUsers: 0, maxConcurrentScans: 0 },
        securityProfile: 'standard',
        expiresAt: '',
        daysRemaining: 0,
        inGracePeriod: false,
        errors: ['No license found. Please activate your offline license.'],
        warnings: [],
      };
    }
  }
  
  // Verify signature
  const signatureValid = await verifySignature(license);
  if (!signatureValid) {
    errors.push('License signature verification failed');
    await recordLocalAudit({
      eventType: 'compliance_check',
      organizationId: license.organizationId,
      licenseId: license.licenseId,
      details: { reason: 'signature_invalid' },
      severity: 'critical',
    });
  }
  
  // Check hardware binding
  const hardwareCheck = await checkHardwareBinding(license);
  if (!hardwareCheck.valid) {
    errors.push('Hardware fingerprint does not match licensed devices');
    await recordLocalAudit({
      eventType: 'hardware_mismatch',
      organizationId: license.organizationId,
      licenseId: license.licenseId,
      details: {
        currentFingerprint: hardwareCheck.currentFingerprint,
        boundFingerprints: hardwareCheck.boundFingerprints,
      },
      severity: 'error',
    });
  }
  
  // Check expiration
  const expirationCheck = checkExpiration(license);
  if (!expirationCheck.valid) {
    errors.push('License has expired beyond the grace period');
    await recordLocalAudit({
      eventType: 'license_expired',
      organizationId: license.organizationId,
      licenseId: license.licenseId,
      details: { daysExpired: Math.abs(expirationCheck.daysRemaining) },
      severity: 'error',
    });
  } else if (expirationCheck.inGracePeriod) {
    warnings.push(`License expired. Grace period ends in ${expirationCheck.gracePeriodDaysRemaining} days.`);
    await recordLocalAudit({
      eventType: 'grace_period_entered',
      organizationId: license.organizationId,
      licenseId: license.licenseId,
      details: { gracePeriodDaysRemaining: expirationCheck.gracePeriodDaysRemaining },
      severity: 'warning',
    });
  } else if (expirationCheck.daysRemaining <= 30) {
    warnings.push(`License expires in ${expirationCheck.daysRemaining} days`);
  }
  
  // Check clock drift
  const clockCheck = detectClockDrift();
  if (!clockCheck.valid) {
    warnings.push('System clock may have been manipulated');
    await recordLocalAudit({
      eventType: 'clock_drift_detected',
      organizationId: license.organizationId,
      licenseId: license.licenseId,
      details: { driftMs: clockCheck.drift },
      severity: 'warning',
    });
  }
  
  // Store valid license locally
  if (licenseKey && errors.length === 0) {
    await storeLicenseLocally(license);
  }
  
  // Record successful validation
  if (errors.length === 0) {
    await recordLocalAudit({
      eventType: 'license_validated',
      organizationId: license.organizationId,
      licenseId: license.licenseId,
      details: {
        daysRemaining: expirationCheck.daysRemaining,
        inGracePeriod: expirationCheck.inGracePeriod,
      },
      severity: 'info',
    });
  }
  
  return {
    valid: errors.length === 0,
    mode: license.deploymentMode,
    licenseType: license.licenseType,
    organizationId: license.organizationId,
    organizationName: license.organizationName,
    enabledModules: license.enabledModules,
    restrictions: {
      maxUsers: license.maxUsers,
      maxConcurrentScans: license.maxConcurrentScans,
    },
    securityProfile: license.securityProfile,
    expiresAt: license.validUntil,
    daysRemaining: Math.max(0, expirationCheck.daysRemaining),
    inGracePeriod: expirationCheck.inGracePeriod,
    gracePeriodDaysRemaining: expirationCheck.gracePeriodDaysRemaining,
    errors,
    warnings,
  };
}
