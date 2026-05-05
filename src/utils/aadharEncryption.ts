/**
 * SECURITY FIX: Aadhar number encryption utility
 * Encrypts Aadhar numbers before storage using AES-GCM
 */

/**
 * Simple encryption for Aadhar numbers using Web Crypto API
 * Uses a deterministic key derived from user ID
 */
export const encryptAadhar = async (
  aadharNumber: string,
  userId: string
): Promise<string> => {
  if (!aadharNumber) return '';

  try {
    // Generate encryption key from user ID
    const encoder = new TextEncoder();
    const keyMaterial = await crypto.subtle.importKey(
      'raw',
      encoder.encode(userId.padEnd(32, '0')),
      'PBKDF2',
      false,
      ['deriveKey']
    );

    const key = await crypto.subtle.deriveKey(
      {
        name: 'PBKDF2',
        salt: encoder.encode('aadhar-encryption-salt'),
        iterations: 100000,
        hash: 'SHA-256',
      },
      keyMaterial,
      { name: 'AES-GCM', length: 256 },
      false,
      ['encrypt']
    );

    // Encrypt the Aadhar number
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const encryptedData = await crypto.subtle.encrypt(
      {
        name: 'AES-GCM',
        iv,
      },
      key,
      encoder.encode(aadharNumber)
    );

    // Combine IV and encrypted data
    const combined = new Uint8Array(iv.length + encryptedData.byteLength);
    combined.set(iv, 0);
    combined.set(new Uint8Array(encryptedData), iv.length);

    // Return as base64
    return btoa(String.fromCharCode(...combined));
  } catch (error) {
    console.error('Aadhar encryption failed:', error);
    throw new Error('Failed to encrypt Aadhar number');
  }
};

/**
 * Decrypt Aadhar number for authorized viewing
 */
export const decryptAadhar = async (
  encryptedAadhar: string,
  userId: string
): Promise<string> => {
  if (!encryptedAadhar) return '';

  try {
    // Generate the same encryption key
    const encoder = new TextEncoder();
    const keyMaterial = await crypto.subtle.importKey(
      'raw',
      encoder.encode(userId.padEnd(32, '0')),
      'PBKDF2',
      false,
      ['deriveKey']
    );

    const key = await crypto.subtle.deriveKey(
      {
        name: 'PBKDF2',
        salt: encoder.encode('aadhar-encryption-salt'),
        iterations: 100000,
        hash: 'SHA-256',
      },
      keyMaterial,
      { name: 'AES-GCM', length: 256 },
      false,
      ['decrypt']
    );

    // Decode from base64
    const combined = Uint8Array.from(atob(encryptedAadhar), c => c.charCodeAt(0));
    const iv = combined.slice(0, 12);
    const encryptedData = combined.slice(12);

    // Decrypt
    const decrypted = await crypto.subtle.decrypt(
      {
        name: 'AES-GCM',
        iv,
      },
      key,
      encryptedData
    );

    const decoder = new TextDecoder();
    return decoder.decode(decrypted);
  } catch (error) {
    console.error('Aadhar decryption failed:', error);
    return '[Encrypted]';
  }
};
