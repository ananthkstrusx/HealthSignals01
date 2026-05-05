/**
 * Capacitor Biometric Initialization
 * 
 * This module provides initialization and configuration for biometric
 * authentication across iOS and Android native apps.
 */

import { Capacitor } from '@capacitor/core';
import { BiometricAuth, BiometryType } from '@aparajita/capacitor-biometric-auth';
import { Device } from '@capacitor/device';

export interface BiometricInitResult {
  isAvailable: boolean;
  biometryType: BiometryType;
  platform: 'ios' | 'android' | 'web';
  errorMessage?: string;
  deviceInfo?: {
    model: string;
    osVersion: string;
    manufacturer: string;
    isVirtual: boolean;
  };
}

/**
 * Initialize biometric authentication for native platforms
 * Call this early in your app lifecycle
 */
export async function initializeBiometricAuth(): Promise<BiometricInitResult> {
  const platform = Capacitor.getPlatform();
  const isNative = Capacitor.isNativePlatform();
  
  console.log('[BiometricInit] Starting initialization:', { platform, isNative });
  
  if (!isNative) {
    return {
      isAvailable: false,
      biometryType: BiometryType.none,
      platform: 'web',
      errorMessage: 'Not running in native platform'
    };
  }
  
  // Log detailed device info for iOS debugging
  let deviceInfo: BiometricInitResult['deviceInfo'];
  if (platform === 'ios') {
    try {
      const info = await Device.getInfo();
      deviceInfo = {
        model: info.model || 'unknown',
        osVersion: info.osVersion || 'unknown',
        manufacturer: info.manufacturer || 'unknown',
        isVirtual: info.isVirtual || false
      };
      console.log('[BiometricInit] iOS Device Info:', deviceInfo);
      
      // Check if simulator (biometrics may not work)
      if (info.isVirtual) {
        console.warn('[BiometricInit] iOS Simulator detected - biometrics may not work properly');
      }
    } catch (e) {
      console.log('[BiometricInit] Could not get device info:', e);
    }
  }
  
  try {
    // Check biometry availability
    console.log('[BiometricInit] Calling BiometricAuth.checkBiometry()...');
    const result = await BiometricAuth.checkBiometry();
    
    console.log('[BiometricInit] iOS checkBiometry full result:', JSON.stringify(result, null, 2));
    
    if (!result.isAvailable) {
      let errorMessage = 'Biometric authentication not available';
      
      if (result.reason) {
        console.log('[BiometricInit] Biometry unavailable reason:', result.reason);
        switch (result.reason) {
          case 'biometryNotAvailable':
            errorMessage = 'This device does not support biometric authentication';
            break;
          case 'biometryNotEnrolled':
            errorMessage = 'No biometric credentials are enrolled on this device. Please set up Face ID or Touch ID in Settings.';
            break;
          case 'biometryLockout':
            errorMessage = 'Biometric authentication is locked due to too many failed attempts';
            break;
          case 'passcodeNotSet':
            errorMessage = 'Please set a passcode on your device first';
            break;
          default:
            errorMessage = `Biometric unavailable: ${result.reason}`;
        }
      }
      
      return {
        isAvailable: false,
        biometryType: result.biometryType,
        platform: platform as 'ios' | 'android',
        errorMessage,
        deviceInfo
      };
    }
    
    console.log('[BiometricInit] Biometry available:', {
      type: result.biometryType,
      typeName: result.biometryType === BiometryType.faceId ? 'Face ID' : 
                result.biometryType === BiometryType.touchId ? 'Touch ID' : 
                result.biometryType === BiometryType.fingerprintAuthentication ? 'Fingerprint' : 'Unknown'
    });
    
    return {
      isAvailable: true,
      biometryType: result.biometryType,
      platform: platform as 'ios' | 'android',
      deviceInfo
    };
    
  } catch (error: any) {
    console.error('[BiometricInit] Initialization error:', JSON.stringify(error, null, 2));
    
    // iOS-specific: If checkBiometry fails, try to infer from device info
    if (platform === 'ios' && deviceInfo && !deviceInfo.isVirtual) {
      console.log('[BiometricInit] iOS: checkBiometry failed, attempting fallback detection...');
      
      // Most iPhones from iPhone X onwards have Face ID
      const osVersion = parseFloat(deviceInfo.osVersion || '0');
      if (osVersion >= 11 && deviceInfo.model?.includes('iPhone')) {
        console.log('[BiometricInit] iOS: Assuming Face ID available based on device model');
        return {
          isAvailable: true,
          biometryType: BiometryType.faceId,
          platform: 'ios',
          deviceInfo
        };
      }
    }
    
    return {
      isAvailable: false,
      biometryType: BiometryType.none,
      platform: platform as 'ios' | 'android',
      errorMessage: error?.message || 'Failed to initialize biometric authentication',
      deviceInfo
    };
  }
}

/**
 * Get human-readable biometric type name
 */
export function getBiometricTypeName(biometryType: BiometryType, platform: string): string {
  switch (biometryType) {
    case BiometryType.touchId:
      return 'Touch ID';
    case BiometryType.faceId:
      return 'Face ID';
    case BiometryType.fingerprintAuthentication:
      return platform === 'android' ? 'Fingerprint' : 'Touch ID';
    case BiometryType.faceAuthentication:
      return 'Face Recognition';
    case BiometryType.irisAuthentication:
      return 'Iris Recognition';
    default:
      return 'Biometric';
  }
}

/**
 * Perform biometric authentication
 */
export async function performBiometricAuth(reason?: string): Promise<{ success: boolean; error?: string }> {
  const platform = Capacitor.getPlatform();
  
  try {
    const config = platform === 'ios' 
      ? {
          reason: reason || 'Authenticate to continue',
          cancelTitle: 'Cancel',
          allowDeviceCredential: true,
          iosFallbackTitle: 'Use Passcode',
        }
      : {
          reason: reason || 'Authenticate to continue',
          cancelTitle: 'Cancel',
          allowDeviceCredential: true,
          androidTitle: 'Authentication Required',
          androidSubtitle: 'Verify your identity to continue',
          androidConfirmationRequired: false,
        };
    
    await BiometricAuth.authenticate(config);
    
    return { success: true };
    
  } catch (error: any) {
    const isCancel = 
      error?.code === 'userCancel' ||
      error?.code === -2 ||
      error?.message?.toLowerCase().includes('cancel');
    
    if (isCancel) {
      return { success: false, error: 'cancelled' };
    }
    
    return { 
      success: false, 
      error: error?.message || 'Authentication failed' 
    };
  }
}
