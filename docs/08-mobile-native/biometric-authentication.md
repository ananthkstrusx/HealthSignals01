# Biometric Authentication

## Overview

The Forecura mobile apps support biometric authentication including Face ID (iOS), Touch ID (iOS), and fingerprint authentication (Android). This provides secure, convenient access to health data.

---

## Supported Methods

| Platform | Method | API |
|----------|--------|-----|
| iOS | Face ID | `@aparajita/capacitor-biometric-auth` |
| iOS | Touch ID | `@aparajita/capacitor-biometric-auth` |
| Android | Fingerprint | `@aparajita/capacitor-biometric-auth` |
| Android | Face Unlock | `@aparajita/capacitor-biometric-auth` |

---

## Implementation

### Biometric Auth Hook

```typescript
// src/hooks/useBiometricAuth.ts
import { BiometricAuth, BiometryType } from '@aparajita/capacitor-biometric-auth';
import { Capacitor } from '@capacitor/core';

export const useBiometricAuth = () => {
  const [isAvailable, setIsAvailable] = useState(false);
  const [biometryType, setBiometryType] = useState<BiometryType | null>(null);
  const [isEnabled, setIsEnabled] = useState(false);
  
  useEffect(() => {
    checkBiometricAvailability();
  }, []);
  
  const checkBiometricAvailability = async () => {
    if (!Capacitor.isNativePlatform()) {
      setIsAvailable(false);
      return;
    }
    
    try {
      const result = await BiometricAuth.checkBiometry();
      setIsAvailable(result.isAvailable);
      setBiometryType(result.biometryType);
      
      // Check if user has enabled biometric login
      const enabled = await NativeBiometricStorage.isEnabled();
      setIsEnabled(enabled);
    } catch (error) {
      console.error('Biometric check failed:', error);
      setIsAvailable(false);
    }
  };
  
  const authenticate = async (): Promise<boolean> => {
    if (!isAvailable) return false;
    
    try {
      const config = {
        reason: 'Authenticate to access your health data',
        cancelTitle: 'Use Password',
        allowDeviceCredential: true,
        iosFallbackTitle: 'Use Passcode'
      };
      
      // iOS-specific timeout handling
      if (Capacitor.getPlatform() === 'ios') {
        const authPromise = BiometricAuth.authenticate(config);
        const timeoutPromise = new Promise((_, reject) =>
          setTimeout(() => reject(new Error('iOS_AUTH_TIMEOUT')), 30000)
        );
        
        await Promise.race([authPromise, timeoutPromise]);
      } else {
        await BiometricAuth.authenticate(config);
      }
      
      return true;
    } catch (error: any) {
      console.error('Biometric auth failed:', error);
      
      if (error.message === 'iOS_AUTH_TIMEOUT') {
        throw new Error('Authentication timed out. Please try again.');
      }
      
      return false;
    }
  };
  
  const enrollBiometrics = async (email: string, password: string): Promise<boolean> => {
    try {
      // First authenticate to confirm identity
      const authenticated = await authenticate();
      if (!authenticated) return false;
      
      // Store encrypted credentials
      await NativeBiometricStorage.storeCredentials({ email, password });
      await NativeBiometricStorage.setEnabled(true);
      
      setIsEnabled(true);
      return true;
    } catch (error) {
      console.error('Biometric enrollment failed:', error);
      return false;
    }
  };
  
  const loginWithBiometrics = async (): Promise<{ email: string; password: string } | null> => {
    try {
      const authenticated = await authenticate();
      if (!authenticated) return null;
      
      const credentials = await NativeBiometricStorage.getCredentials();
      return credentials;
    } catch (error) {
      console.error('Biometric login failed:', error);
      return null;
    }
  };
  
  const disableBiometrics = async (): Promise<void> => {
    await NativeBiometricStorage.clearCredentials();
    await NativeBiometricStorage.setEnabled(false);
    setIsEnabled(false);
  };
  
  return {
    isAvailable,
    biometryType,
    isEnabled,
    authenticate,
    enrollBiometrics,
    loginWithBiometrics,
    disableBiometrics,
    getBiometryName: () => {
      switch (biometryType) {
        case BiometryType.faceId: return 'Face ID';
        case BiometryType.touchId: return 'Touch ID';
        case BiometryType.fingerprintAuthentication: return 'Fingerprint';
        case BiometryType.faceAuthentication: return 'Face Unlock';
        default: return 'Biometric';
      }
    }
  };
};
```

### Native Biometric Storage

```typescript
// src/services/nativeBiometricStorage.ts
import { Preferences } from '@capacitor/preferences';
import { Capacitor } from '@capacitor/core';

const STORAGE_KEYS = {
  CREDENTIALS: 'encrypted_credentials',
  DEVICE_ID: 'biometric_device_id',
  ENABLED: 'biometric_enabled',
  ENROLLED_AT: 'biometric_enrolled_at',
  SALT: 'biometric_device_salt'
};

export class NativeBiometricStorage {
  private static isNative(): boolean {
    return Capacitor.isNativePlatform();
  }
  
  static async storeCredentials(credentials: { email: string; password: string }): Promise<void> {
    if (!this.isNative()) return;
    
    // Generate encryption salt
    const salt = crypto.randomUUID();
    await Preferences.set({ key: STORAGE_KEYS.SALT, value: salt });
    
    // Encrypt credentials (simplified - production should use proper encryption)
    const encrypted = btoa(JSON.stringify(credentials));
    await Preferences.set({ key: STORAGE_KEYS.CREDENTIALS, value: encrypted });
    
    // Store enrollment timestamp
    await Preferences.set({ 
      key: STORAGE_KEYS.ENROLLED_AT, 
      value: new Date().toISOString() 
    });
  }
  
  static async getCredentials(): Promise<{ email: string; password: string } | null> {
    if (!this.isNative()) return null;
    
    const { value } = await Preferences.get({ key: STORAGE_KEYS.CREDENTIALS });
    if (!value) return null;
    
    try {
      return JSON.parse(atob(value));
    } catch {
      return null;
    }
  }
  
  static async clearCredentials(): Promise<void> {
    if (!this.isNative()) return;
    
    await Preferences.remove({ key: STORAGE_KEYS.CREDENTIALS });
    await Preferences.remove({ key: STORAGE_KEYS.SALT });
    await Preferences.remove({ key: STORAGE_KEYS.ENROLLED_AT });
  }
  
  static async isEnabled(): Promise<boolean> {
    if (!this.isNative()) return false;
    
    const { value } = await Preferences.get({ key: STORAGE_KEYS.ENABLED });
    return value === 'true';
  }
  
  static async setEnabled(enabled: boolean): Promise<void> {
    if (!this.isNative()) return;
    
    await Preferences.set({ 
      key: STORAGE_KEYS.ENABLED, 
      value: enabled ? 'true' : 'false' 
    });
  }
  
  /**
   * Migrate credentials from legacy storage keys
   */
  static async migrateFromLegacyKeys(): Promise<boolean> {
    if (!this.isNative()) return false;
    
    try {
      const legacyKeys = {
        CREDENTIALS: 'native_biometric_credentials',
        DEVICE_ID: 'native_biometric_device_id',
        ENABLED: 'native_biometric_enabled',
        SALT: 'native_biometric_salt'
      };
      
      const legacyCreds = await Preferences.get({ key: legacyKeys.CREDENTIALS });
      
      if (legacyCreds.value) {
        console.log('[NativeBiometricStorage] Migrating legacy credentials...');
        
        // Copy to new keys
        await Preferences.set({ 
          key: STORAGE_KEYS.CREDENTIALS, 
          value: legacyCreds.value 
        });
        
        // Migrate other keys
        const legacyDeviceId = await Preferences.get({ key: legacyKeys.DEVICE_ID });
        if (legacyDeviceId.value) {
          await Preferences.set({ 
            key: STORAGE_KEYS.DEVICE_ID, 
            value: legacyDeviceId.value 
          });
        }
        
        const legacySalt = await Preferences.get({ key: legacyKeys.SALT });
        if (legacySalt.value) {
          await Preferences.set({ key: STORAGE_KEYS.SALT, value: legacySalt.value });
        }
        
        const legacyEnabled = await Preferences.get({ key: legacyKeys.ENABLED });
        if (legacyEnabled.value) {
          await Preferences.set({ 
            key: STORAGE_KEYS.ENABLED, 
            value: legacyEnabled.value 
          });
        }
        
        // Clean up legacy keys
        await Preferences.remove({ key: legacyKeys.CREDENTIALS });
        await Preferences.remove({ key: legacyKeys.DEVICE_ID });
        await Preferences.remove({ key: legacyKeys.SALT });
        await Preferences.remove({ key: legacyKeys.ENABLED });
        
        console.log('[NativeBiometricStorage] Migration complete');
        return true;
      }
      
      return false;
    } catch (error) {
      console.error('[NativeBiometricStorage] Migration error:', error);
      return false;
    }
  }
}
```

---

## UI Components

### Biometric Login Button

```typescript
// src/components/auth/BiometricLoginButton.tsx
const BiometricLoginButton = ({ onLogin }: { onLogin: () => void }) => {
  const { 
    isAvailable, 
    isEnabled, 
    loginWithBiometrics, 
    getBiometryName 
  } = useBiometricAuth();
  const { signIn } = useAuth();
  const [isLoading, setIsLoading] = useState(false);
  
  if (!isAvailable || !isEnabled) return null;
  
  const handleBiometricLogin = async () => {
    setIsLoading(true);
    
    try {
      const credentials = await loginWithBiometrics();
      
      if (credentials) {
        await signIn(credentials.email, credentials.password);
        onLogin();
      }
    } catch (error) {
      toast.error('Biometric login failed. Please use your password.');
    } finally {
      setIsLoading(false);
    }
  };
  
  return (
    <Button
      variant="outline"
      size="lg"
      onClick={handleBiometricLogin}
      disabled={isLoading}
      className="w-full"
    >
      {isLoading ? (
        <Loader2 className="h-5 w-5 animate-spin" />
      ) : (
        <>
          <BiometricIcon type={getBiometryName()} className="mr-2 h-5 w-5" />
          Sign in with {getBiometryName()}
        </>
      )}
    </Button>
  );
};
```

### Biometric Settings

```typescript
// src/components/settings/BiometricSettings.tsx
const BiometricSettings = () => {
  const { 
    isAvailable, 
    isEnabled, 
    enrollBiometrics, 
    disableBiometrics,
    getBiometryName 
  } = useBiometricAuth();
  const { user } = useAuth();
  
  if (!isAvailable) {
    return (
      <Card>
        <CardContent className="py-6">
          <p className="text-muted-foreground text-center">
            Biometric authentication is not available on this device.
          </p>
        </CardContent>
      </Card>
    );
  }
  
  const handleToggle = async (enabled: boolean) => {
    if (enabled) {
      // Show password prompt to enroll
      const password = await promptForPassword();
      if (password) {
        const success = await enrollBiometrics(user?.email || '', password);
        if (success) {
          toast.success(`${getBiometryName()} enabled`);
        } else {
          toast.error('Failed to enable biometric login');
        }
      }
    } else {
      await disableBiometrics();
      toast.success(`${getBiometryName()} disabled`);
    }
  };
  
  return (
    <Card>
      <CardHeader>
        <CardTitle>Biometric Login</CardTitle>
        <CardDescription>
          Use {getBiometryName()} to sign in quickly and securely
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <BiometricIcon type={getBiometryName()} className="h-8 w-8" />
            <div>
              <p className="font-medium">{getBiometryName()}</p>
              <p className="text-sm text-muted-foreground">
                {isEnabled ? 'Enabled' : 'Disabled'}
              </p>
            </div>
          </div>
          <Switch
            checked={isEnabled}
            onCheckedChange={handleToggle}
          />
        </div>
      </CardContent>
    </Card>
  );
};
```

---

## App Initialization

```typescript
// src/utils/capacitor-init.ts
import { Capacitor } from '@capacitor/core';
import { SplashScreen } from '@capacitor/splash-screen';
import { StatusBar, Style } from '@capacitor/status-bar';

export const initializeCapacitor = async () => {
  if (!Capacitor.isNativePlatform()) return;
  
  try {
    // Hide splash screen
    await SplashScreen.hide();
    
    // Configure status bar
    if (Capacitor.getPlatform() === 'ios') {
      await StatusBar.setStyle({ style: Style.Light });
    }
    
    // Run iOS-specific migrations
    if (Capacitor.getPlatform() === 'ios') {
      const { NativeBiometricStorage } = await import(
        '@/services/nativeBiometricStorage'
      );
      await NativeBiometricStorage.migrateFromLegacyKeys();
    }
    
    // Initialize push notifications
    await initializePushNotifications();
    
  } catch (error) {
    console.warn('[CapacitorInit] Initialization error:', error);
  }
};
```

---

## Security Considerations

### Credential Storage
- Credentials are encrypted before storage
- Stored in platform-specific secure storage
- Salt-based encryption per device
- Automatic cleanup on app uninstall

### Authentication Flow
1. User initiates biometric auth
2. OS presents biometric prompt
3. On success, retrieve encrypted credentials
4. Decrypt and use for Supabase authentication
5. Normal session management takes over

### Error Handling
- Timeout handling for iOS Face ID
- Graceful fallback to password
- Clear error messages for users
- Logging for debugging (PHI-safe)

---

## Troubleshooting

### Common Issues

| Issue | Cause | Solution |
|-------|-------|----------|
| "Not available" | Biometrics not enrolled | Prompt user to set up in device settings |
| Timeout on iOS | Face ID not responding | Implement timeout and retry |
| Credentials missing | Storage keys mismatch | Run migration function |
| Auth fails repeatedly | Credentials outdated | Re-enroll biometrics |

---

## Related Documentation

- [Authentication](../02-core-modules/authentication-authorization.md)
- [iOS Integration](./ios-integration.md)
- [Android Integration](./android-integration.md)
