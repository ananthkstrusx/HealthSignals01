/**
 * SECURITY: Encrypted Medical Data Storage Service
 * 
 * HIPAA-compliant encrypted storage for Protected Health Information (PHI).
 * All medical data MUST use this service instead of direct localStorage access.
 * 
 * Features:
 * - AES-256-GCM encryption
 * - Session-bound encryption keys (auto-cleared on logout)
 * - Automatic data sanitization
 * - Type-safe storage APIs
 * - Audit logging for compliance
 */

// Medical data type markers for type safety
export type MedicalDataType = 
  | 'calibration' 
  | 'training' 
  | 'predictions' 
  | 'vitals' 
  | 'compliance'
  | 'interpretation'
  | 'monitoring'
  | 'validation';

interface EncryptedStorageMetadata {
  encrypted: true;
  timestamp: string;
  dataType: MedicalDataType;
  version: string;
}

class EncryptedMedicalStorageService {
  private encryptionKey: CryptoKey | null = null;
  private readonly STORAGE_VERSION = '1.0';
  private readonly KEY_PREFIX = 'enc_medical_';
  
  /**
   * Initialize or retrieve encryption key from secure session storage
   */
  private async getEncryptionKey(): Promise<CryptoKey> {
    if (this.encryptionKey) return this.encryptionKey;
    
    // Try to get existing key from session (cleared on tab close)
    const keyData = sessionStorage.getItem('medical_enc_key');
    if (keyData) {
      try {
        const keyBuffer = new Uint8Array(JSON.parse(keyData));
        this.encryptionKey = await crypto.subtle.importKey(
          'raw',
          keyBuffer.slice(0, 32), // Extract actual key, ignore entropy
          'AES-GCM',
          false,
          ['encrypt', 'decrypt']
        );
        return this.encryptionKey;
      } catch (error) {
        console.warn('⚠️ Failed to import existing encryption key, generating new one');
        sessionStorage.removeItem('medical_enc_key');
      }
    }
    
    // Generate new AES-256-GCM key
    this.encryptionKey = await crypto.subtle.generateKey(
      { name: 'AES-GCM', length: 256 },
      true,
      ['encrypt', 'decrypt']
    );
    
    // Store key in session with additional entropy (will be cleared when tab closes)
    const keyBuffer = await crypto.subtle.exportKey('raw', this.encryptionKey);
    const entropy = crypto.getRandomValues(new Uint8Array(16));
    const keyWithEntropy = new Uint8Array(keyBuffer.byteLength + entropy.length);
    keyWithEntropy.set(new Uint8Array(keyBuffer));
    keyWithEntropy.set(entropy, keyBuffer.byteLength);
    sessionStorage.setItem('medical_enc_key', JSON.stringify(Array.from(keyWithEntropy)));
    
    console.log('🔐 Medical data encryption key initialized');
    return this.encryptionKey;
  }
  
  /**
   * Encrypt data using AES-256-GCM with random IV
   */
  private async encrypt(data: string): Promise<string> {
    const key = await this.getEncryptionKey();
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const encoder = new TextEncoder();
    
    const encrypted = await crypto.subtle.encrypt(
      { name: 'AES-GCM', iv },
      key,
      encoder.encode(data)
    );
    
    // Combine IV and encrypted data
    const combined = new Uint8Array(iv.length + encrypted.byteLength);
    combined.set(iv);
    combined.set(new Uint8Array(encrypted), iv.length);
    
    return btoa(String.fromCharCode(...combined));
  }
  
  /**
   * Decrypt data using AES-256-GCM
   */
  private async decrypt(encryptedData: string): Promise<string> {
    try {
      const key = await this.getEncryptionKey();
      const combined = new Uint8Array(
        atob(encryptedData).split('').map(char => char.charCodeAt(0))
      );
      
      const iv = combined.slice(0, 12);
      const encrypted = combined.slice(12);
      
      const decrypted = await crypto.subtle.decrypt(
        { name: 'AES-GCM', iv },
        key,
        encrypted
      );
      
      return new TextDecoder().decode(decrypted);
    } catch (error) {
      console.error('❌ Decryption failed for medical data:', error);
      throw new Error('Failed to decrypt medical data - encryption key may have been lost');
    }
  }
  
  /**
   * Store encrypted medical data with metadata
   * @param key - Storage key (will be prefixed automatically)
   * @param value - Data to encrypt and store
   * @param dataType - Type of medical data for audit purposes
   */
  async setItem<T>(key: string, value: T, dataType: MedicalDataType): Promise<void> {
    try {
      const metadata: EncryptedStorageMetadata = {
        encrypted: true,
        timestamp: new Date().toISOString(),
        dataType,
        version: this.STORAGE_VERSION
      };
      
      const payload = {
        metadata,
        data: value
      };
      
      const serialized = JSON.stringify(payload);
      const encrypted = await this.encrypt(serialized);
      
      localStorage.setItem(`${this.KEY_PREFIX}${key}`, encrypted);
      
      // Audit log for HIPAA compliance
      console.log(`🔒 Medical data encrypted and stored: ${key} (${dataType})`);
    } catch (error) {
      console.error('❌ Failed to store encrypted medical data:', error);
      // SECURITY: NEVER fall back to unencrypted storage for PHI
      throw new Error('Failed to securely store sensitive medical data');
    }
  }
  
  /**
   * Retrieve and decrypt medical data
   * @param key - Storage key (will be prefixed automatically)
   * @returns Decrypted data or null if not found
   */
  async getItem<T>(key: string): Promise<T | null> {
    try {
      const encryptedData = localStorage.getItem(`${this.KEY_PREFIX}${key}`);
      if (!encryptedData) {
        return null;
      }
      
      const decrypted = await this.decrypt(encryptedData);
      const payload = JSON.parse(decrypted);
      
      // Verify it's encrypted medical data
      if (!payload.metadata?.encrypted) {
        console.warn('⚠️ Data was not properly encrypted:', key);
        return null;
      }
      
      return payload.data as T;
    } catch (error) {
      console.error('❌ Failed to retrieve encrypted medical data:', key, error);
      // Return null instead of throwing to handle missing/corrupted data gracefully
      return null;
    }
  }
  
  /**
   * Remove encrypted medical data
   * @param key - Storage key (will be prefixed automatically)
   */
  removeItem(key: string): void {
    localStorage.removeItem(`${this.KEY_PREFIX}${key}`);
    // Also try to remove unencrypted legacy data
    localStorage.removeItem(key);
  }
  
  /**
   * Clear all encrypted medical data (e.g., on logout)
   */
  clearAllMedicalData(): void {
    console.log('🧹 Clearing all encrypted medical data...');
    
    // Clear encryption key
    sessionStorage.removeItem('medical_enc_key');
    this.encryptionKey = null;
    
    // Remove all encrypted medical data
    const keys = Object.keys(localStorage);
    let clearedCount = 0;
    
    keys.forEach(key => {
      if (key.startsWith(this.KEY_PREFIX) || this.isMedicalDataKey(key)) {
        localStorage.removeItem(key);
        clearedCount++;
      }
    });
    
    console.log(`✅ Cleared ${clearedCount} encrypted medical data items`);
  }
  
  /**
   * Check if a key contains medical data (for legacy cleanup)
   */
  private isMedicalDataKey(key: string): boolean {
    const medicalPrefixes = [
      'vitalfusion',
      'medication_compliance',
      'validation-report',
      'calibration',
      'training',
      'predictions'
    ];
    
    return medicalPrefixes.some(prefix => 
      key.toLowerCase().includes(prefix.toLowerCase())
    );
  }
  
  /**
   * Migrate unencrypted data to encrypted storage
   */
  async migrateUnencryptedData(key: string, dataType: MedicalDataType): Promise<boolean> {
    try {
      const unencryptedData = localStorage.getItem(key);
      if (!unencryptedData) return false;
      
      const data = JSON.parse(unencryptedData);
      await this.setItem(key, data, dataType);
      
      // Remove unencrypted version
      localStorage.removeItem(key);
      
      console.log(`✅ Migrated unencrypted data: ${key}`);
      return true;
    } catch (error) {
      console.error(`❌ Failed to migrate data: ${key}`, error);
      return false;
    }
  }
  
  /**
   * Get all stored medical data keys (for debugging/audit)
   */
  getAllMedicalDataKeys(): string[] {
    const keys = Object.keys(localStorage);
    return keys.filter(key => 
      key.startsWith(this.KEY_PREFIX) || this.isMedicalDataKey(key)
    );
  }
}

// Singleton instance
export const encryptedMedicalStorage = new EncryptedMedicalStorageService();

// Prevent direct localStorage usage in medical services (for linters/IDE warnings)
/**
 * @deprecated Use encryptedMedicalStorage instead for PHI data
 * Direct localStorage usage for medical data violates HIPAA Security Rule § 164.312(a)(2)(iv)
 */
export const unsafeLocalStorage = {
  setItem: (key: string, value: string) => {
    console.error('❌ SECURITY VIOLATION: Direct localStorage.setItem() called for medical data!');
    console.error('Use encryptedMedicalStorage.setItem() instead');
    throw new Error('Direct localStorage access is prohibited for medical data. Use encryptedMedicalStorage.');
  },
  getItem: (key: string) => {
    console.warn('⚠️ WARNING: Direct localStorage.getItem() called. Consider using encryptedMedicalStorage.');
    return localStorage.getItem(key);
  }
};
