import { useCallback, useEffect, useState, useRef } from 'react';
import { BiometricAuth, BiometryType } from '@aparajita/capacitor-biometric-auth';
import { Preferences } from '@capacitor/preferences';
import { Device } from '@capacitor/device';
import { Capacitor } from '@capacitor/core';
import { useMobileDetection } from './useMobileDetection';
import { secureLog } from '@/utils/secureLogger';
import { supabase } from '@/integrations/supabase/client';
import { DeviceFingerprint } from '@/services/deviceFingerprint';
import { PersistentBiometricStorage } from '@/services/persistentBiometricStorage';
import { 
  validateCredentialsIntegrity, 
  getPlatformLogPrefix,
  storeCurrentRpId,
  type CredentialValidationResult 
} from '@/services/biometricCredentialValidator';
// Platform-specific biometric configuration
const NATIVE_BIOMETRIC_CONFIG = {
  ios: {
    reason: 'Log in to Forecura Health Connect',
    cancelTitle: 'Cancel',
    allowDeviceCredential: true,
    iosFallbackTitle: 'Use Passcode',
  },
  android: {
    reason: 'Log in to Forecura Health Connect',
    cancelTitle: 'Cancel',
    allowDeviceCredential: true,
    androidTitle: 'Biometric Login',
    androidSubtitle: 'Verify your identity',
    androidConfirmationRequired: false,
  }
};

interface BiometricCapabilities {
  isAvailable: boolean;
  biometryType: BiometryType;
  isEnrolled: boolean;
}

const BIOMETRIC_ENABLED_KEY = 'biometric_enabled';
const ENCRYPTED_CREDENTIALS_KEY = 'encrypted_credentials';
const DEVICE_ID_KEY = 'biometric_device_id';

export const useBiometricAuth = () => {
  const { isMobile, isNative, deviceType, isIOS, isAndroid, isMacSafari, isIPad } = useMobileDetection();
  const [capabilities, setCapabilities] = useState<BiometricCapabilities>({
    isAvailable: false,
    biometryType: BiometryType.none,
    isEnrolled: false,
  });
  const [isBiometricEnabled, setIsBiometricEnabled] = useState(false);
  const initializationCompleteRef = useRef(false);
  
  // Determine actual platform for WebAuthn rpId handling
  const getPlatformInfo = useCallback(() => {
    const isNativePlatform = Capacitor.isNativePlatform();
    const platform = Capacitor.getPlatform();
    return {
      isNativePlatform,
      platform,
      isNativeIOS: isNativePlatform && platform === 'ios',
      isNativeAndroid: isNativePlatform && platform === 'android',
      isBrowserIOS: !isNativePlatform && isIOS,
      isBrowserAndroid: !isNativePlatform && isAndroid,
      isMobileBrowser: !isNativePlatform && (isIOS || isAndroid),
      isDesktopBrowser: !isNativePlatform && !isIOS && !isAndroid,
    };
  }, [isIOS, isAndroid]);

  // Check biometric capabilities on mount
  useEffect(() => {
    checkBiometricCapabilities();
    checkBiometricEnabled();
  }, []);

  const checkBiometricCapabilities = useCallback(async () => {
    const platformInfo = getPlatformInfo();
    
    console.log('[BiometricAuth] Checking capabilities with platform info:', {
      ...platformInfo,
      hostname: window.location.hostname,
      protocol: window.location.protocol,
    });
    
    try {
      // For native apps, use Capacitor BiometricAuth
      if (platformInfo.isNativePlatform) {
        console.log('[BiometricAuth] Checking native biometric on', platformInfo.platform);
        
        try {
          const result = await BiometricAuth.checkBiometry();
          console.log('[BiometricAuth] Native biometric check result:', result);
          
          setCapabilities({
            isAvailable: result.isAvailable,
            biometryType: result.biometryType,
            isEnrolled: result.isAvailable,
          });
          
          if (!result.isAvailable && result.reason) {
            console.warn('[BiometricAuth] Native biometric unavailable:', result.reason);
          }
          
          secureLog.log('Native biometric capabilities:', {
            platform: platformInfo.platform,
            available: result.isAvailable,
            type: result.biometryType,
            reason: result.reason
          });
        } catch (nativeError: any) {
          console.error('[BiometricAuth] Native biometric check failed:', nativeError);
          
          // iOS-specific fallback: Try to detect Face ID capability from device info
          if (platformInfo.isNativeIOS) {
            console.log('[BiometricAuth] iOS fallback - checking device info');
            try {
              const deviceInfo = await Device.getInfo();
              // Most modern iPhones support Face ID or Touch ID
              const isFaceIDDevice = deviceInfo.model?.includes('iPhone') && 
                parseFloat(deviceInfo.osVersion || '0') >= 11;
              
              if (isFaceIDDevice) {
                setCapabilities({
                  isAvailable: true,
                  biometryType: BiometryType.faceId,
                  isEnrolled: true,
                });
                console.log('[BiometricAuth] iOS fallback succeeded - Face ID assumed');
                return;
              }
            } catch (fallbackError) {
              console.error('[BiometricAuth] iOS fallback failed:', fallbackError);
            }
          }
          
          setCapabilities({
            isAvailable: false,
            biometryType: BiometryType.none,
            isEnrolled: false,
          });
        }
        return;
      }

      // For browsers, check WebAuthn support (platform authenticator)
      console.log('[BiometricAuth] Checking browser capabilities...');
      console.log('[BiometricAuth] Protocol:', window.location.protocol);
      console.log('[BiometricAuth] User Agent:', navigator.userAgent);
      console.log('[BiometricAuth] Mobile browser:', platformInfo.isMobileBrowser);
      
      // Check if HTTPS (required for WebAuthn on production)
      const isSecureContext = window.isSecureContext;
      console.log('[BiometricAuth] Secure context:', isSecureContext);
      
      if (!window.PublicKeyCredential) {
        console.log('[BiometricAuth] WebAuthn not supported in this browser');
        setCapabilities({
          isAvailable: false,
          biometryType: BiometryType.none,
          isEnrolled: false,
        });
        return;
      }
      
      console.log('[BiometricAuth] WebAuthn API available, checking platform authenticator...');
      
      // iOS Safari specific handling
      if (platformInfo.isBrowserIOS) {
        console.log('[BiometricAuth] iOS Safari detected - checking Touch ID / Face ID via WebAuthn');
      }
      
      const available = await PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable();
      console.log('[BiometricAuth] Platform authenticator available:', available);
      
      if (available) {
        // Determine biometry type based on platform
        let biometryType = BiometryType.fingerprintAuthentication;
        
        if (platformInfo.isBrowserIOS) {
          biometryType = BiometryType.faceId; // Most modern iOS devices have Face ID
        } else if (isMacSafari) {
          biometryType = BiometryType.touchId;
        }
        
        setCapabilities({
          isAvailable: true,
          biometryType,
          isEnrolled: true,
        });
        console.log('[BiometricAuth] Browser biometric (WebAuthn) available:', {
          type: biometryType,
          platform: platformInfo.isMobileBrowser ? 'mobile-browser' : 'desktop-browser'
        });
      } else {
        console.log('[BiometricAuth] Platform authenticator not available - device may not have biometric hardware or it may not be enrolled');
        setCapabilities({
          isAvailable: false,
          biometryType: BiometryType.none,
          isEnrolled: false,
        });
      }
    } catch (error) {
      console.error('[BiometricAuth] Error checking biometric capabilities:', error);
      secureLog.error('Error checking biometric capabilities:', error);
      setCapabilities({
        isAvailable: false,
        biometryType: BiometryType.none,
        isEnrolled: false,
      });
    }
  }, [getPlatformInfo, isMacSafari]);

  const checkBiometricEnabled = useCallback(async () => {
    try {
      // Multi-layer check: IndexedDB first, then localStorage, then database
      let value: string | null = null;

      if (isNative) {
        const result = await Preferences.get({ key: BIOMETRIC_ENABLED_KEY });
        value = result.value;
      } else {
        // Check IndexedDB first (most persistent)
        const enabled = await PersistentBiometricStorage.isBiometricEnabled();
        if (enabled) {
          value = 'true';
        } else {
          // Fallback to localStorage
          value = localStorage.getItem(BIOMETRIC_ENABLED_KEY);
        }
        
        // CRITICAL FIX: Check if WebAuthn credential exists - this means biometric is enrolled
        // Even if biometric_enabled flag is not set, having a credential means user enrolled
        if (value !== 'true') {
          const hasWebauthnCredential = localStorage.getItem('webauthn_credential_id');
          if (hasWebauthnCredential) {
            console.log('[BiometricAuth] WebAuthn credential found, setting biometric enabled');
            value = 'true';
            // Also set the flag for consistency
            localStorage.setItem(BIOMETRIC_ENABLED_KEY, 'true');
          }
        }
        
        // If still no value, check device fingerprint against database
        if (value !== 'true') {
          const fingerprint = await DeviceFingerprint.getOrCreate();
          const { data, error } = await supabase
            .from('biometric_devices')
            .select('id')
            .eq('device_fingerprint', fingerprint)
            .limit(1);
          
          if (!error && data && data.length > 0) {
            // Device is enrolled via fingerprint match - restore local state
            secureLog.log('Device recognized by fingerprint, restoring biometric state');
            value = 'true';
            localStorage.setItem(BIOMETRIC_ENABLED_KEY, 'true');
          }
        }
      }

      setIsBiometricEnabled(value === 'true');
    } catch (error) {
      secureLog.error('Error checking biometric enabled status:', error);
    }
  }, [isNative]);

  const authenticate = useCallback(async (reason?: string): Promise<boolean> => {
    const platformInfo = getPlatformInfo();
    
    console.log('[BiometricAuth] Authentication requested:', {
      reason,
      isAvailable: capabilities.isAvailable,
      ...platformInfo
    });
    
    if (!capabilities.isAvailable) {
      secureLog.warn('Biometric authentication not available');
      console.warn('[BiometricAuth] Biometric not available for authentication');
      return false;
    }

    try {
      // For native apps, use Capacitor BiometricAuth
      if (platformInfo.isNativePlatform) {
        console.log('[BiometricAuth] Starting native authentication on', platformInfo.platform);
        
        const config = platformInfo.isNativeIOS 
          ? { ...NATIVE_BIOMETRIC_CONFIG.ios, reason: reason || NATIVE_BIOMETRIC_CONFIG.ios.reason }
          : { ...NATIVE_BIOMETRIC_CONFIG.android, reason: reason || NATIVE_BIOMETRIC_CONFIG.android.reason };
        
        try {
          // iOS-specific: Add timeout to detect hanging biometric prompts
          if (platformInfo.isNativeIOS) {
            console.log('[BiometricAuth] iOS: Starting Face ID/Touch ID with 30s timeout...');
            
            const authPromise = BiometricAuth.authenticate(config);
            const timeoutPromise = new Promise<never>((_, reject) => 
              setTimeout(() => reject(new Error('iOS_AUTH_TIMEOUT')), 30000)
            );
            
            try {
              await Promise.race([authPromise, timeoutPromise]);
              console.log('[BiometricAuth] iOS: Authentication completed successfully');
              secureLog.log('Native biometric authentication successful', { platform: platformInfo.platform });
              return true;
            } catch (timeoutError: any) {
              if (timeoutError?.message === 'iOS_AUTH_TIMEOUT') {
                console.error('[BiometricAuth] iOS: Authentication timed out after 30s');
                throw new Error('Face ID/Touch ID is taking too long. Please try again.');
              }
              throw timeoutError;
            }
          } else {
            // Android - no timeout wrapper needed
            await BiometricAuth.authenticate(config);
            console.log('[BiometricAuth] Native authentication successful');
            secureLog.log('Native biometric authentication successful', { platform: platformInfo.platform });
            return true;
          }
        } catch (nativeAuthError: any) {
          console.error('[BiometricAuth] Native authentication error:', {
            code: nativeAuthError?.code,
            message: nativeAuthError?.message,
            name: nativeAuthError?.name,
          });
          
          // Handle specific iOS errors
          if (platformInfo.isNativeIOS) {
            if (nativeAuthError?.code === 'userCancel' || 
                nativeAuthError?.code === -2 || 
                nativeAuthError?.message?.includes('cancel')) {
              console.log('[BiometricAuth] iOS user cancelled');
              return false;
            }
            
            // iOS may need passcode fallback
            if (nativeAuthError?.code === 'biometryLockout') {
              console.log('[BiometricAuth] iOS biometry locked out - needs passcode');
              throw new Error('Biometric locked. Please use your passcode instead.');
            }
          }
          
          // Handle Android errors
          if (platformInfo.isNativeAndroid) {
            if (nativeAuthError?.code === 'userCancel' || 
                nativeAuthError?.message?.includes('cancel')) {
              console.log('[BiometricAuth] Android user cancelled');
              return false;
            }
          }
          
          throw nativeAuthError;
        }
      }

      // For browsers, use WebAuthn
      console.log('[BiometricAuth] Starting WebAuthn browser authentication');
      
      // Check for iframe blocking (Windows Hello may be blocked in iframes)
      const inIframe = (() => { try { return window.self !== window.top; } catch { return true; } })();
      const policy: any = (document as any).permissionsPolicy || (document as any).featurePolicy;
      const getCredentialAllowed = policy?.allowsFeature ? policy.allowsFeature('publickey-credentials-get') !== false : true;
      
      if (inIframe && !getCredentialAllowed) {
        console.warn('[BiometricAuth] WebAuthn blocked in iframe - suggest opening in new tab');
        // Try to open in new tab
        const newWin = window.open(window.location.href, '_blank', 'noopener');
        if (newWin) {
          throw new Error('Biometric blocked in preview. A new tab has been opened - please continue there.');
        } else {
          throw new Error('Biometric blocked in preview. Please open the app in a new browser tab.');
        }
      }
      
      const prefix = getPlatformLogPrefix();
      const credentialId = localStorage.getItem('webauthn_credential_id');
      if (!credentialId) {
        console.warn(`${prefix} No WebAuthn credential found in localStorage`);
        secureLog.warn('No WebAuthn credential found');
        return false;
      }

      const challenge = crypto.getRandomValues(new Uint8Array(32));
      
      // CRITICAL FIX: Use stored rpId for consistency, fallback to current hostname
      // This prevents Windows Hello failures when rpId doesn't match enrollment
      const storedRpId = PersistentBiometricStorage.getStoredRpId();
      const hostname = window.location.hostname;
      let rpId: string;
      
      if (storedRpId && storedRpId === hostname) {
        // Ideal case: stored rpId matches current domain
        rpId = storedRpId;
      } else if (storedRpId && storedRpId !== hostname) {
        // rpId mismatch - this will likely fail on Windows Hello
        console.warn(`${prefix} rpId MISMATCH! Stored: "${storedRpId}", Current: "${hostname}". Windows Hello may fail.`);
        // Try with stored rpId first (what was used during enrollment)
        rpId = storedRpId;
      } else if (hostname === 'localhost') {
        rpId = 'localhost';
      } else {
        rpId = hostname;
      }
      
      console.log(`${prefix} Using rpId: "${rpId}", hostname: "${hostname}", stored: "${storedRpId}"`);

      // Detect Edge browser on Windows for extended timeout
      const isEdge = /Edg\//i.test(navigator.userAgent);
      const isWindowsEdge = isEdge && /Windows/i.test(navigator.userAgent);
      const isAndroidChrome = /Android.*Chrome/i.test(navigator.userAgent);
      
      // Android Chrome and Windows Hello need longer timeouts
      const timeout = isWindowsEdge ? 180000 : (isAndroidChrome ? 120000 : 60000);

      const publicKeyCredentialRequestOptions: PublicKeyCredentialRequestOptions = {
        challenge,
        rpId,
        allowCredentials: [{
          id: Uint8Array.from(atob(credentialId), c => c.charCodeAt(0)),
          type: 'public-key',
          // Android needs 'hybrid' for credential manager, Windows uses 'internal'
          transports: isAndroidChrome 
            ? ['internal', 'hybrid'] 
            : ['internal', 'hybrid', 'usb', 'ble', 'nfc'],
        }],
        userVerification: 'required',
        timeout,
      };

      console.log('[BiometricAuth] Requesting WebAuthn credential with options:', {
        rpId,
        credentialIdLength: credentialId.length,
        timeout,
        isAndroidChrome,
        isWindowsEdge,
      });
      
      const credential = await navigator.credentials.get({
        publicKey: publicKeyCredentialRequestOptions,
      });

      if (credential) {
        console.log('[BiometricAuth] Browser WebAuthn authentication successful');
        secureLog.log('Browser biometric authentication successful');
        return true;
      }
      
      console.warn('[BiometricAuth] No credential returned');
      return false;
    } catch (error: any) {
      // Handle user cancellation gracefully - it's not an error
      const isUserCancel = 
        error?.code === 'userCancel' || 
        error?.name === 'NotAllowedError' || 
        error?.name === 'AbortError' ||
        error?.message?.toLowerCase().includes('cancel') ||
        error?.message?.toLowerCase().includes('not allowed') ||
        error?.message?.toLowerCase().includes('abort');
        
      if (isUserCancel) {
        console.log('[BiometricAuth] Authentication cancelled by user');
        secureLog.log('Biometric authentication cancelled by user');
        return false;
      }
      
      console.error('[BiometricAuth] Authentication failed:', {
        name: error?.name,
        code: error?.code,
        message: error?.message,
      });
      secureLog.error('Biometric authentication failed:', error);
      return false;
    }
  }, [capabilities.isAvailable, getPlatformInfo]);

  /**
   * Save device information to database (with device fingerprint)
   */
  const saveDeviceInfo = useCallback(async (userId: string) => {
    try {
      // Generate device fingerprint
      const deviceFingerprint = await DeviceFingerprint.getOrCreate();
      
      // Generate or retrieve device ID
      let deviceId: string;
      if (isNative) {
        const storedId = await Preferences.get({ key: DEVICE_ID_KEY });
        if (storedId.value) {
          deviceId = storedId.value;
        } else {
          const deviceInfo = await Device.getId();
          deviceId = deviceInfo.identifier;
          await Preferences.set({ key: DEVICE_ID_KEY, value: deviceId });
        }
      } else {
        const storedId = localStorage.getItem(DEVICE_ID_KEY);
        if (storedId) {
          deviceId = storedId;
        } else {
          deviceId = crypto.randomUUID();
          localStorage.setItem(DEVICE_ID_KEY, deviceId);
        }
      }

      // Get device info
      let deviceName = 'Unknown Device';
      let platform = 'unknown';
      let browserType = '';
      
      if (isNative) {
        const info = await Device.getInfo();
        platform = info.platform;
        deviceName = `${info.manufacturer || ''} ${info.model || ''}`.trim() || 'Mobile Device';
      } else {
        const userAgent = navigator.userAgent;
        
        // Detect browser type
        if (userAgent.includes('Chrome')) browserType = 'Chrome';
        else if (userAgent.includes('Safari') && !userAgent.includes('Chrome')) browserType = 'Safari';
        else if (userAgent.includes('Firefox')) browserType = 'Firefox';
        else if (userAgent.includes('Edge')) browserType = 'Edge';
        else browserType = 'Browser';
        
        // Detect platform and device - prioritize mobile detection
        if (userAgent.includes('iPhone')) {
          platform = 'ios';
          deviceName = `iOS/${browserType}`;
        } else if (userAgent.includes('iPad')) {
          platform = 'ios';
          deviceName = `iPad/${browserType}`;
        } else if (userAgent.includes('Android')) {
          platform = 'android';
          deviceName = `Android/${browserType}`;
        } else if (userAgent.includes('Mac')) {
          platform = 'web';
          deviceName = `Mac/${browserType}`;
        } else if (userAgent.includes('Windows')) {
          platform = 'web';
          deviceName = `Windows/${browserType}`;
        } else if (userAgent.includes('Linux')) {
          platform = 'web';
          deviceName = `Linux/${browserType}`;
        } else {
          platform = 'web';
          deviceName = `Desktop/${browserType}`;
        }
      }

      // Determine biometric type
      let biometricType = 'fingerprint';
      if (isNative) {
        switch (capabilities.biometryType) {
          case BiometryType.faceId:
          case BiometryType.faceAuthentication:
            biometricType = 'face';
            break;
          case BiometryType.irisAuthentication:
            biometricType = 'iris';
            break;
          default:
            biometricType = 'fingerprint';
        }
      } else {
        // For browsers, always default to fingerprint since we can't detect the actual type
        // The actual biometric type will be determined by the device hardware
        biometricType = 'fingerprint';
      }

      // Upsert device info with fingerprint
      const { error } = await supabase
        .from('biometric_devices' as any)
        .upsert({
          user_id: userId,
          device_identifier: deviceId,
          device_name: deviceName,
          device_type: deviceType,
          biometric_type: biometricType,
          platform: platform,
          browser: navigator.userAgent,
          device_fingerprint: deviceFingerprint,
          last_used_at: new Date().toISOString(),
          enabled_at: new Date().toISOString(),
        }, {
          onConflict: 'user_id,device_identifier',
        });

      if (error) {
        secureLog.error('Error saving device info:', error);
      } else {
        secureLog.log('Device info saved successfully');
      }
    } catch (error) {
      secureLog.error('Error in saveDeviceInfo:', error);
    }
  }, [isNative, deviceType, capabilities.biometryType]);

  /**
   * Update device last used timestamp
   */
  const updateDeviceLastUsed = useCallback(async (userId: string) => {
    try {
      let deviceId: string | null = null;
      
      if (isNative) {
        const result = await Preferences.get({ key: DEVICE_ID_KEY });
        deviceId = result.value;
      } else {
        deviceId = localStorage.getItem(DEVICE_ID_KEY);
      }

      if (!deviceId) return;

      const { error } = await supabase
        .from('biometric_devices' as any)
        .update({ last_used_at: new Date().toISOString() })
        .eq('user_id', userId)
        .eq('device_identifier', deviceId);

      if (error) {
        secureLog.error('Error updating device last used:', error);
      }
    } catch (error) {
      secureLog.error('Error in updateDeviceLastUsed:', error);
    }
  }, [isNative]);

  const saveCredentials = useCallback(async (email: string, password: string): Promise<boolean> => {
    if (!capabilities.isAvailable) {
      console.warn('[useBiometricAuth] Cannot save credentials: biometric not available');
      secureLog.warn('Cannot save credentials: biometric not available');
      return false;
    }

    console.debug('[useBiometricAuth] Starting saveCredentials for browser');
    try {
      // SECURITY FIX: Use device-specific random salt for key derivation
      const encoder = new TextEncoder();
      
      // Generate device-specific random salt (or retrieve if exists)
      let deviceSaltKey = 'biometric_device_salt';
      let deviceSalt: Uint8Array;
      
      if (isNative) {
        const storedSalt = await Preferences.get({ key: deviceSaltKey });
        if (storedSalt.value) {
          deviceSalt = new Uint8Array(JSON.parse(storedSalt.value));
        } else {
          deviceSalt = crypto.getRandomValues(new Uint8Array(32));
          await Preferences.set({ key: deviceSaltKey, value: JSON.stringify(Array.from(deviceSalt)) });
        }
      } else {
        const storedSalt = localStorage.getItem(deviceSaltKey);
        if (storedSalt) {
          deviceSalt = new Uint8Array(JSON.parse(storedSalt));
        } else {
          deviceSalt = crypto.getRandomValues(new Uint8Array(32));
          localStorage.setItem(deviceSaltKey, JSON.stringify(Array.from(deviceSalt)));
        }
      }
      
      // Get device identifier as additional key material
      const deviceId = isNative 
        ? (await Device.getId()).identifier 
        : (localStorage.getItem(DEVICE_ID_KEY) || crypto.randomUUID());
      
      // Derive key from device secret (not the password being encrypted)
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
          salt: deviceSalt.buffer as ArrayBuffer,
          iterations: 100000,
          hash: 'SHA-256'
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
      
      const credentialData = JSON.stringify({ 
        email,
        encrypted: btoa(String.fromCharCode(...combined))
      });

      // For native apps, use Capacitor Preferences
      if (isNative) {
        await Preferences.set({
          key: ENCRYPTED_CREDENTIALS_KEY,
          value: credentialData,
        });

        await Preferences.set({
          key: BIOMETRIC_ENABLED_KEY,
          value: 'true',
        });
      } else {
      // For browsers, use persistent storage (IndexedDB + localStorage)
        await PersistentBiometricStorage.saveCredentials(
          email,
          btoa(String.fromCharCode(...combined)),
          deviceId
        );

        // Register WebAuthn credential for browser biometric
        const challenge = crypto.getRandomValues(new Uint8Array(32));
        const userId = crypto.getRandomValues(new Uint8Array(16));
        
        // Handle rpId for localhost vs production - STORE IT for later consistency
        const rpId = window.location.hostname === 'localhost' 
          ? 'localhost' 
          : window.location.hostname;
        
        // CRITICAL: Store rpId for Windows Hello consistency
        storeCurrentRpId();
        
        // Detect Android Chrome for specific WebAuthn settings
        const isAndroidChrome = /Android.*Chrome/i.test(navigator.userAgent);
        const isWindowsEdge = /Edg\/.*Windows/i.test(navigator.userAgent) || (/Windows/i.test(navigator.userAgent) && /Edg\//i.test(navigator.userAgent));
        
        // Extended timeout for Windows Hello and Android
        const timeout = isWindowsEdge ? 180000 : (isAndroidChrome ? 120000 : 60000);

        const publicKeyCredentialCreationOptions: PublicKeyCredentialCreationOptions = {
          challenge,
          rp: {
            name: "Forecura Health Connect",
            id: rpId,
          },
          user: {
            id: userId,
            name: email,
            displayName: email,
          },
          pubKeyCredParams: [
            { alg: -257, type: "public-key" }, // RS256 first - better Android/Windows support
            { alg: -7, type: "public-key" },   // ES256
          ],
          authenticatorSelection: {
            authenticatorAttachment: "platform",
            userVerification: "required",
            residentKey: "preferred", // Critical for Android Chrome
            requireResidentKey: false,
          },
          timeout,
          attestation: "none"
        };

        // Detect iframe and permission policy blocks for WebAuthn
        const inIframe = (() => { try { return window.self !== window.top; } catch { return true; } })();
        const policy: any = (document as any).permissionsPolicy || (document as any).featurePolicy;
        const creationAllowed = policy?.allowsFeature ? (policy.allowsFeature('publickey-credentials-create') !== false && policy.allowsFeature('publickey-credentials-get') !== false) : true;
        if (inIframe && !creationAllowed) {
          const err: any = new Error('Biometric enrollment is blocked in embedded preview. Please open the app in a new tab and try again.');
          err.name = 'IframeBlockedError';
          throw err;
        }
        console.debug('[useBiometricAuth] Prompting user for WebAuthn credential creation');
        const credential = await navigator.credentials.create({
          publicKey: publicKeyCredentialCreationOptions,
        });

        if (credential) {
          console.debug('[useBiometricAuth] WebAuthn credential created successfully');
          // Store credential ID for future authentication (base64 encoded)
          const rawId = new Uint8Array((credential as any).rawId);
          const credentialId = btoa(String.fromCharCode(...rawId));
          localStorage.setItem('webauthn_credential_id', credentialId);
          secureLog.log('WebAuthn credential registered');
        } else {
          console.error('[useBiometricAuth] No credential returned from navigator.credentials.create');
          return false;
        }
      }

      setIsBiometricEnabled(true);
      secureLog.log('Credentials saved for biometric login');
      
      // Save device info to database
      try {
        const { data: { user } } = await supabase.auth.getUser();
        if (user) {
          await saveDeviceInfo(user.id);
        }
      } catch (error) {
        secureLog.error('Error saving device info after credential save:', error);
      }
      
      return true;
    } catch (error: any) {
      console.error('[useBiometricAuth] Error saving credentials:', error);
      secureLog.error('Error saving credentials:', error);
      
      // Re-throw the error so the caller can handle it with proper messaging
      throw error;
    }
  }, [isNative, capabilities.isAvailable, isNative, saveDeviceInfo]);

  const getCredentials = useCallback(async (): Promise<{ email: string; password: string } | null> => {
    const prefix = getPlatformLogPrefix();
    
    try {
      let value: string | null = null;

      // Get stored credentials based on platform
      if (isNative) {
        const result = await Preferences.get({ key: ENCRYPTED_CREDENTIALS_KEY });
        value = result.value;
        
        // iOS FALLBACK: Check NativeBiometricStorage if not found in primary storage
        if (!value) {
          console.log(`${prefix} Credentials not found in primary storage, checking NativeBiometricStorage...`);
          try {
            const { NativeBiometricStorage } = await import('@/services/nativeBiometricStorage');
            const nativeCreds = await NativeBiometricStorage.getCredentials();
            if (nativeCreds) {
              console.log(`${prefix} Found credentials in NativeBiometricStorage - using directly`);
              return nativeCreds;
            }
          } catch (fallbackError) {
            console.warn(`${prefix} NativeBiometricStorage fallback failed:`, fallbackError);
          }
        }
        
        if (!value) {
          console.error(`${prefix} MISSING: encrypted_credentials in native Preferences`);
          throw new Error('MissingCredentialsError: No encrypted credentials found');
        }
      } else {
        // CRITICAL FIX: Try PersistentBiometricStorage (IndexedDB) first for browsers
        const storedCreds = await PersistentBiometricStorage.getCredentials();
        if (storedCreds && storedCreds.email && storedCreds.encrypted) {
          console.log(`${prefix} Found credentials in IndexedDB`);
          value = JSON.stringify({ email: storedCreds.email, encrypted: storedCreds.encrypted });
        } else {
          // Fallback to localStorage
          value = localStorage.getItem(ENCRYPTED_CREDENTIALS_KEY);
        }
      }

      if (!value) {
        console.error(`${prefix} MISSING: No credentials found in IndexedDB or localStorage`);
        throw new Error('MissingCredentialsError: No encrypted credentials found');
      }

      const data = JSON.parse(value);
      const email = data.email;
      
      // SECURITY FIX: Decrypt credentials using device-specific key
      const encoder = new TextEncoder();
      const decoder = new TextDecoder();
      
      // Retrieve device-specific salt
      let deviceSaltKey = 'biometric_device_salt';
      let deviceSalt: Uint8Array;
      
      if (isNative) {
        const storedSalt = await Preferences.get({ key: deviceSaltKey });
        if (!storedSalt.value) {
          console.error(`${prefix} MISSING: biometric_device_salt in native Preferences`);
          secureLog.error('Device salt not found');
          throw new Error('MissingSaltError: Device salt not found - cannot decrypt credentials');
        }
        deviceSalt = new Uint8Array(JSON.parse(storedSalt.value));
      } else {
        const storedSalt = localStorage.getItem(deviceSaltKey);
        if (!storedSalt) {
          console.error(`${prefix} MISSING: biometric_device_salt in localStorage`);
          secureLog.error('Device salt not found');
          throw new Error('MissingSaltError: Device salt not found - cannot decrypt credentials');
        }
        deviceSalt = new Uint8Array(JSON.parse(storedSalt));
      }
      
      // Get device identifier
      const deviceId = isNative 
        ? (await Device.getId()).identifier 
        : (localStorage.getItem(DEVICE_ID_KEY) || '');
      
      if (!deviceId) {
        console.error(`${prefix} MISSING: biometric_device_id`);
        secureLog.error('Device ID not found');
        throw new Error('MissingDeviceIdError: Device ID not found');
      }
      
      // Regenerate the same encryption key using device secret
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
          salt: deviceSalt.buffer as ArrayBuffer,
          iterations: 100000,
          hash: 'SHA-256'
        },
        keyMaterial,
        { name: 'AES-GCM', length: 256 },
        false,
        ['decrypt']
      );
      
      // Decrypt the password
      const combined = new Uint8Array(
        atob(data.encrypted).split('').map(char => char.charCodeAt(0))
      );
      const iv = combined.slice(0, 12);
      const encrypted = combined.slice(12);
      
      const decrypted = await crypto.subtle.decrypt(
        { name: 'AES-GCM', iv },
        key,
        encrypted
      );
      
      console.log(`${prefix} Credentials decrypted successfully`);
      return {
        email,
        password: decoder.decode(decrypted)
      };
    } catch (error: any) {
      // Enhanced error logging with specific error types
      const errorType = error?.message?.includes('MissingCredentialsError') ? 'MissingCredentials' :
                       error?.message?.includes('MissingSaltError') ? 'MissingSalt' :
                       error?.message?.includes('MissingDeviceIdError') ? 'MissingDeviceId' : 'DecryptionError';
      
      console.error(`${prefix} getCredentials failed - ${errorType}:`, error?.message || error);
      secureLog.error('Error retrieving credentials:', error);
      
      // Re-throw with specific error type for better handling upstream
      throw new Error(`${errorType}: ${error?.message || 'Unknown error'}`);
    }
  }, [isNative]);

  /**
   * Pre-flight validation before triggering biometric prompt
   * Returns validation result so caller can handle appropriately
   */
  const validateBiometricCredentials = useCallback(async (): Promise<CredentialValidationResult> => {
    const prefix = getPlatformLogPrefix();
    console.log(`${prefix} Running pre-flight credential validation...`);
    
    const result = await validateCredentialsIntegrity();
    
    if (!result.isValid) {
      console.warn(`${prefix} Pre-flight validation FAILED:`, result.errors);
    } else {
      console.log(`${prefix} Pre-flight validation PASSED`);
    }
    
    return result;
  }, []);

  const loginWithBiometrics = useCallback(async (): Promise<{ email: string; password: string } | null> => {
    const prefix = getPlatformLogPrefix();
    const isNativePlatform = Capacitor.isNativePlatform();
    
    // CRITICAL FIX: Check for WebAuthn credential as fallback for isBiometricEnabled
    const hasWebauthnCredential = !isNativePlatform && localStorage.getItem('webauthn_credential_id');
    
    console.log(`${prefix} loginWithBiometrics called`, {
      isBiometricEnabled,
      hasWebauthnCredential: !!hasWebauthnCredential,
      isAvailable: capabilities.isAvailable,
    });
    
    // Allow login if isBiometricEnabled OR if WebAuthn credential exists (browser fallback)
    if (!isBiometricEnabled && !hasWebauthnCredential) {
      console.warn(`${prefix} Biometric login not enabled and no WebAuthn credential found`);
      secureLog.warn('Biometric login not enabled');
      return null;
    }
    
    if (!capabilities.isAvailable) {
      console.warn(`${prefix} Biometric not available on this device`);
      secureLog.warn('Biometric not available');
      return null;
    }

    // PRE-FLIGHT VALIDATION: Check all required credentials exist BEFORE triggering biometric prompt
    // This prevents the frustrating scenario where Windows Hello succeeds but credentials are missing
    console.log(`${prefix} Running pre-flight credential check...`);
    const validation = await validateBiometricCredentials();
    
    if (!validation.canAttemptLogin) {
      console.error(`${prefix} Pre-flight check FAILED - missing credentials:`, validation.errors);
      // Return null with specific error - caller should prompt for re-enrollment
      throw new Error(`PreFlightValidationFailed: ${validation.errors.join(', ')}`);
    }
    
    console.log(`${prefix} Pre-flight check PASSED - proceeding with biometric prompt`);

    try {
      // Authenticate with biometrics (Windows Hello / Touch ID / Face ID)
      console.log(`${prefix} Triggering biometric authentication...`);
      const authenticated = await authenticate('Log in to Forecura Health Connect');
      
      console.log(`${prefix} Authentication result:`, authenticated);
      
      if (!authenticated) {
        console.log(`${prefix} Authentication failed or cancelled`);
        return null;
      }

      // Retrieve encrypted credentials
      console.log(`${prefix} Retrieving stored credentials...`);
      const credentials = await getCredentials();
      
      console.log(`${prefix} Credentials retrieved successfully`);
      
      // Update device last used timestamp
      try {
        const { data: { user } } = await supabase.auth.getUser();
        if (user) {
          await updateDeviceLastUsed(user.id);
        }
      } catch (error) {
        secureLog.error('Error updating device last used:', error);
      }
      
      return credentials;
    } catch (error: any) {
      console.error(`${prefix} Error during biometric login:`, error);
      secureLog.error('Error during biometric login:', error);
      
      // Re-throw to let caller handle specific error types
      throw error;
    }
  }, [isBiometricEnabled, capabilities.isAvailable, authenticate, getCredentials, updateDeviceLastUsed, validateBiometricCredentials]);

  const disableBiometric = useCallback(async (): Promise<boolean> => {
    try {
      // Remove device from database
      try {
        const { data: { user } } = await supabase.auth.getUser();
        if (user) {
          let deviceId: string | null = null;
          
          if (isNative) {
            const result = await Preferences.get({ key: DEVICE_ID_KEY });
            deviceId = result.value;
          } else {
            deviceId = localStorage.getItem(DEVICE_ID_KEY);
          }

          if (deviceId) {
            await supabase
              .from('biometric_devices' as any)
              .delete()
              .eq('user_id', user.id)
              .eq('device_id', deviceId);
          }
        }
      } catch (error) {
        secureLog.error('Error removing device from database:', error);
      }
      
      if (isNative) {
        await Preferences.remove({ key: ENCRYPTED_CREDENTIALS_KEY });
        await Preferences.set({
          key: BIOMETRIC_ENABLED_KEY,
          value: 'false',
        });
      } else {
        localStorage.removeItem(ENCRYPTED_CREDENTIALS_KEY);
        localStorage.setItem(BIOMETRIC_ENABLED_KEY, 'false');
        localStorage.removeItem('webauthn_credential_id');
      }

      setIsBiometricEnabled(false);
      secureLog.log('Biometric authentication disabled');
      return true;
    } catch (error) {
      secureLog.error('Error disabling biometric:', error);
      return false;
    }
  }, [isNative]);

  const getBiometricTypeName = useCallback((): string => {
    // For native apps
    if (isNative) {
      switch (capabilities.biometryType) {
        case BiometryType.touchId:
          return 'Touch ID';
        case BiometryType.faceId:
          return 'Face ID';
        case BiometryType.fingerprintAuthentication:
          return isAndroid ? 'Fingerprint' : 'Touch ID';
        case BiometryType.faceAuthentication:
          return 'Face Recognition';
        case BiometryType.irisAuthentication:
          return 'Iris Recognition';
        default:
          return 'Biometric';
      }
    }
    
    // For browsers, detect platform with more specificity
    const userAgent = navigator.userAgent.toLowerCase();
    if (userAgent.includes('windows')) {
      return 'Windows Hello';
    } else if (userAgent.includes('mac') && !userAgent.includes('iphone') && !userAgent.includes('ipad')) {
      return 'Touch ID';
    } else if (userAgent.includes('iphone') || userAgent.includes('ipad')) {
      // Modern iPhones (X and later) have Face ID, older have Touch ID
      return 'Face ID / Touch ID';
    } else if (userAgent.includes('android')) {
      return 'Fingerprint';
    }
    return 'Biometric';
  }, [capabilities.biometryType, isNative, isAndroid]);

  return {
    capabilities,
    isBiometricEnabled,
    authenticate,
    saveCredentials,
    getCredentials,
    loginWithBiometrics,
    disableBiometric,
    getBiometricTypeName,
    checkBiometricEnabled,
    validateBiometricCredentials,
  };
};
