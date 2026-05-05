/**
 * Biometric Credential Validator Service
 * 
 * Validates, repairs, and clears corrupted biometric credentials
 * across all platforms (Windows Hello, Touch ID, Face ID, Android Fingerprint)
 */

import { Capacitor } from '@capacitor/core';
import { PersistentBiometricStorage } from './persistentBiometricStorage';

export interface CredentialValidationResult {
  isValid: boolean;
  hasWebAuthnCredential: boolean;
  hasEncryptedCredentials: boolean;
  hasDeviceSalt: boolean;
  hasDeviceId: boolean;
  hasRpId: boolean;
  errors: string[];
  warnings: string[];
  platform: 'windows' | 'macos' | 'ios' | 'android' | 'linux' | 'unknown';
  canAttemptLogin: boolean;
  requiresReEnrollment: boolean;
}

export interface RepairResult {
  success: boolean;
  repairsAttempted: string[];
  repairsSucceeded: string[];
  repairsFailed: string[];
}

/**
 * Detect the current platform for platform-specific handling
 */
export function detectPlatform(): CredentialValidationResult['platform'] {
  const userAgent = navigator.userAgent.toLowerCase();
  
  if (Capacitor.isNativePlatform()) {
    const platform = Capacitor.getPlatform();
    if (platform === 'ios') return 'ios';
    if (platform === 'android') return 'android';
  }
  
  if (userAgent.includes('windows')) return 'windows';
  if (userAgent.includes('mac')) return 'macos';
  if (userAgent.includes('iphone') || userAgent.includes('ipad')) return 'ios';
  if (userAgent.includes('android')) return 'android';
  if (userAgent.includes('linux')) return 'linux';
  
  return 'unknown';
}

/**
 * Get platform-specific log prefix for debugging
 */
export function getPlatformLogPrefix(): string {
  const platform = detectPlatform();
  switch (platform) {
    case 'windows': return '[WindowsHello]';
    case 'macos': return '[TouchID]';
    case 'ios': return '[FaceID/TouchID]';
    case 'android': return '[Fingerprint]';
    default: return '[Biometric]';
  }
}

/**
 * Validate all biometric credentials required for login
 * This pre-flight check prevents triggering biometric prompts when credentials are incomplete
 */
export async function validateCredentialsIntegrity(): Promise<CredentialValidationResult> {
  const prefix = getPlatformLogPrefix();
  const platform = detectPlatform();
  const isNative = Capacitor.isNativePlatform();
  
  const result: CredentialValidationResult = {
    isValid: false,
    hasWebAuthnCredential: false,
    hasEncryptedCredentials: false,
    hasDeviceSalt: false,
    hasDeviceId: false,
    hasRpId: false,
    errors: [],
    warnings: [],
    platform,
    canAttemptLogin: false,
    requiresReEnrollment: false,
  };
  
  console.log(`${prefix} Starting credential validation...`);
  
  try {
    if (isNative) {
      // Native platform validation (iOS/Android)
      const { Preferences } = await import('@capacitor/preferences');
      
      // Check device ID
      const deviceIdResult = await Preferences.get({ key: 'biometric_device_id' });
      result.hasDeviceId = !!deviceIdResult.value;
      if (!result.hasDeviceId) {
        result.errors.push('Device ID not found in native storage');
      }
      
      // Check encrypted credentials
      const credsResult = await Preferences.get({ key: 'encrypted_credentials' });
      result.hasEncryptedCredentials = !!credsResult.value;
      if (!result.hasEncryptedCredentials) {
        result.errors.push('Encrypted credentials not found in native storage');
      }
      
      // Check device salt
      const saltResult = await Preferences.get({ key: 'biometric_device_salt' });
      result.hasDeviceSalt = !!saltResult.value;
      if (!result.hasDeviceSalt) {
        result.errors.push('Device salt not found in native storage');
      }
      
      // Check biometric enabled flag
      const enabledResult = await Preferences.get({ key: 'biometric_enabled' });
      if (enabledResult.value !== 'true') {
        result.warnings.push('Biometric not explicitly enabled in preferences');
      }
      
      // Native doesn't use WebAuthn/rpId
      result.hasWebAuthnCredential = true; // N/A for native
      result.hasRpId = true; // N/A for native
      
    } else {
      // Browser validation (Windows Hello, Touch ID, etc.)
      
      // Check WebAuthn credential ID
      const webauthnCredentialId = localStorage.getItem('webauthn_credential_id');
      result.hasWebAuthnCredential = !!webauthnCredentialId;
      if (!result.hasWebAuthnCredential) {
        result.errors.push('WebAuthn credential ID not found - Windows Hello/Touch ID cannot authenticate');
      }
      
      // Check encrypted credentials (IndexedDB or localStorage)
      const storedCreds = await PersistentBiometricStorage.getCredentials();
      if (storedCreds && storedCreds.encrypted) {
        result.hasEncryptedCredentials = true;
      } else {
        // Fallback check localStorage
        const localCreds = localStorage.getItem('encrypted_credentials');
        result.hasEncryptedCredentials = !!localCreds;
      }
      if (!result.hasEncryptedCredentials) {
        result.errors.push('Encrypted password not found - cannot complete login after biometric');
      }
      
      // Check device salt
      const deviceSalt = localStorage.getItem('biometric_device_salt');
      result.hasDeviceSalt = !!deviceSalt;
      if (!result.hasDeviceSalt) {
        result.errors.push('Device salt not found - cannot decrypt credentials');
      }
      
      // Check device ID
      const deviceId = localStorage.getItem('biometric_device_id');
      result.hasDeviceId = !!deviceId;
      if (!result.hasDeviceId) {
        result.warnings.push('Device ID not found - may need to generate new one');
      }
      
      // Check stored rpId matches current domain
      const storedRpId = localStorage.getItem('biometric_rpid');
      const currentRpId = window.location.hostname;
      result.hasRpId = true; // We always have a current rpId
      
      if (storedRpId && storedRpId !== currentRpId) {
        result.warnings.push(`rpId mismatch: stored "${storedRpId}" vs current "${currentRpId}" - may cause Windows Hello failure`);
      }
    }
    
    // Determine overall validity
    if (isNative) {
      result.isValid = result.hasDeviceId && result.hasEncryptedCredentials && result.hasDeviceSalt;
    } else {
      result.isValid = result.hasWebAuthnCredential && result.hasEncryptedCredentials && result.hasDeviceSalt;
    }
    
    result.canAttemptLogin = result.isValid;
    result.requiresReEnrollment = !result.isValid && result.errors.length > 0;
    
    console.log(`${prefix} Validation complete:`, {
      isValid: result.isValid,
      canAttemptLogin: result.canAttemptLogin,
      requiresReEnrollment: result.requiresReEnrollment,
      errors: result.errors,
      warnings: result.warnings,
    });
    
  } catch (error) {
    console.error(`${prefix} Validation error:`, error);
    result.errors.push(`Validation failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
    result.requiresReEnrollment = true;
  }
  
  return result;
}

/**
 * Attempt to repair missing or corrupted credentials
 * Only repairs what can be safely regenerated without losing data
 */
export async function repairMissingCredentials(): Promise<RepairResult> {
  const prefix = getPlatformLogPrefix();
  const isNative = Capacitor.isNativePlatform();
  
  const result: RepairResult = {
    success: false,
    repairsAttempted: [],
    repairsSucceeded: [],
    repairsFailed: [],
  };
  
  console.log(`${prefix} Attempting credential repairs...`);
  
  try {
    if (isNative) {
      const { Preferences } = await import('@capacitor/preferences');
      const { Device } = await import('@capacitor/device');
      
      // Repair device ID if missing
      const deviceIdResult = await Preferences.get({ key: 'biometric_device_id' });
      if (!deviceIdResult.value) {
        result.repairsAttempted.push('Generate device ID');
        try {
          const deviceInfo = await Device.getId();
          await Preferences.set({ key: 'biometric_device_id', value: deviceInfo.identifier });
          result.repairsSucceeded.push('Generate device ID');
        } catch (e) {
          result.repairsFailed.push('Generate device ID');
        }
      }
      
    } else {
      // Browser repairs
      
      // Repair device ID if missing
      if (!localStorage.getItem('biometric_device_id')) {
        result.repairsAttempted.push('Generate device ID');
        try {
          const newDeviceId = crypto.randomUUID();
          localStorage.setItem('biometric_device_id', newDeviceId);
          result.repairsSucceeded.push('Generate device ID');
        } catch (e) {
          result.repairsFailed.push('Generate device ID');
        }
      }
      
      // Store current rpId for consistency
      if (!localStorage.getItem('biometric_rpid')) {
        result.repairsAttempted.push('Store rpId');
        try {
          localStorage.setItem('biometric_rpid', window.location.hostname);
          result.repairsSucceeded.push('Store rpId');
        } catch (e) {
          result.repairsFailed.push('Store rpId');
        }
      }
      
      // Sync biometric_enabled flag if webauthn credential exists
      const hasWebauthn = !!localStorage.getItem('webauthn_credential_id');
      const isEnabled = localStorage.getItem('biometric_enabled') === 'true';
      if (hasWebauthn && !isEnabled) {
        result.repairsAttempted.push('Sync biometric_enabled flag');
        try {
          localStorage.setItem('biometric_enabled', 'true');
          result.repairsSucceeded.push('Sync biometric_enabled flag');
        } catch (e) {
          result.repairsFailed.push('Sync biometric_enabled flag');
        }
      }
    }
    
    result.success = result.repairsFailed.length === 0;
    
    console.log(`${prefix} Repair complete:`, result);
    
  } catch (error) {
    console.error(`${prefix} Repair error:`, error);
    result.success = false;
  }
  
  return result;
}

/**
 * Clear all biometric credentials to prepare for fresh enrollment
 */
export async function clearCorruptedCredentials(): Promise<boolean> {
  const prefix = getPlatformLogPrefix();
  const isNative = Capacitor.isNativePlatform();
  
  console.log(`${prefix} Clearing all biometric credentials...`);
  
  try {
    if (isNative) {
      const { Preferences } = await import('@capacitor/preferences');
      
      await Preferences.remove({ key: 'biometric_device_id' });
      await Preferences.remove({ key: 'encrypted_credentials' });
      await Preferences.remove({ key: 'biometric_device_salt' });
      await Preferences.remove({ key: 'biometric_enabled' });
      
    } else {
      // Clear browser storage
      await PersistentBiometricStorage.clear();
      
      localStorage.removeItem('biometric_device_id');
      localStorage.removeItem('encrypted_credentials');
      localStorage.removeItem('biometric_device_salt');
      localStorage.removeItem('biometric_enabled');
      localStorage.removeItem('webauthn_credential_id');
      localStorage.removeItem('biometric_rpid');
    }
    
    console.log(`${prefix} All credentials cleared successfully`);
    return true;
    
  } catch (error) {
    console.error(`${prefix} Error clearing credentials:`, error);
    return false;
  }
}

/**
 * Get a user-friendly error message based on validation result
 */
export function getValidationErrorMessage(result: CredentialValidationResult): string {
  const platform = result.platform;
  
  if (result.isValid) {
    return '';
  }
  
  // Windows-specific messaging
  if (platform === 'windows') {
    if (!result.hasWebAuthnCredential) {
      return 'Windows Hello credentials not found. Please set up biometric login again.';
    }
    if (!result.hasEncryptedCredentials || !result.hasDeviceSalt) {
      return 'Your saved login credentials are incomplete. Please re-enroll Windows Hello.';
    }
  }
  
  // macOS-specific messaging  
  if (platform === 'macos') {
    if (!result.hasWebAuthnCredential) {
      return 'Touch ID credentials not found. Please set up Touch ID login again.';
    }
  }
  
  // iOS-specific messaging
  if (platform === 'ios') {
    if (!result.hasEncryptedCredentials) {
      return 'Face ID/Touch ID credentials not found. Please set up biometric login again.';
    }
  }
  
  // Android-specific messaging
  if (platform === 'android') {
    if (!result.hasEncryptedCredentials) {
      return 'Fingerprint credentials not found. Please set up biometric login again.';
    }
  }
  
  // Generic fallback
  if (!result.hasEncryptedCredentials) {
    return 'Biometric credentials are incomplete. Please set up biometric login again.';
  }
  
  return 'Biometric login is not properly configured. Please re-enroll.';
}

/**
 * Check if the current rpId matches the stored one (Windows Hello issue prevention)
 */
export function checkRpIdConsistency(): { isConsistent: boolean; storedRpId: string | null; currentRpId: string } {
  const storedRpId = localStorage.getItem('biometric_rpid');
  const currentRpId = window.location.hostname;
  
  return {
    isConsistent: !storedRpId || storedRpId === currentRpId,
    storedRpId,
    currentRpId,
  };
}

/**
 * Store the current rpId for future consistency checks
 */
export function storeCurrentRpId(): void {
  localStorage.setItem('biometric_rpid', window.location.hostname);
}
