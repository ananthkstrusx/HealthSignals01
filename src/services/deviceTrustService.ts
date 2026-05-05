/**
 * Device Trust Service
 * 
 * Manages trusted device tokens for "Remember Device" functionality.
 * Trust expires after 30 days for security.
 */

const TRUST_STORAGE_KEY = 'device_trust_token';
const TRUST_EXPIRY_DAYS = 30;

interface DeviceTrust {
  deviceId: string;
  email: string;
  trustedAt: number;
  expiresAt: number;
}

export class DeviceTrustService {
  /**
   * Check if current device is trusted and not expired
   */
  static isTrusted(email?: string): boolean {
    try {
      const trust = this.getTrust();
      if (!trust) return false;
      
      // Check if expired
      if (Date.now() > trust.expiresAt) {
        console.log('[DeviceTrust] Trust expired, clearing...');
        this.clearTrust();
        return false;
      }
      
      // If email provided, verify it matches
      if (email && trust.email.toLowerCase() !== email.toLowerCase()) {
        console.log('[DeviceTrust] Email mismatch, device not trusted for this user');
        return false;
      }
      
      console.log('[DeviceTrust] Device is trusted, expires:', new Date(trust.expiresAt).toLocaleDateString());
      return true;
    } catch (error) {
      console.error('[DeviceTrust] Error checking trust:', error);
      return false;
    }
  }
  
  /**
   * Trust this device for the specified user
   */
  static trustDevice(deviceId: string, email: string): void {
    try {
      const now = Date.now();
      const expiresAt = now + (TRUST_EXPIRY_DAYS * 24 * 60 * 60 * 1000);
      
      const trust: DeviceTrust = {
        deviceId,
        email: email.toLowerCase(),
        trustedAt: now,
        expiresAt,
      };
      
      localStorage.setItem(TRUST_STORAGE_KEY, JSON.stringify(trust));
      console.log('[DeviceTrust] Device trusted until:', new Date(expiresAt).toLocaleDateString());
    } catch (error) {
      console.error('[DeviceTrust] Error saving trust:', error);
    }
  }
  
  /**
   * Get current trust data
   */
  static getTrust(): DeviceTrust | null {
    try {
      const data = localStorage.getItem(TRUST_STORAGE_KEY);
      if (!data) return null;
      return JSON.parse(data);
    } catch (error) {
      console.error('[DeviceTrust] Error reading trust:', error);
      return null;
    }
  }
  
  /**
   * Clear device trust (logout or expired)
   */
  static clearTrust(): void {
    localStorage.removeItem(TRUST_STORAGE_KEY);
    console.log('[DeviceTrust] Trust cleared');
  }
  
  /**
   * Get days remaining until trust expires
   */
  static getDaysRemaining(): number | null {
    const trust = this.getTrust();
    if (!trust) return null;
    
    const remaining = trust.expiresAt - Date.now();
    if (remaining <= 0) return 0;
    
    return Math.ceil(remaining / (24 * 60 * 60 * 1000));
  }
  
  /**
   * Extend trust by another 30 days (called on each trusted login)
   */
  static extendTrust(): void {
    const trust = this.getTrust();
    if (!trust) return;
    
    const newExpiry = Date.now() + (TRUST_EXPIRY_DAYS * 24 * 60 * 60 * 1000);
    trust.expiresAt = newExpiry;
    
    localStorage.setItem(TRUST_STORAGE_KEY, JSON.stringify(trust));
    console.log('[DeviceTrust] Trust extended until:', new Date(newExpiry).toLocaleDateString());
  }
}
