/**
 * Persistent Biometric Storage Service
 * 
 * Uses IndexedDB for more persistent storage than localStorage.
 * Provides multi-layer storage with graceful fallbacks.
 * 
 * SECURITY: All credentials are encrypted before storage.
 */

interface BiometricCredentials {
  email: string;
  encrypted: string;
  deviceId: string;
  timestamp: number;
  rpId?: string; // Store rpId for Windows Hello consistency
}

export interface CredentialIntegrityCheck {
  hasIndexedDB: boolean;
  hasLocalStorage: boolean;
  hasEmail: boolean;
  hasEncrypted: boolean;
  hasDeviceId: boolean;
  hasDeviceSalt: boolean;
  isComplete: boolean;
  errors: string[];
}

export class PersistentBiometricStorage {
  private static DB_NAME = 'forecura_biometric';
  private static STORE_NAME = 'credentials';
  private static DB_VERSION = 1;
  
  /**
   * Save encrypted credentials to IndexedDB with rpId for Windows Hello consistency
   */
  static async saveCredentials(
    email: string,
    encryptedPassword: string,
    deviceId: string,
    rpId?: string
  ): Promise<void> {
    try {
      const db = await this.openDB();
      const transaction = db.transaction([this.STORE_NAME], 'readwrite');
      const store = transaction.objectStore(this.STORE_NAME);
      
      const credentials: BiometricCredentials = {
        email,
        encrypted: encryptedPassword,
        deviceId,
        timestamp: Date.now(),
        rpId: rpId || window.location.hostname,
      };
      
      await store.put({
        id: 'biometric_credentials',
        ...credentials
      });
      
      db.close();
      
      // Also save to localStorage as fallback
      localStorage.setItem('encrypted_credentials', JSON.stringify({ email, encrypted: encryptedPassword }));
      localStorage.setItem('biometric_enabled', 'true');
      localStorage.setItem('biometric_rpid', rpId || window.location.hostname);
      
      console.log('[PersistentStorage] Credentials saved to IndexedDB and localStorage');
    } catch (error) {
      console.error('[PersistentStorage] Error saving credentials:', error);
      // Fallback to localStorage only
      localStorage.setItem('encrypted_credentials', JSON.stringify({ email, encrypted: encryptedPassword }));
      localStorage.setItem('biometric_enabled', 'true');
      localStorage.setItem('biometric_rpid', rpId || window.location.hostname);
    }
  }
  
  /**
   * Get encrypted credentials from IndexedDB (with localStorage fallback)
   */
  static async getCredentials(): Promise<BiometricCredentials | null> {
    try {
      // Try IndexedDB first
      const db = await this.openDB();
      const transaction = db.transaction([this.STORE_NAME], 'readonly');
      const store = transaction.objectStore(this.STORE_NAME);
      
      const result = await new Promise<any>((resolve) => {
        const request = store.get('biometric_credentials');
        
        request.onsuccess = () => resolve(request.result);
        request.onerror = () => resolve(null);
      });
      
      db.close();
      
      if (result) {
        console.log('[PersistentStorage] Credentials retrieved from IndexedDB');
        return {
          email: result.email,
          encrypted: result.encrypted,
          deviceId: result.deviceId,
          timestamp: result.timestamp,
          rpId: result.rpId,
        };
      }
      
      // Fallback to localStorage
      const localData = localStorage.getItem('encrypted_credentials');
      if (localData) {
        console.log('[PersistentStorage] Credentials retrieved from localStorage (fallback)');
        const parsed = JSON.parse(localData);
        return {
          email: parsed.email,
          encrypted: parsed.encrypted,
          deviceId: localStorage.getItem('biometric_device_id') || '',
          timestamp: Date.now(),
          rpId: localStorage.getItem('biometric_rpid') || undefined,
        };
      }
      
      return null;
    } catch (error) {
      console.error('[PersistentStorage] Error getting credentials:', error);
      
      // Final fallback to localStorage
      try {
        const localData = localStorage.getItem('encrypted_credentials');
        if (localData) {
          const parsed = JSON.parse(localData);
          return {
            email: parsed.email,
            encrypted: parsed.encrypted,
            deviceId: localStorage.getItem('biometric_device_id') || '',
            timestamp: Date.now(),
            rpId: localStorage.getItem('biometric_rpid') || undefined,
          };
        }
      } catch (fallbackError) {
        console.error('[PersistentStorage] Fallback also failed:', fallbackError);
      }
      
      return null;
    }
  }
  
  /**
   * Check if biometric is enabled (multi-layer check)
   */
  static async isBiometricEnabled(): Promise<boolean> {
    try {
      // Check IndexedDB first
      const credentials = await this.getCredentials();
      if (credentials) {
        return true;
      }
      
      // Check localStorage
      const enabled = localStorage.getItem('biometric_enabled');
      return enabled === 'true';
    } catch (error) {
      console.error('[PersistentStorage] Error checking enabled status:', error);
      // Fallback to localStorage only
      return localStorage.getItem('biometric_enabled') === 'true';
    }
  }
  
  /**
   * Validate credential integrity - check all required pieces exist
   */
  static async validateIntegrity(): Promise<CredentialIntegrityCheck> {
    const result: CredentialIntegrityCheck = {
      hasIndexedDB: false,
      hasLocalStorage: false,
      hasEmail: false,
      hasEncrypted: false,
      hasDeviceId: false,
      hasDeviceSalt: false,
      isComplete: false,
      errors: [],
    };
    
    try {
      // Check IndexedDB
      const dbCreds = await this.getCredentials();
      if (dbCreds) {
        result.hasIndexedDB = true;
        result.hasEmail = !!dbCreds.email;
        result.hasEncrypted = !!dbCreds.encrypted;
        result.hasDeviceId = !!dbCreds.deviceId;
      }
      
      // Check localStorage
      const localCreds = localStorage.getItem('encrypted_credentials');
      if (localCreds) {
        result.hasLocalStorage = true;
        try {
          const parsed = JSON.parse(localCreds);
          if (!result.hasEmail) result.hasEmail = !!parsed.email;
          if (!result.hasEncrypted) result.hasEncrypted = !!parsed.encrypted;
        } catch {
          result.errors.push('Invalid JSON in localStorage credentials');
        }
      }
      
      // Check device salt (critical for decryption)
      const deviceSalt = localStorage.getItem('biometric_device_salt');
      result.hasDeviceSalt = !!deviceSalt;
      
      // Check device ID
      if (!result.hasDeviceId) {
        result.hasDeviceId = !!localStorage.getItem('biometric_device_id');
      }
      
      // Determine completeness
      result.isComplete = result.hasEmail && result.hasEncrypted && result.hasDeviceSalt;
      
      // Add specific errors
      if (!result.hasEmail) result.errors.push('Missing email');
      if (!result.hasEncrypted) result.errors.push('Missing encrypted password');
      if (!result.hasDeviceSalt) result.errors.push('Missing device salt - cannot decrypt');
      if (!result.hasDeviceId) result.errors.push('Missing device ID');
      
    } catch (error) {
      result.errors.push(`Validation error: ${error instanceof Error ? error.message : 'Unknown'}`);
    }
    
    return result;
  }
  
  /**
   * Clear all biometric data
   */
  static async clear(): Promise<void> {
    try {
      // Clear IndexedDB
      const db = await this.openDB();
      const transaction = db.transaction([this.STORE_NAME], 'readwrite');
      const store = transaction.objectStore(this.STORE_NAME);
      
      await store.delete('biometric_credentials');
      
      db.close();
    } catch (error) {
      console.error('[PersistentStorage] Error clearing IndexedDB:', error);
    }
    
    // Clear localStorage
    localStorage.removeItem('encrypted_credentials');
    localStorage.removeItem('biometric_enabled');
    localStorage.removeItem('biometric_device_id');
    localStorage.removeItem('webauthn_credential_id');
    localStorage.removeItem('biometric_device_salt');
    localStorage.removeItem('biometric_rpid');
  }
  
  /**
   * Get stored rpId for Windows Hello consistency
   */
  static getStoredRpId(): string | null {
    return localStorage.getItem('biometric_rpid');
  }
  
  /**
   * Open IndexedDB database
   */
  private static openDB(): Promise<IDBDatabase> {
    return new Promise((resolve, reject) => {
      const request = indexedDB.open(this.DB_NAME, this.DB_VERSION);
      
      request.onerror = () => reject(request.error);
      request.onsuccess = () => resolve(request.result);
      
      request.onupgradeneeded = (event) => {
        const db = (event.target as IDBOpenDBRequest).result;
        
        if (!db.objectStoreNames.contains(this.STORE_NAME)) {
          db.createObjectStore(this.STORE_NAME, { keyPath: 'id' });
        }
        
        if (!db.objectStoreNames.contains('fingerprints')) {
          db.createObjectStore('fingerprints', { keyPath: 'id' });
        }
      };
    });
  }
}
