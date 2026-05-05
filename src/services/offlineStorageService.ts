// Secure offline storage with encryption for PHI data
class OfflineStorageService {
  private encryptionKey: CryptoKey | null = null;
  
  // Initialize encryption key from session or generate new one
  private async getEncryptionKey(): Promise<CryptoKey> {
    if (this.encryptionKey) return this.encryptionKey;
    
    // Try to get existing key from session
    const keyData = sessionStorage.getItem('enc_key');
    if (keyData) {
      try {
        const keyBuffer = new Uint8Array(JSON.parse(keyData));
        this.encryptionKey = await crypto.subtle.importKey(
          'raw',
          keyBuffer,
          'AES-GCM',
          false,
          ['encrypt', 'decrypt']
        );
        return this.encryptionKey;
      } catch (error) {
        console.warn('Failed to import existing key, generating new one');
      }
    }
    
    // Generate new key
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
    sessionStorage.setItem('enc_key', JSON.stringify(Array.from(keyWithEntropy)));
    
    return this.encryptionKey;
  }
  
  // Encrypt data before storing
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
  
  // Decrypt data after retrieving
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
      console.error('Decryption failed:', error);
      throw new Error('Failed to decrypt stored data');
    }
  }
  
  // Store encrypted data (with consent check)
  async setItem(key: string, value: any): Promise<void> {
    // Note: Consent check should be done by caller before storing PHI
    // This service only handles encryption
    try {
      const serialized = JSON.stringify(value);
      const encrypted = await this.encrypt(serialized);
      localStorage.setItem(`enc_${key}`, encrypted);
    } catch (error) {
      console.error('Failed to store encrypted data:', error);
      // SECURITY FIX: No fallback to unencrypted storage for PHI data
      throw new Error('Failed to securely store sensitive data');
    }
  }
  
  // Retrieve and decrypt data
  async getItem<T>(key: string): Promise<T | null> {
    try {
      // Only retrieve encrypted data
      const encryptedData = localStorage.getItem(`enc_${key}`);
      if (encryptedData) {
        const decrypted = await this.decrypt(encryptedData);
        return JSON.parse(decrypted);
      }
      return null;
    } catch (error) {
      console.error('Failed to retrieve encrypted data:', error);
      throw new Error('Failed to decrypt sensitive data');
    }
  }
  
  // Remove item (both encrypted and unencrypted versions)
  removeItem(key: string): void {
    localStorage.removeItem(`enc_${key}`);
    localStorage.removeItem(key);
  }
  
  // Clear all encryption keys and encrypted data
  clearEncryptedData(): void {
    sessionStorage.removeItem('enc_key');
    this.encryptionKey = null;
    
    // Remove all encrypted items
    const keys = Object.keys(localStorage);
    keys.forEach(key => {
      if (key.startsWith('enc_')) {
        localStorage.removeItem(key);
      }
    });
  }
}

export const offlineStorage = new OfflineStorageService();