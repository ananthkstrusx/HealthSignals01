/**
 * PHASE 3 SECURITY FIX: Enhanced Encryption Key Management
 * Implements secure key derivation without database dependencies
 */

interface KeyDerivationParams {
  password: string;
  salt: Uint8Array;
  iterations?: number;
}

/**
 * Derive encryption key from user credentials using PBKDF2
 * More secure than storing keys directly in sessionStorage
 */
export const deriveEncryptionKey = async (
  params: KeyDerivationParams
): Promise<CryptoKey> => {
  const { password, salt, iterations = 100000 } = params;

  const keyMaterial = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(password),
    'PBKDF2',
    false,
    ['deriveBits', 'deriveKey']
  );

  // Derive non-extractable AES-GCM key for maximum security
  const key = await crypto.subtle.deriveKey(
    {
      name: 'PBKDF2',
      salt: salt as Uint8Array<ArrayBuffer>,
      iterations,
      hash: 'SHA-256',
    },
    keyMaterial,
    { name: 'AES-GCM', length: 256 },
    false, // Non-extractable - cannot be exported
    ['encrypt', 'decrypt']
  );

  return key;
};

/**
 * Generate cryptographically secure random salt
 */
export const generateSalt = (): Uint8Array => {
  return crypto.getRandomValues(new Uint8Array(16));
};

/**
 * Generate additional entropy from user ID for key derivation
 * This provides additional security without database dependency
 */
export const generateUserEntropy = (userId: string): Uint8Array => {
  const encoder = new TextEncoder();
  const userBytes = encoder.encode(userId);
  const entropy = new Uint8Array(16);
  
  // Mix user ID into entropy
  for (let i = 0; i < entropy.length; i++) {
    entropy[i] = userBytes[i % userBytes.length] ^ (i * 37);
  }
  
  return entropy;
};

/**
 * Combine multiple salt sources for enhanced security
 */
export const combineSalts = (...salts: Uint8Array[]): Uint8Array => {
  const totalLength = salts.reduce((sum, salt) => sum + salt.length, 0);
  const combined = new Uint8Array(totalLength);
  
  let offset = 0;
  for (const salt of salts) {
    combined.set(salt, offset);
    offset += salt.length;
  }
  
  return combined;
};

/**
 * Encrypt data using AES-GCM
 */
export const encryptData = async (
  data: string,
  key: CryptoKey
): Promise<{ ciphertext: string; iv: string }> => {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const encoder = new TextEncoder();
  const encodedData = encoder.encode(data);

  const encrypted = await crypto.subtle.encrypt(
    {
      name: 'AES-GCM',
      iv,
    },
    key,
    encodedData
  );

  return {
    ciphertext: arrayBufferToBase64(encrypted),
    iv: uint8ArrayToHex(iv),
  };
};

/**
 * Decrypt data using AES-GCM
 */
export const decryptData = async (
  ciphertext: string,
  iv: string,
  key: CryptoKey
): Promise<string> => {
  const ivArray = hexToUint8Array(iv);
  const encrypted = base64ToArrayBuffer(ciphertext);

  const decrypted = await crypto.subtle.decrypt(
    {
      name: 'AES-GCM',
      iv: ivArray as Uint8Array<ArrayBuffer>,
    },
    key,
    encrypted
  );

  const decoder = new TextDecoder();
  return decoder.decode(decrypted);
};

// Helper functions
const uint8ArrayToHex = (arr: Uint8Array): string => {
  return Array.from(arr)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
};

const hexToUint8Array = (hex: string): Uint8Array => {
  const bytes = new Uint8Array(hex.length / 2);
  for (let i = 0; i < hex.length; i += 2) {
    bytes[i / 2] = parseInt(hex.substr(i, 2), 16);
  }
  return bytes;
};

const arrayBufferToBase64 = (buffer: ArrayBuffer): string => {
  const bytes = new Uint8Array(buffer);
  let binary = '';
  for (let i = 0; i < bytes.byteLength; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
};

const base64ToArrayBuffer = (base64: string): ArrayBuffer => {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes.buffer;
};

/**
 * Secure key manager with memory-only caching
 * Keys never touch localStorage or sessionStorage
 */
export class SecureKeyManager {
  private static keyCache: Map<string, CryptoKey> = new Map();
  private static saltCache: Map<string, Uint8Array> = new Map();

  /**
   * Get or create encryption key for user
   * Uses PBKDF2 key derivation with user-specific entropy
   */
  static async getOrCreateKey(userId: string, password: string): Promise<CryptoKey> {
    const cacheKey = `${userId}:${password.substring(0, 8)}`;

    // Check cache first
    if (this.keyCache.has(cacheKey)) {
      return this.keyCache.get(cacheKey)!;
    }

    // Get or generate salt for this user
    let userSalt = this.saltCache.get(userId);
    if (!userSalt) {
      userSalt = generateSalt();
      this.saltCache.set(userId, userSalt);
    }

    // Add additional entropy from user ID
    const userEntropy = generateUserEntropy(userId);
    const combinedSalt = combineSalts(userSalt, userEntropy);

    // Derive key
    const key = await deriveEncryptionKey({
      password,
      salt: combinedSalt,
      iterations: 100000 // High iteration count for security
    });

    // Cache in memory only (never persisted)
    this.keyCache.set(cacheKey, key);

    return key;
  }

  /**
   * Clear all cached keys (call on logout)
   */
  static clearCache(): void {
    this.keyCache.clear();
    this.saltCache.clear();
  }

  /**
   * Remove specific user's keys from cache
   */
  static removeKey(userId: string): void {
    const keysToRemove = Array.from(this.keyCache.keys()).filter((k) =>
      k.startsWith(userId)
    );
    keysToRemove.forEach((k) => this.keyCache.delete(k));
    this.saltCache.delete(userId);
  }

  /**
   * Check if key exists in cache
   */
  static hasKey(userId: string): boolean {
    return Array.from(this.keyCache.keys()).some((k) => k.startsWith(userId));
  }
}
