# Authentication & Authorization

## Overview

The Forecura platform implements a comprehensive authentication system supporting multiple authentication methods, multi-factor authentication (MFA), biometric login for mobile devices, and secure session management.

---

## Authentication Methods

### 1. Email/Password Authentication

**Primary login method for all users.**

```typescript
// Login implementation
const login = async (email: string, password: string) => {
  const { data, error } = await supabase.auth.signInWithPassword({
    email,
    password
  });
  
  if (error) throw error;
  return data;
};
```

**Components:**
- `src/components/auth/LoginForm.tsx` - Login form UI
- `src/components/auth/RegisterForm.tsx` - Registration form
- `src/pages/Login.tsx` - Login page

### 2. Microsoft SSO (Azure AD)

**Enterprise single sign-on for organizational users.**

```typescript
// Microsoft SSO login
const loginWithMicrosoft = async () => {
  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: 'azure',
    options: {
      scopes: 'email profile openid',
      redirectTo: `${window.location.origin}/auth/callback`
    }
  });
};
```

**Configuration:**
- Enabled in Supabase Auth settings
- Azure AD app registration required
- Redirect URLs configured for web and mobile

### 3. Multi-Factor Authentication (MFA)

**Required for administrative and clinical roles.**

```typescript
// MFA enrollment
const enrollMFA = async () => {
  const { data, error } = await supabase.auth.mfa.enroll({
    factorType: 'totp'
  });
  
  if (data) {
    // Display QR code for authenticator app
    return data.totp.qr_code;
  }
};

// MFA verification
const verifyMFA = async (code: string, factorId: string) => {
  const { data, error } = await supabase.auth.mfa.verify({
    factorId,
    code
  });
  
  return !error;
};
```

**MFA-Required Roles:**
- `physician`
- `nurse`
- `pa_admin`
- `org_admin`
- `super_user`

### 4. Biometric Authentication (Mobile)

**Face ID, Touch ID, and fingerprint authentication for native apps.**

```typescript
// Biometric authentication flow
import { BiometricAuth } from '@aparajita/capacitor-biometric-auth';

const authenticateWithBiometrics = async () => {
  // Check availability
  const { isAvailable, biometryType } = await BiometricAuth.checkBiometry();
  
  if (!isAvailable) {
    throw new Error('Biometric authentication not available');
  }
  
  // Authenticate
  const result = await BiometricAuth.authenticate({
    reason: 'Authenticate to access Forecura',
    cancelTitle: 'Use Password',
    allowDeviceCredential: true,
    iosFallbackTitle: 'Use Passcode'
  });
  
  return result;
};
```

**Key Files:**
- `src/hooks/useBiometricAuth.ts` - Biometric authentication hook
- `src/services/nativeBiometricStorage.ts` - Secure credential storage
- `src/components/auth/BiometricLoginButton.tsx` - UI component

**Storage Keys:**
```typescript
const STORAGE_KEYS = {
  CREDENTIALS: 'encrypted_credentials',
  DEVICE_ID: 'biometric_device_id',
  ENABLED: 'biometric_enabled',
  ENROLLED_AT: 'biometric_enrolled_at',
  SALT: 'biometric_device_salt'
};
```

---

## Session Management

### Session Configuration

```typescript
// Supabase auth configuration
const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
  auth: {
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: true,
    storage: getAuthStorage() // Platform-specific storage
  }
});
```

### Session Lifecycle

```
┌─────────────┐    ┌─────────────┐    ┌─────────────┐
│   Login     │───▶│   Create    │───▶│   Store     │
│   Success   │    │   Session   │    │   Tokens    │
└─────────────┘    └─────────────┘    └──────┬──────┘
                                              │
                                              ▼
┌─────────────┐    ┌─────────────┐    ┌─────────────┐
│   Logout    │◀───│   Expire    │◀───│   Refresh   │
│   Cleanup   │    │   Check     │    │   Token     │
└─────────────┘    └─────────────┘    └─────────────┘
```

### Platform-Specific Storage

```typescript
// iOS/Android: Use Capacitor Preferences
const getAuthStorage = () => {
  if (Capacitor.isNativePlatform()) {
    return {
      getItem: async (key: string) => {
        const { Preferences } = await import('@capacitor/preferences');
        const { value } = await Preferences.get({ key: `supabase_auth_${key}` });
        return value;
      },
      setItem: async (key: string, value: string) => {
        const { Preferences } = await import('@capacitor/preferences');
        await Preferences.set({ key: `supabase_auth_${key}`, value });
      },
      removeItem: async (key: string) => {
        const { Preferences } = await import('@capacitor/preferences');
        await Preferences.remove({ key: `supabase_auth_${key}` });
      }
    };
  }
  // Web: Use default localStorage
  return undefined;
};
```

---

## Auth Context

### AuthContext Provider

```typescript
// src/contexts/AuthContext.tsx
interface AuthContextType {
  user: User | null;
  session: Session | null;
  profile: Profile | null;
  loading: boolean;
  signIn: (email: string, password: string) => Promise<void>;
  signOut: () => Promise<void>;
  signUp: (email: string, password: string, metadata?: object) => Promise<void>;
  resetPassword: (email: string) => Promise<void>;
}

export const AuthProvider: React.FC = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Subscribe to auth changes
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      async (event, session) => {
        setSession(session);
        setUser(session?.user ?? null);
        
        if (session?.user) {
          await loadProfile(session.user.id);
        } else {
          setProfile(null);
        }
        
        setLoading(false);
      }
    );

    return () => subscription.unsubscribe();
  }, []);

  // ... provider implementation
};
```

### useAuth Hook

```typescript
// src/hooks/useAuth.ts
export const useAuth = () => {
  const context = useContext(AuthContext);
  
  if (!context) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  
  return context;
};

// Usage
const { user, profile, signIn, signOut } = useAuth();
```

---

## Password Management

### Password Requirements

```typescript
const PASSWORD_REQUIREMENTS = {
  minLength: 8,
  requireUppercase: true,
  requireLowercase: true,
  requireNumbers: true,
  requireSpecialChars: true
};

// Password strength validation using zxcvbn
import zxcvbn from 'zxcvbn';

const validatePassword = (password: string): ValidationResult => {
  const result = zxcvbn(password);
  
  return {
    isValid: result.score >= 3,
    score: result.score,
    feedback: result.feedback.suggestions
  };
};
```

### Password Reset Flow

```typescript
// Request password reset
const requestPasswordReset = async (email: string) => {
  const { error } = await supabase.auth.resetPasswordForEmail(email, {
    redirectTo: `${window.location.origin}/reset-password`
  });
  
  if (error) throw error;
};

// Update password
const updatePassword = async (newPassword: string) => {
  const { error } = await supabase.auth.updateUser({
    password: newPassword
  });
  
  if (error) throw error;
};
```

---

## Device Trust

### Device Fingerprinting

```typescript
// Generate device fingerprint
const getDeviceFingerprint = async (): Promise<string> => {
  const components = [
    navigator.userAgent,
    navigator.language,
    screen.width,
    screen.height,
    screen.colorDepth,
    new Date().getTimezoneOffset(),
    navigator.hardwareConcurrency
  ];
  
  const data = components.join('|');
  const hashBuffer = await crypto.subtle.digest(
    'SHA-256',
    new TextEncoder().encode(data)
  );
  
  return Array.from(new Uint8Array(hashBuffer))
    .map(b => b.toString(16).padStart(2, '0'))
    .join('');
};
```

### Trusted Device Registration

```typescript
// Register trusted device
const registerTrustedDevice = async (userId: string) => {
  const fingerprint = await getDeviceFingerprint();
  
  await supabase.from('trusted_devices').upsert({
    user_id: userId,
    device_fingerprint: fingerprint,
    device_name: navigator.userAgent,
    last_used: new Date().toISOString(),
    is_trusted: true
  });
};
```

---

## Security Controls

### Account Lockout

```sql
-- Account lockout after 5 failed attempts
CREATE TABLE public.account_lockouts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email TEXT NOT NULL,
  failed_attempts_count INTEGER DEFAULT 0,
  locked_at TIMESTAMPTZ,
  locked_reason TEXT,
  is_active BOOLEAN DEFAULT false,
  ip_addresses TEXT[],
  created_at TIMESTAMPTZ DEFAULT now()
);
```

### Login Attempt Tracking

```typescript
// Track failed login attempts
const trackLoginAttempt = async (
  email: string,
  success: boolean,
  ipAddress: string
) => {
  if (!success) {
    const { data } = await supabase
      .from('account_lockouts')
      .select('*')
      .eq('email', email)
      .single();
    
    const attempts = (data?.failed_attempts_count || 0) + 1;
    
    if (attempts >= 5) {
      // Lock account
      await supabase.from('account_lockouts').upsert({
        email,
        failed_attempts_count: attempts,
        is_active: true,
        locked_at: new Date().toISOString(),
        locked_reason: 'Too many failed login attempts'
      });
    }
  }
};
```

---

## Edge Functions

### secure-auth

Enhanced authentication with additional security checks.

```typescript
// supabase/functions/secure-auth/index.ts
serve(async (req) => {
  const { email, password, deviceFingerprint } = await req.json();
  
  // Check for account lockout
  const lockout = await checkAccountLockout(email);
  if (lockout.isLocked) {
    return new Response(JSON.stringify({
      error: 'Account locked',
      unlockAt: lockout.unlockAt
    }), { status: 423 });
  }
  
  // Verify device trust
  const isTrusted = await verifyDeviceTrust(email, deviceFingerprint);
  
  // Authenticate
  const result = await authenticateUser(email, password);
  
  // Log security event
  await logSecurityEvent({
    type: 'login_attempt',
    email,
    success: result.success,
    deviceTrusted: isTrusted
  });
  
  return new Response(JSON.stringify(result));
});
```

---

## Database Tables

| Table | Purpose |
|-------|---------|
| `profiles` | User profile data linked to auth.users |
| `account_lockouts` | Failed login tracking |
| `trusted_devices` | Device trust registry |
| `mfa_factors` | MFA enrollment (managed by Supabase) |
| `sessions` | Active session tracking |

---

## Components

| Component | Path | Purpose |
|-----------|------|---------|
| `LoginForm` | `src/components/auth/LoginForm.tsx` | Email/password login |
| `RegisterForm` | `src/components/auth/RegisterForm.tsx` | User registration |
| `MFASetup` | `src/components/auth/MFASetup.tsx` | MFA enrollment |
| `BiometricLoginButton` | `src/components/auth/BiometricLoginButton.tsx` | Biometric login |
| `PasswordReset` | `src/components/auth/PasswordReset.tsx` | Password recovery |

---

## Related Documentation

- [RBAC & Permissions](./rbac-permissions.md)
- [Security Architecture](../01-architecture/security-architecture.md)
- [Mobile Native - Biometric Auth](../08-mobile-native/biometric-authentication.md)
