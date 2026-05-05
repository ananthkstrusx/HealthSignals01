/**
 * Native Biometric Storage Service
 * 
 * Handles secure credential storage for native iOS/Android apps
 * using Capacitor Preferences with encryption.
 */

import { Capacitor } from '@capacitor/core';
import { Preferences } from '@capacitor/preferences';

// UNIFIED STORAGE KEYS - Match the keys used in useBiometricAuth.ts
const STORAGE_KEYS = {
  CREDENTIALS: 'encrypted_credentials',
  DEVICE_ID: 'biometric_device_id',
  ENABLED: 'biometric_enabled',
  ENROLLED_AT: 'biometric_enrolled_at',
  SALT: 'biometric_device_salt',
};

// Legacy keys for migration
const LEGACY_STORAGE_KEYS = {
  CREDENTIALS: 'native_biometric_credentials',
  DEVICE_ID: 'native_biometric_device_id',
  ENABLED: 'native_biometric_enabled',
  ENROLLED_AT: 'native_biometric_enrolled_at',
  SALT: 'native_biometric_salt',
};

interface StoredCredentials {
  email: string;
  encryptedPassword: string;
  enrolledAt: string;
  deviceId: string;
}

/**
 * Native biometric storage service for iOS/Android apps
 */
export class NativeBiometricStorage {
  /**
   * Check if running on a native platform
   */
  static isNative(): boolean {
    return Capacitor.isNativePlatform();
  }

  /**
   * Generate or retrieve device-specific encryption salt
   */
  private static async getOrCreateSalt(): Promise<Uint8Array> {
    const stored = await Preferences.get({ key: STORAGE_KEYS.SALT });
    
    if (stored.value) {
      return new Uint8Array(JSON.parse(stored.value));
    }
    
    const salt = crypto.getRandomValues(new Uint8Array(32));
    await Preferences.set({
      key: STORAGE_KEYS.SALT,
      value: JSON.stringify(Array.from(salt)),
    });
    
    return salt;
  }

  /**
   * Get or create a device identifier
   */
  static async getOrCreateDeviceId(): Promise<string> {
    const stored = await Preferences.get({ key: STORAGE_KEYS.DEVICE_ID });
    
    if (stored.value) {
      return stored.value;
    }
    
    // Try to get hardware device ID first
    try {
      const { Device } = await import('@capacitor/device');
      const deviceInfo = await Device.getId();
      if (deviceInfo.identifier) {
        await Preferences.set({
          key: STORAGE_KEYS.DEVICE_ID,
          value: deviceInfo.identifier,
        });
        return deviceInfo.identifier;
      }
    } catch (error) {
      console.warn('[NativeBiometricStorage] Could not get device ID:', error);
    }
    
    // Fallback to UUID
    const deviceId = crypto.randomUUID();
    await Preferences.set({
      key: STORAGE_KEYS.DEVICE_ID,
      value: deviceId,
    });
    
    return deviceId;
  }

  /**
   * Encrypt password using device-specific key
   */
  private static async encryptPassword(
    password: string,
    email: string,
    deviceId: string
  ): Promise<string> {
    const encoder = new TextEncoder();
    const salt = await this.getOrCreateSalt();
    
    // Derive key from device secret
    const keyMaterial = await crypto.subtle.importKey(
      'raw',
      encoder.encode(deviceId + email),
      'PBKDF2',
      false,
      ['deriveBits', 'deriveKey']
    );
    
    const key = await crypto.subtle.deriveKey(
      {
        name: 'PBKDF2',
        salt: salt.buffer as ArrayBuffer,
        iterations: 100000,
        hash: 'SHA-256',
      },
      keyMaterial,
      { name: 'AES-GCM', length: 256 },
      false,
      ['encrypt']
    );
    
    // Encrypt the password
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const encrypted = await crypto.subtle.encrypt(
      { name: 'AES-GCM', iv },
      key,
      encoder.encode(password)
    );
    
    // Combine IV and encrypted data
    const combined = new Uint8Array(iv.length + encrypted.byteLength);
    combined.set(iv);
    combined.set(new Uint8Array(encrypted), iv.length);
    
    return btoa(String.fromCharCode(...combined));
  }

  /**
   * Decrypt password using device-specific key
   */
  private static async decryptPassword(
    encryptedPassword: string,
    email: string,
    deviceId: string
  ): Promise<string> {
    const encoder = new TextEncoder();
    const decoder = new TextDecoder();
    const salt = await this.getOrCreateSalt();
    
    // Derive key from device secret
    const keyMaterial = await crypto.subtle.importKey(
      'raw',
      encoder.encode(deviceId + email),
      'PBKDF2',
      false,
      ['deriveBits', 'deriveKey']
    );
    
    const key = await crypto.subtle.deriveKey(
      {
        name: 'PBKDF2',
        salt: salt.buffer as ArrayBuffer,
        iterations: 100000,
        hash: 'SHA-256',
      },
      keyMaterial,
      { name: 'AES-GCM', length: 256 },
      false,
      ['decrypt']
    );
    
    // Decrypt the password
    const combined = new Uint8Array(
      atob(encryptedPassword).split('').map((char) => char.charCodeAt(0))
    );
    const iv = combined.slice(0, 12);
    const encrypted = combined.slice(12);
    
    const decrypted = await crypto.subtle.decrypt(
      { name: 'AES-GCM', iv },
      key,
      encrypted
    );
    
    return decoder.decode(decrypted);
  }

  /**
   * Save credentials for biometric login
   */
  static async saveCredentials(email: string, password: string): Promise<boolean> {
    if (!this.isNative()) {
      console.warn('[NativeBiometricStorage] Not running on native platform');
      return false;
    }
    
    try {
      const deviceId = await this.getOrCreateDeviceId();
      const encryptedPassword = await this.encryptPassword(password, email, deviceId);
      
      const credentials: StoredCredentials = {
        email,
        encryptedPassword,
        enrolledAt: new Date().toISOString(),
        deviceId,
      };
      
      await Preferences.set({
        key: STORAGE_KEYS.CREDENTIALS,
        value: JSON.stringify(credentials),
      });
      
      await Preferences.set({
        key: STORAGE_KEYS.ENABLED,
        value: 'true',
      });
      
      await Preferences.set({
        key: STORAGE_KEYS.ENROLLED_AT,
        value: credentials.enrolledAt,
      });
      
      console.log('[NativeBiometricStorage] Credentials saved successfully');
      return true;
    } catch (error) {
      console.error('[NativeBiometricStorage] Error saving credentials:', error);
      return false;
    }
  }

  /**
   * Get stored credentials (decrypted)
   */
  static async getCredentials(): Promise<{ email: string; password: string } | null> {
    if (!this.isNative()) {
      return null;
    }
    
    try {
      const stored = await Preferences.get({ key: STORAGE_KEYS.CREDENTIALS });
      
      if (!stored.value) {
        console.log('[NativeBiometricStorage] No stored credentials found');
        return null;
      }
      
      const credentials: StoredCredentials = JSON.parse(stored.value);
      const password = await this.decryptPassword(
        credentials.encryptedPassword,
        credentials.email,
        credentials.deviceId
      );
      
      return {
        email: credentials.email,
        password,
      };
    } catch (error) {
      console.error('[NativeBiometricStorage] Error retrieving credentials:', error);
      return null;
    }
  }

  /**
   * Check if biometric is enrolled on this device
   */
  static async isEnrolled(): Promise<boolean> {
    if (!this.isNative()) {
      return false;
    }
    
    try {
      const enabled = await Preferences.get({ key: STORAGE_KEYS.ENABLED });
      const credentials = await Preferences.get({ key: STORAGE_KEYS.CREDENTIALS });
      
      return enabled.value === 'true' && !!credentials.value;
    } catch (error) {
      console.error('[NativeBiometricStorage] Error checking enrollment:', error);
      return false;
    }
  }

  /**
   * Clear all stored credentials
   */
  static async clearCredentials(): Promise<void> {
    if (!this.isNative()) {
      return;
    }
    
    try {
      await Preferences.remove({ key: STORAGE_KEYS.CREDENTIALS });
      await Preferences.remove({ key: STORAGE_KEYS.ENABLED });
      await Preferences.remove({ key: STORAGE_KEYS.ENROLLED_AT });
      // Keep device ID and salt for potential re-enrollment
      
      console.log('[NativeBiometricStorage] Credentials cleared');
    } catch (error) {
      console.error('[NativeBiometricStorage] Error clearing credentials:', error);
    }
  }

  /**
   * Get enrollment info
   */
  static async getEnrollmentInfo(): Promise<{
    isEnrolled: boolean;
    enrolledAt: string | null;
    deviceId: string | null;
  }> {
    if (!this.isNative()) {
      return { isEnrolled: false, enrolledAt: null, deviceId: null };
    }
    
    try {
      const isEnrolled = await this.isEnrolled();
      const enrolledAt = await Preferences.get({ key: STORAGE_KEYS.ENROLLED_AT });
      const deviceId = await Preferences.get({ key: STORAGE_KEYS.DEVICE_ID });
      
      return {
        isEnrolled,
        enrolledAt: enrolledAt.value,
        deviceId: deviceId.value,
      };
    } catch (error) {
      console.error('[NativeBiometricStorage] Error getting enrollment info:', error);
      return { isEnrolled: false, enrolledAt: null, deviceId: null };
    }
  }

  /**
   * Migrate credentials from legacy keys to current unified keys
   * Call this on app startup for iOS to ensure consistency
   */
  static async migrateFromLegacyKeys(): Promise<boolean> {
    if (!this.isNative()) return false;
    
    try {
      console.log('[NativeBiometricStorage] Checking for legacy credentials to migrate...');
      
      // Check if legacy data exists
      const legacyCreds = await Preferences.get({ key: LEGACY_STORAGE_KEYS.CREDENTIALS });
      
      if (legacyCreds.value) {
        console.log('[NativeBiometricStorage] Found legacy credentials - migrating...');
        
        // Check if we already have new credentials (don't overwrite)
        const existingCreds = await Preferences.get({ key: STORAGE_KEYS.CREDENTIALS });
        if (!existingCreds.value) {
          // Copy legacy credentials to new keys
          await Preferences.set({ key: STORAGE_KEYS.CREDENTIALS, value: legacyCreds.value });
          console.log('[NativeBiometricStorage] Migrated credentials');
        }
        
        // Migrate device ID
        const legacyDeviceId = await Preferences.get({ key: LEGACY_STORAGE_KEYS.DEVICE_ID });
        if (legacyDeviceId.value) {
          const existingDeviceId = await Preferences.get({ key: STORAGE_KEYS.DEVICE_ID });
          if (!existingDeviceId.value) {
            await Preferences.set({ key: STORAGE_KEYS.DEVICE_ID, value: legacyDeviceId.value });
            console.log('[NativeBiometricStorage] Migrated device ID');
          }
        }
        
        // Migrate salt
        const legacySalt = await Preferences.get({ key: LEGACY_STORAGE_KEYS.SALT });
        if (legacySalt.value) {
          const existingSalt = await Preferences.get({ key: STORAGE_KEYS.SALT });
          if (!existingSalt.value) {
            await Preferences.set({ key: STORAGE_KEYS.SALT, value: legacySalt.value });
            console.log('[NativeBiometricStorage] Migrated salt');
          }
        }
        
        // Migrate enabled flag
        const legacyEnabled = await Preferences.get({ key: LEGACY_STORAGE_KEYS.ENABLED });
        if (legacyEnabled.value) {
          const existingEnabled = await Preferences.get({ key: STORAGE_KEYS.ENABLED });
          if (!existingEnabled.value) {
            await Preferences.set({ key: STORAGE_KEYS.ENABLED, value: legacyEnabled.value });
            console.log('[NativeBiometricStorage] Migrated enabled flag');
          }
        }
        
        // Migrate enrolled_at
        const legacyEnrolledAt = await Preferences.get({ key: LEGACY_STORAGE_KEYS.ENROLLED_AT });
        if (legacyEnrolledAt.value) {
          const existingEnrolledAt = await Preferences.get({ key: STORAGE_KEYS.ENROLLED_AT });
          if (!existingEnrolledAt.value) {
            await Preferences.set({ key: STORAGE_KEYS.ENROLLED_AT, value: legacyEnrolledAt.value });
            console.log('[NativeBiometricStorage] Migrated enrolled_at');
          }
        }
        
        // Clean up legacy keys after successful migration
        await Preferences.remove({ key: LEGACY_STORAGE_KEYS.CREDENTIALS });
        await Preferences.remove({ key: LEGACY_STORAGE_KEYS.DEVICE_ID });
        await Preferences.remove({ key: LEGACY_STORAGE_KEYS.SALT });
        await Preferences.remove({ key: LEGACY_STORAGE_KEYS.ENABLED });
        await Preferences.remove({ key: LEGACY_STORAGE_KEYS.ENROLLED_AT });
        
        console.log('[NativeBiometricStorage] Migration complete - legacy keys cleaned up');
        return true;
      }
      
      console.log('[NativeBiometricStorage] No legacy credentials found');
      return false;
    } catch (error) {
      console.error('[NativeBiometricStorage] Migration error:', error);
      return false;
    }
  }
}
