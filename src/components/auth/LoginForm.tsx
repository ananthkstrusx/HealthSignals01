import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { useToast } from '@/hooks/use-toast';
import { Eye, EyeOff, Lock, Mail, Loader2, ArrowLeft } from 'lucide-react';
import { useBiometricAuth } from '@/hooks/useBiometricAuth';
import { MFAVerification } from './MFAVerification';
import { BiometricIcon, getBiometricPlatform } from './BiometricIcon';
import { BiometricEnrollmentDialog } from './BiometricEnrollmentDialog';
import { ChaseStyleLoginOptions } from './ChaseStyleLoginOptions';
import { RememberDeviceDialog } from './RememberDeviceDialog';
import { supabase } from '@/integrations/supabase/client';
import { secureLog } from '@/utils/secureLogger';
import { useMobileDetection } from '@/hooks/useMobileDetection';
import { DeviceFingerprint } from '@/services/deviceFingerprint';
import { PersistentBiometricStorage } from '@/services/persistentBiometricStorage';
import { DeviceTrustService } from '@/services/deviceTrustService';
import { Capacitor } from '@capacitor/core';

// Session storage key for tracking auto-trigger per session
const BIOMETRIC_AUTO_TRIGGER_SESSION_KEY = 'biometric_auto_triggered_session';

const LoginForm: React.FC = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showBiometricPrompt, setShowBiometricPrompt] = useState(false);
  const [showEnrollmentDialog, setShowEnrollmentDialog] = useState(false);
  const [requiresMFA, setRequiresMFA] = useState(false);
  const [pendingBiometricCredentials, setPendingBiometricCredentials] = useState<{email: string, password: string} | null>(null);
  const [rememberEmail, setRememberEmail] = useState(false);
  const [canUseBiometric, setCanUseBiometric] = useState(false);
  const [checkingBiometric, setCheckingBiometric] = useState(true);
  const [biometricDeviceId, setBiometricDeviceId] = useState<string | null>(null);
  const [isReEnrollment, setIsReEnrollment] = useState(false);
  const [isInIframe, setIsInIframe] = useState(false);
  const [showRememberDeviceDialog, setShowRememberDeviceDialog] = useState(false);
  const [pendingLoginEmail, setPendingLoginEmail] = useState<string | null>(null);
  const [showPasswordForm, setShowPasswordForm] = useState(false);
  const justEnrolledRef = useRef(false);
  const { login } = useAuth();
  const navigate = useNavigate();
  const { toast } = useToast();
  const { isNative, isIOS, isAndroid } = useMobileDetection();
  
  // Check for native platform directly using Capacitor
  const isNativePlatform = Capacitor.isNativePlatform();
  const nativePlatform = Capacitor.getPlatform();
  const isNativeIOS = isNativePlatform && nativePlatform === 'ios';
  const isNativeAndroid = isNativePlatform && nativePlatform === 'android';
  
  const {
    capabilities,
    authenticate,
    getBiometricTypeName,
    loginWithBiometrics,
    saveCredentials,
  } = useBiometricAuth();
  
  // Log platform info on mount for debugging
  useEffect(() => {
    console.log('[LoginForm] Platform detection:', {
      isNative,
      isNativePlatform,
      nativePlatform,
      isNativeIOS,
      isNativeAndroid,
      isIOS,
      isAndroid,
      biometricAvailable: capabilities.isAvailable,
      biometryType: capabilities.biometryType,
    });
  }, [isNative, isNativePlatform, nativePlatform, capabilities]);

  // Load saved email on mount
  useEffect(() => {
    const savedEmail = localStorage.getItem('rememberedEmail');
    if (savedEmail) {
      setEmail(savedEmail);
      setRememberEmail(true);
    }
  }, []);

  // Check for enrolled biometric device when capabilities are ready
  useEffect(() => {
    if (capabilities.isAvailable) {
      checkForEnrolledDevice();
    } else if (capabilities.isAvailable === false) {
      // Biometrics not available, stop checking
      setCheckingBiometric(false);
    }
  }, [capabilities.isAvailable]);

  // Detect if running in an iframe (e.g., Lovable preview)
  useEffect(() => {
    try {
      const inIframe = window.self !== window.top;
      setIsInIframe(inIframe);
      if (inIframe) {
        console.log('[LoginForm] Running in iframe - auto-trigger disabled');
      }
    } catch (e) {
      // Cross-origin iframe detection (blocked by same-origin policy)
      setIsInIframe(true);
    }
  }, []);

  // Auto-trigger biometric authentication if already enrolled (session-based tracking)
  useEffect(() => {
    // Skip if in iframe - WebAuthn doesn't work in iframes
    if (isInIframe) {
      console.log('[LoginForm] Skipping auto-trigger: running in iframe');
      return;
    }
    
    // Check session storage flag - only auto-trigger once per session
    const hasTriggeredThisSession = sessionStorage.getItem(BIOMETRIC_AUTO_TRIGGER_SESSION_KEY);
    
    if (!checkingBiometric && canUseBiometric && !isSubmitting && !requiresMFA && !hasTriggeredThisSession) {
      // Skip auto-trigger if user just enrolled - let them see the button first
      if (justEnrolledRef.current) {
        justEnrolledRef.current = false;
        sessionStorage.setItem(BIOMETRIC_AUTO_TRIGGER_SESSION_KEY, 'true');
        return;
      }
      
      // Mark as triggered for this session
      sessionStorage.setItem(BIOMETRIC_AUTO_TRIGGER_SESSION_KEY, 'true');
      
      console.log('[LoginForm] Auto-triggering biometric login');
      
      // Small delay to ensure UI is ready
      const timer = setTimeout(() => {
        handleBiometricClick();
      }, 500);
      return () => clearTimeout(timer);
    }
  }, [checkingBiometric, canUseBiometric, isInIframe]);

  const checkForEnrolledDevice = useCallback(async () => {
    console.log('[LoginForm] Starting checkForEnrolledDevice:', {
      isNativePlatform,
      nativePlatform,
      capabilitiesAvailable: capabilities.isAvailable,
    });
    
    try {
      // For native apps, check Capacitor Preferences first
      if (isNativePlatform) {
        console.log('[LoginForm] Checking native Preferences for device ID');
        try {
          const { Preferences } = await import('@capacitor/preferences');
          const storedId = await Preferences.get({ key: 'biometric_device_id' });
          const storedEnabled = await Preferences.get({ key: 'biometric_enabled' });
          
          console.log('[LoginForm] Native storage check:', {
            hasDeviceId: !!storedId.value,
            biometricEnabled: storedEnabled.value,
          });
          
          if (storedId.value && storedEnabled.value === 'true') {
            console.log('[LoginForm] Native device recognized via Preferences');
            setCanUseBiometric(true);
            setBiometricDeviceId(storedId.value);
            setCheckingBiometric(false);
            return;
          }
        } catch (prefError) {
          console.error('[LoginForm] Error reading Preferences:', prefError);
        }
      }
      
      // MULTI-LAYER DETECTION: Check local storage first, then use secure edge function
      
      // Layer 1: Check IndexedDB for stored credentials (browser only)
      if (!isNativePlatform) {
        const storedCredentials = await PersistentBiometricStorage.getCredentials();
        if (storedCredentials && storedCredentials.deviceId) {
          console.log('[LoginForm] Device recognized via IndexedDB credentials');
          setCanUseBiometric(true);
          setBiometricDeviceId(storedCredentials.deviceId);
          setCheckingBiometric(false);
          return;
        }
      }
      
      // Layer 2: Check device ID in local storage (browser only)
      let deviceId: string | null = null;
      
      if (!isNativePlatform) {
        deviceId = localStorage.getItem('biometric_device_id');
        
        // For web browsers, also check for webauthn_credential_id
        if (!deviceId) {
          const webauthnCredentialId = localStorage.getItem('webauthn_credential_id');
          if (webauthnCredentialId) {
            // WebAuthn credential exists - user is enrolled
            deviceId = crypto.randomUUID();
            localStorage.setItem('biometric_device_id', deviceId);
            setCanUseBiometric(true);
            setBiometricDeviceId(deviceId);
            setCheckingBiometric(false);
            return;
          }
        }
        
        // If we have a local device ID, trust it (credentials stored locally)
        if (deviceId) {
          console.log('[LoginForm] Device recognized via local storage');
          setCanUseBiometric(true);
          setBiometricDeviceId(deviceId);
          setCheckingBiometric(false);
          return;
        }
      }

      // Layer 3: Use secure edge function to check database (bypasses RLS)
      const fingerprint = await DeviceFingerprint.getOrCreate();
      
      console.log('[LoginForm] Checking via edge function:', {
        hasFingerprint: !!fingerprint,
        platform: nativePlatform,
      });
      
      try {
        const response = await supabase.functions.invoke('check-biometric-enrollment', {
          body: { 
            deviceFingerprint: fingerprint,
            platform: nativePlatform,
            diagnostics: true // Request diagnostic info for debugging
          }
        });

        if (response.error) {
          console.error('[LoginForm] Edge function error:', response.error);
          setCheckingBiometric(false);
          return;
        }

        const { hasEnrollment, deviceId: foundDeviceId, diagnostics } = response.data || {};
        
        console.log('[LoginForm] Edge function response:', {
          hasEnrollment,
          hasDeviceId: !!foundDeviceId,
          diagnostics,
        });
        
        if (hasEnrollment && foundDeviceId) {
          console.log('[LoginForm] Device found via edge function!');
          
          // Store device ID locally for future quick recognition
          if (isNativePlatform) {
            try {
              const { Preferences } = await import('@capacitor/preferences');
              await Preferences.set({ key: 'biometric_device_id', value: foundDeviceId });
              await Preferences.set({ key: 'biometric_enabled', value: 'true' });
            } catch (prefError) {
              console.error('[LoginForm] Error saving to Preferences:', prefError);
            }
          } else {
            localStorage.setItem('biometric_device_id', foundDeviceId);
            
            // CRITICAL: Check if local WebAuthn credential exists
            // If edge function says enrolled but no local credential, mark for re-enrollment
            const hasLocalCredential = localStorage.getItem('webauthn_credential_id');
            if (!hasLocalCredential) {
              console.log('[LoginForm] Database shows enrollment but local WebAuthn credential missing - will require re-enrollment');
              // Still show the button, but clicking it will trigger re-enrollment flow
            }
          }
          
          setCanUseBiometric(true);
          setBiometricDeviceId(foundDeviceId);
          setCheckingBiometric(false);
          return;
        }
      } catch (edgeFnError) {
        console.error('[LoginForm] Edge function call failed:', edgeFnError);
      }
      
      // No enrollment found
      console.log('[LoginForm] No enrolled biometric device found');
      setCheckingBiometric(false);
    } catch (error) {
      console.error('[LoginForm] Error checking biometric enrollment:', error);
      secureLog.error('Error checking biometric enrollment:', error);
      setCheckingBiometric(false);
    }
  }, [isNativePlatform, nativePlatform, capabilities.isAvailable]);

  const handleBiometricClick = async () => {
    console.log('[LoginForm] Biometric button clicked:', {
      canUseBiometric,
      biometricDeviceId,
      isNativePlatform,
      nativePlatform,
      capabilitiesAvailable: capabilities.isAvailable,
    });
    
    // If not enrolled, show enrollment dialog
    if (!canUseBiometric) {
      // Require email before showing enrollment dialog
      if (!email.trim()) {
        toast({
          title: "Email Required",
          description: "Please enter your email address first, then click the biometric button to enroll",
        });
        const emailInput = document.getElementById('email');
        if (emailInput) emailInput.focus();
        return;
      }
      setIsReEnrollment(false);
      setShowEnrollmentDialog(true);
      return;
    }

    // If enrolled, proceed with biometric login
    if (!biometricDeviceId) {
      toast({
        title: "Error",
        description: "Biometric device not found. Please try enrolling again.",
        variant: "destructive"
      });
      return;
    }

    // For native apps, skip WebAuthn credential check (uses native biometrics)
    if (isNativePlatform) {
      console.log('[LoginForm] Native platform - proceeding with native biometric auth');
      await performBiometricLogin();
      return;
    }

    // For browsers, check if local WebAuthn credential exists before attempting authentication
    const hasLocalCredential = localStorage.getItem('webauthn_credential_id');
    
    if (!hasLocalCredential) {
      console.log('[LoginForm] Local WebAuthn credential missing - need re-enrollment');
      
      // Check if email is empty - require email input first
      if (!email.trim()) {
        toast({
          title: "Email Required",
          description: "Please enter your email address first, then click the biometric button to re-enroll",
        });
        const emailInput = document.getElementById('email');
        if (emailInput) emailInput.focus();
        return;
      }
      
      toast({
        title: "Re-enrollment Required",
        description: "Your biometric credential needs to be set up again on this device",
      });
      setIsReEnrollment(true);
      setShowEnrollmentDialog(true);
      return;
    }

    await performBiometricLogin();
  };
  
  // Helper: Login with timeout to handle edge function delays
  const loginWithTimeout = async (email: string, password: string, timeoutMs = 15000): Promise<boolean> => {
    return new Promise((resolve, reject) => {
      const timeoutId = setTimeout(() => {
        reject(new Error('LOGIN_TIMEOUT'));
      }, timeoutMs);
      
      login(email, password)
        .then((result) => {
          clearTimeout(timeoutId);
          resolve(result);
        })
        .catch((error) => {
          clearTimeout(timeoutId);
          reject(error);
        });
    });
  };

  // Helper: Fallback to direct Supabase auth if secure-auth fails
  const fallbackDirectAuth = async (email: string, password: string): Promise<boolean> => {
    secureLog.log('[LoginForm] Attempting fallback direct Supabase auth...');
    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email,
        password
      });
      
      if (error) {
        secureLog.error('[LoginForm] Fallback auth failed');
        return false;
      }
      
      if (data?.session) {
        secureLog.log('[LoginForm] Fallback auth successful');
        return true;
      }
      
      return false;
    } catch (error) {
      secureLog.error('[LoginForm] Fallback auth exception');
      return false;
    }
  };

  const performBiometricLogin = async () => {
    const startTime = Date.now();
    console.log('[LoginForm] ========== Starting biometric login flow ==========');
    
    try {
      setIsSubmitting(true);
      
      // Show loading feedback to user
      toast({
        title: "Authenticating...",
        description: "Please complete biometric verification",
      });

      // Use loginWithBiometrics which handles authentication AND credential retrieval
      // This now includes pre-flight validation to prevent Windows Hello failures
      console.log('[LoginForm] Step 1: Calling loginWithBiometrics() - this will trigger biometric prompt');
      const credentials = await loginWithBiometrics();
      console.log('[LoginForm] Step 1 completed in', Date.now() - startTime, 'ms');
      
      if (!credentials) {
        // User cancelled biometric prompt
        console.log('[LoginForm] Biometric cancelled by user or returned null');
        setIsSubmitting(false);
        return;
      }

      console.log('[LoginForm] Step 2: Got credentials for email:', credentials.email?.substring(0, 5) + '***');
      
      // Store credentials temporarily for MFA check
      setPendingBiometricCredentials(credentials);
      
      // Show logging in feedback
      toast({
        title: "Logging in...",
        description: "Verifying your credentials",
      });

      // Attempt login with timeout
      console.log('[LoginForm] Step 3: Calling login() with timeout (15s)...');
      const loginStartTime = Date.now();
      
      let loginSuccess = false;
      let usedFallback = false;
      
      try {
        loginSuccess = await loginWithTimeout(credentials.email, credentials.password, 15000);
        console.log('[LoginForm] Step 3 completed: login() returned', loginSuccess, 'in', Date.now() - loginStartTime, 'ms');
      } catch (loginError: any) {
        console.error('[LoginForm] Primary login failed:', loginError.message);
        
        if (loginError.message === 'LOGIN_TIMEOUT') {
          console.log('[LoginForm] Login timed out - trying fallback direct auth...');
          toast({
            title: "Connection slow...",
            description: "Trying alternative login method",
          });
        }
        
        // Try fallback direct auth
        loginSuccess = await fallbackDirectAuth(credentials.email, credentials.password);
        usedFallback = true;
        secureLog.log('[LoginForm] Fallback auth result:', loginSuccess);
      }
      
      if (loginSuccess) {
        console.log('[LoginForm] Step 4: Login successful' + (usedFallback ? ' (via fallback)' : ''));
        
        // Check for MFA
        const { data: factors } = await supabase.auth.mfa.listFactors();
        const hasMFA = factors?.totp?.some(f => f.status === 'verified');
        
        if (hasMFA) {
          console.log('[LoginForm] MFA required - showing MFA screen');
          setRequiresMFA(true);
          setIsSubmitting(false);
          return;
        }

        // No MFA - complete login and update device fingerprint
        console.log('[LoginForm] Step 5: Updating device fingerprint...');
        const currentFingerprint = await DeviceFingerprint.getOrCreate();
        await supabase
          .from('biometric_devices')
          .update({ 
            last_used_at: new Date().toISOString(),
            device_fingerprint: currentFingerprint 
          })
          .eq('device_identifier', biometricDeviceId);

        // Check if device is already trusted
        const isDeviceTrusted = DeviceTrustService.isTrusted(credentials.email);
        
        if (isDeviceTrusted) {
          // Device is trusted - extend trust and navigate directly
          DeviceTrustService.extendTrust();
          toast({
            title: "Welcome back!",
            description: "Logged in with biometrics",
          });
          console.log('[LoginForm] Step 6: Device trusted, navigating to dashboard. Total time:', Date.now() - startTime, 'ms');
          navigate('/dashboard', { replace: true });
        } else {
          // Device not trusted - show Remember Device dialog
          console.log('[LoginForm] Step 6: Showing Remember Device dialog');
          setPendingLoginEmail(credentials.email);
          setShowRememberDeviceDialog(true);
          setIsSubmitting(false);
        }
      } else {
        console.error('[LoginForm] Login returned false - credentials may be invalid');
        toast({
          title: "Login Failed",
          description: "Invalid credentials. The stored password may have changed. Please log in with your password.",
          variant: "destructive"
        });
        
        // Clear stored biometric credentials since they're invalid
        console.log('[LoginForm] Clearing invalid biometric credentials...');
        try {
          await PersistentBiometricStorage.clear();
          localStorage.removeItem('webauthn_credential_id');
          localStorage.removeItem('biometric_device_id');
          setCanUseBiometric(false);
          setBiometricDeviceId(null);
        } catch (clearError) {
          console.error('[LoginForm] Error clearing credentials:', clearError);
        }
      }
    } catch (error: any) {
      console.error('[LoginForm] Biometric login error:', error);
      console.error('[LoginForm] Error stack:', error?.stack);
      secureLog.error('Biometric login error:', error);
      
      // Handle specific error types with appropriate user feedback
      const errorMessage = error?.message || '';
      
      if (errorMessage.includes('PreFlightValidationFailed') || 
          errorMessage.includes('MissingCredentials') ||
          errorMessage.includes('MissingSalt')) {
        // Credentials are incomplete - need re-enrollment
        toast({
          title: "Re-enrollment Required",
          description: "Your biometric credentials are incomplete. Please set up biometric login again.",
          variant: "destructive"
        });
        setIsReEnrollment(true);
        setShowEnrollmentDialog(true);
      } else if (errorMessage.includes('MissingDeviceId')) {
        toast({
          title: "Device Not Recognized",
          description: "Please re-enroll your biometric credentials on this device.",
          variant: "destructive"
        });
        setIsReEnrollment(true);
        setShowEnrollmentDialog(true);
      } else {
        toast({
          title: "Authentication Error",
          description: "Failed to authenticate. Please try again or use password login.",
          variant: "destructive"
        });
      }
    } finally {
      setIsSubmitting(false);
      console.log('[LoginForm] ========== Biometric login flow ended ==========');
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!email || !password) {
      toast({
        title: 'Validation Error',
        description: 'Please enter both email and password',
        variant: 'destructive',
      });
      return;
    }
    
    setIsSubmitting(true);
    
    try {
      // SECURITY FIX: Use secureLog instead of console.log for sensitive operations
      secureLog.info('Login attempt initiated');
      
      const success = await login(email, password);
      
      if (success) {
        secureLog.info('Login successful');
        
        // Save or clear remembered email based on checkbox
        if (rememberEmail) {
          localStorage.setItem('rememberedEmail', email);
        } else {
          localStorage.removeItem('rememberedEmail');
        }
        
        // Non-blocking: Check MFA in background, don't let it block login
        try {
          const { data: factors } = await supabase.auth.mfa.listFactors();
          const hasMFA = factors?.totp?.some(f => f.status === 'verified');
          
          if (hasMFA) {
            setRequiresMFA(true);
            setIsSubmitting(false);
            return;
          }
        } catch (mfaError) {
          secureLog.warn('MFA check failed (non-blocking)', mfaError);
          // Don't block login if MFA check fails
        }
        
        // Non-blocking: biometric prompt
        if (capabilities.isAvailable && !canUseBiometric) {
          setShowBiometricPrompt(true);
        } else {
          toast({
            title: 'Login successful',
            description: 'Welcome to Forecura.ai',
            variant: 'default',
          });
          navigate('/dashboard', { replace: true });
        }
      } else {
        secureLog.info('Login failed - invalid credentials');
        toast({
          title: 'Authentication failed',
          description: 'Invalid email or password. If you forgot your password, click "Forgot Password" below to request a reset from an administrator.',
          variant: 'destructive',
        });
      }
    } catch (error: any) {
      secureLog.error('Login error', error);
      // Handle MFA required flow
      const msg = (error?.message || '').toLowerCase();
      if (msg.includes('mfa') || msg.includes('aal2')) {
        // Prompt MFA verification without showing an error toast
        setRequiresMFA(true);
        setIsSubmitting(false);
        return;
      }

      let errorMessage = 'An error occurred during login. Please try again.';
      let errorTitle = 'Login failed';
      
      // CRITICAL: Handle service unavailability errors (Supabase infrastructure issues)
      if (error.message?.includes('unavailable') || 
          error.message?.includes('503') ||
          error.message?.includes('SERVICE_UNAVAILABLE') ||
          error.message?.includes('temporarily') ||
          msg.includes('fetch') ||
          msg.includes('upstream') ||
          error.message === '{}' ||
          error.message === '') {
        errorTitle = 'Session Expired';
        errorMessage = 'A stale saved session was cleared. Please try logging in again now.';
      }
      // Handle account lockout
      else if (error.message?.includes('Account locked') || error.message?.includes('ACCOUNT_LOCKED')) {
        errorTitle = 'Account Locked';
        errorMessage = 'Your account has been locked due to multiple failed login attempts. Check your email for unlock instructions or contact an administrator.';
      }
      // Handle rate limiting
      else if (error.message?.includes('rate limiting') || error.message?.includes('Too many login attempts')) {
        errorTitle = 'Rate Limited';
        errorMessage = error.message;
      } else if (error.message?.includes('Invalid login credentials')) {
        errorMessage = 'Invalid email or password. Please check your credentials.';
      } else if (error.message?.includes('Email not confirmed')) {
        errorMessage = 'Please confirm your email address before logging in.';
      } else if (error.message?.includes('Too many requests')) {
        errorTitle = 'Rate Limited';
        errorMessage = 'Too many login attempts. Please wait a moment before trying again.';
      }
      
      // ALWAYS show toast - never fail silently
      toast({
        title: errorTitle,
        description: errorMessage,
        variant: 'destructive',
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleEnrollFromDialog = async (enrollPassword: string) => {
    try {
      // Validate password first by attempting to login
      const { error: loginError } = await supabase.auth.signInWithPassword({
        email,
        password: enrollPassword,
      });

      if (loginError) {
        throw new Error('Invalid password. Please check your password and try again.');
      }

      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        throw new Error('No user found. Please try logging in again.');
      }

      // CRITICAL: Save credentials FIRST - this creates the WebAuthn credential
      // and prompts user for biometric verification (Windows Hello)
      const credentialSaved = await saveCredentials(email, enrollPassword);
      
      if (!credentialSaved) {
        throw new Error('Biometric setup was cancelled or failed. Please try again.');
      }

      // Get device ID (should have been created by saveCredentials)
      let deviceId: string;
      
      if (isNative) {
        const { Preferences } = await import('@capacitor/preferences');
        const storedId = await Preferences.get({ key: 'biometric_device_id' });
        if (storedId.value) {
          deviceId = storedId.value;
        } else {
          const { Device } = await import('@capacitor/device');
          const deviceInfo = await Device.getId();
          deviceId = deviceInfo.identifier;
          await Preferences.set({ key: 'biometric_device_id', value: deviceId });
        }
      } else {
        const storedId = localStorage.getItem('biometric_device_id');
        if (storedId) {
          deviceId = storedId;
        } else {
          deviceId = crypto.randomUUID();
          localStorage.setItem('biometric_device_id', deviceId);
        }
      }

      // Get device info
      const platform = getBiometricPlatform();
      const userAgent = navigator.userAgent;
      let deviceName = 'Unknown Device';
      let deviceType = 'desktop';
      
      if (isNative) {
        const { Device } = await import('@capacitor/device');
        const info = await Device.getInfo();
        deviceName = `${info.manufacturer || ''} ${info.model || ''}`.trim() || 'Mobile Device';
        deviceType = info.platform === 'ios' || info.platform === 'android' ? 'mobile' : 'tablet';
      } else {
        if (platform === 'windows') deviceName = 'Windows Browser';
        else if (platform === 'mac') deviceName = 'Mac Browser';
        else if (platform === 'ios') {
          deviceName = userAgent.includes('iPad') ? 'iPad Browser' : 'iPhone Browser';
          deviceType = 'mobile';
        }
        else if (platform === 'android') {
          deviceName = 'Android Browser';
          deviceType = 'mobile';
        }
      }

      // Determine biometric type
      let biometricType = 'fingerprint';
      if (capabilities.biometryType.toString().includes('face')) {
        biometricType = 'face';
      } else if (platform === 'windows') {
        biometricType = 'windows_hello';
      }
      // Generate device fingerprint for persistence
      const deviceFingerprint = await DeviceFingerprint.getOrCreate();
      console.log('[LoginForm] Saving device with fingerprint:', deviceFingerprint.substring(0, 8) + '...');

      // Save to database with fingerprint
      const { error } = await supabase
        .from('biometric_devices')
        .upsert({
          user_id: user.id,
          device_identifier: deviceId,
          device_name: deviceName,
          device_type: deviceType,
          biometric_type: biometricType,
          platform: platform,
          browser: userAgent,
          device_fingerprint: deviceFingerprint,
          last_used_at: new Date().toISOString(),
          enabled_at: new Date().toISOString(),
        }, {
          onConflict: 'user_id,device_identifier',
        });

      if (error) throw error;
      
      // Update local state immediately
      setCanUseBiometric(true);
      setBiometricDeviceId(deviceId);
      setCheckingBiometric(false);
      
      // Mark as just enrolled to prevent auto-trigger
      justEnrolledRef.current = true;
      sessionStorage.setItem(BIOMETRIC_AUTO_TRIGGER_SESSION_KEY, 'true');
      
      // Close enrollment dialog
      setShowEnrollmentDialog(false);
      
      toast({
        title: "Biometric Login Enabled",
        description: `Logging you in...`,
      });
      
      // User is already authenticated from signInWithPassword, check MFA and navigate
      const { data: factors } = await supabase.auth.mfa.listFactors();
      const hasMFA = factors?.totp?.some(f => f.status === 'verified');

      if (hasMFA) {
        setRequiresMFA(true);
        return; // MFA verification will handle navigation
      }

      // No MFA - complete login and navigate to dashboard
      navigate('/dashboard', { replace: true });
    } catch (error: any) {
      secureLog.error('Biometric enrollment error', error);
      throw error;
    }
  };

  const handleSkipBiometric = () => {
    setShowBiometricPrompt(false);
    toast({
      title: 'Login successful',
      description: 'Welcome to Forecura.ai',
      variant: 'default',
    });
    navigate('/dashboard', { replace: true });
  };

  const handleMFASuccess = async () => {
    // Update device last used and fingerprint if biometric was used
    if (pendingBiometricCredentials && biometricDeviceId) {
      const currentFingerprint = await DeviceFingerprint.getOrCreate();
      await supabase
        .from('biometric_devices')
        .update({ 
          last_used_at: new Date().toISOString(),
          device_fingerprint: currentFingerprint
        })
        .eq('device_identifier', biometricDeviceId);
    }
    
    setPendingBiometricCredentials(null);
    toast({
      title: 'Authentication successful',
      description: 'Welcome to Forecura.ai',
    });
    navigate('/dashboard', { replace: true });
  };

  const handleMFACancel = () => {
    setRequiresMFA(false);
    setPendingBiometricCredentials(null);
    setEmail('');
    setPassword('');
  };

  // Show MFA verification screen if required
  if (requiresMFA) {
    return <MFAVerification onSuccess={handleMFASuccess} onCancel={handleMFACancel} />;
  }

  const handleDemoLogin = async (demoEmail: string) => {
    setEmail(demoEmail);
    setPassword('password');
    
    // Auto-submit after setting values
    setTimeout(() => {
      const form = document.querySelector('form');
      if (form) {
        form.requestSubmit();
      }
    }, 100);
  };

  const platform = getBiometricPlatform();

  return (
    <>
      <BiometricEnrollmentDialog
        open={showEnrollmentDialog}
        onOpenChange={setShowEnrollmentDialog}
        onEnroll={handleEnrollFromDialog}
        email={email}
        biometricTypeName={getBiometricTypeName()}
        isReEnrollment={isReEnrollment}
      />

      {/* Chase-Style Login Screen - Show icons when biometrics available and not showing password form */}
      {!checkingBiometric && capabilities.isAvailable && !showPasswordForm ? (
        <div className="w-full max-w-md bg-united-blue rounded-lg shadow-lg overflow-hidden">
          {/* Header */}
          <div className="pt-12 pb-4 px-6">
            <h1 className="text-2xl font-bold text-white text-center">Forecura.ai</h1>
          </div>
          
          {/* Chase-style dual icon options */}
          <ChaseStyleLoginOptions
            canUseBiometric={canUseBiometric}
            isSubmitting={isSubmitting}
            biometricTypeName={getBiometricTypeName()}
            onBiometricClick={handleBiometricClick}
            onPasswordClick={() => setShowPasswordForm(true)}
          />
          
          {/* Footer links */}
          <div className="pb-8 px-6">
            <div className="flex items-center justify-center gap-4 text-white/80 text-sm">
              <button 
                type="button"
                onClick={() => navigate('/auth?tab=signup')}
                className="hover:text-white transition-colors"
              >
                Sign up
              </button>
              <span className="text-white/50">|</span>
              <button 
                type="button"
                onClick={() => navigate('/forgot-password')}
                className="hover:text-white transition-colors"
              >
                Forgot Password
              </button>
            </div>
          </div>
        </div>
      ) : (
        /* Traditional Login Card with Password Form */
        <Card className="w-full max-w-md">
          <CardHeader className="space-y-2">
            {/* Back button when coming from Chase-style view */}
            {capabilities.isAvailable && showPasswordForm && (
              <button
                type="button"
                onClick={() => setShowPasswordForm(false)}
                className="flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground transition-colors mb-2 self-start"
              >
                <ArrowLeft className="h-4 w-4" />
                Back to login options
              </button>
            )}
            <CardTitle className="text-2xl text-center">Log in to Forecura.ai</CardTitle>
            <CardDescription className="text-center">
              Enter your credentials to access your account
            </CardDescription>
          </CardHeader>
          <CardContent>
            {checkingBiometric && (
              <div className="flex items-center justify-center py-4 mb-4">
                <Loader2 className="h-5 w-5 animate-spin text-muted-foreground mr-2" />
                <span className="text-sm text-muted-foreground">Checking biometric availability...</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="email">Email</Label>
                <div className="relative">
                  <Mail className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                  <Input
                    id="email"
                    type="email"
                    placeholder="name@example.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="pl-10"
                    required
                    disabled={isSubmitting}
                  />
                </div>
              </div>
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <Label htmlFor="password">Password</Label>
                  <Button
                    type="button"
                    variant="link"
                    className="px-0 text-xs text-united-blue hover:text-united-navy"
                    onClick={() => navigate('/forgot-password')}
                    disabled={isSubmitting}
                  >
                    Forgot password?
                  </Button>
                </div>
                <div className="relative">
                  <Lock className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                  <Input
                    id="password"
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="pl-10"
                    required
                    disabled={isSubmitting}
                  />
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    className="absolute right-0 top-0 h-full"
                    onClick={() => setShowPassword(!showPassword)}
                    disabled={isSubmitting}
                  >
                    {showPassword ? (
                      <EyeOff className="h-4 w-4 text-muted-foreground" />
                    ) : (
                      <Eye className="h-4 w-4 text-muted-foreground" />
                    )}
                  </Button>
                </div>
              </div>

              <div className="flex items-center space-x-2">
                <input
                  type="checkbox"
                  id="remember-email"
                  checked={rememberEmail}
                  onChange={(e) => setRememberEmail(e.target.checked)}
                  className="h-4 w-4 rounded border-gray-300 text-united-blue focus:ring-united-blue"
                  disabled={isSubmitting}
                />
                <Label 
                  htmlFor="remember-email" 
                  className="text-sm font-normal cursor-pointer"
                >
                  Remember my email
                </Label>
              </div>
              
              <Button 
                type="submit" 
                className="w-full mt-6 bg-united-blue hover:bg-united-navy" 
                disabled={isSubmitting}
              >
                {isSubmitting ? 'Logging in...' : 'Log In'}
              </Button>
            </form>
          </CardContent>
        </Card>
      )}
    
    {/* Remember Device Dialog */}
    <RememberDeviceDialog
      open={showRememberDeviceDialog}
      onRemember={() => {
        if (biometricDeviceId && pendingLoginEmail) {
          DeviceTrustService.trustDevice(biometricDeviceId, pendingLoginEmail);
          toast({
            title: "Device Remembered",
            description: "This device is trusted for 30 days",
          });
        }
        setShowRememberDeviceDialog(false);
        navigate('/dashboard', { replace: true });
      }}
      onSkip={() => {
        setShowRememberDeviceDialog(false);
        navigate('/dashboard', { replace: true });
      }}
    />
    </>
  );
};

export default LoginForm;
