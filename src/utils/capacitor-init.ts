import { Capacitor } from '@capacitor/core';
import { StatusBar, Style } from '@capacitor/status-bar';
import { SplashScreen } from '@capacitor/splash-screen';
import { Keyboard, KeyboardResize, KeyboardStyle } from '@capacitor/keyboard';
import { App } from '@capacitor/app';
import { initializeBiometricAuth, BiometricInitResult } from './capacitor-biometric-init';

// Global biometric state for native apps
declare global {
  interface Window {
    __BIOMETRIC_AVAILABLE__?: boolean;
    __BIOMETRIC_TYPE__?: number;
    __BIOMETRIC_INIT_RESULT__?: BiometricInitResult;
  }
}

/**
 * Initialize Capacitor plugins for native mobile apps
 * This function is safe to call on web - it will only run on native platforms
 */
export const initializeCapacitor = async () => {
  // Only run on native platforms
  if (!Capacitor.isNativePlatform()) {
    console.log('Running on web platform - skipping native initialization');
    return;
  }

  const platform = Capacitor.getPlatform();
  console.log('Initializing Capacitor for native platform:', platform);

  try {
    // Configure Status Bar
    if (Capacitor.isPluginAvailable('StatusBar')) {
      await StatusBar.setStyle({ style: Style.Dark });
      await StatusBar.setBackgroundColor({ color: '#262683' });
    }

    // Configure Keyboard
    if (Capacitor.isPluginAvailable('Keyboard')) {
      await Keyboard.setResizeMode({ mode: KeyboardResize.Body });
      await Keyboard.setStyle({ style: KeyboardStyle.Dark });
      
      // Add keyboard event listeners
      Keyboard.addListener('keyboardWillShow', info => {
        document.body.classList.add('keyboard-open');
        document.body.style.setProperty('--keyboard-height', `${info.keyboardHeight}px`);
      });

      Keyboard.addListener('keyboardWillHide', () => {
        document.body.classList.remove('keyboard-open');
        document.body.style.setProperty('--keyboard-height', '0px');
      });
    }

    // iOS-specific: Migrate legacy biometric credentials before initialization
    if (platform === 'ios') {
      console.log('[CapacitorInit] iOS: Running biometric credential migration...');
      try {
        const { NativeBiometricStorage } = await import('@/services/nativeBiometricStorage');
        const migrated = await NativeBiometricStorage.migrateFromLegacyKeys();
        if (migrated) {
          console.log('[CapacitorInit] iOS: Biometric credential migration completed');
        }
      } catch (migrationError) {
        console.warn('[CapacitorInit] iOS: Biometric migration check failed:', migrationError);
      }
    }

    // Initialize biometric authentication for native apps
    console.log('[CapacitorInit] Initializing biometric authentication...');
    try {
      const biometricResult = await initializeBiometricAuth();
      console.log('[CapacitorInit] Biometric initialization result:', biometricResult);
      
      // Store availability globally for immediate access
      window.__BIOMETRIC_AVAILABLE__ = biometricResult.isAvailable;
      window.__BIOMETRIC_TYPE__ = biometricResult.biometryType;
      window.__BIOMETRIC_INIT_RESULT__ = biometricResult;
      
      if (!biometricResult.isAvailable) {
        console.warn('[CapacitorInit] Biometric not available:', biometricResult.errorMessage);
      }
    } catch (biometricError) {
      console.error('[CapacitorInit] Biometric initialization failed:', biometricError);
      window.__BIOMETRIC_AVAILABLE__ = false;
    }

    // Add platform-specific classes to body
    document.body.classList.add('native-app');
    document.body.classList.add(`${platform}-app`);

    // Hide splash screen after initialization
    if (Capacitor.isPluginAvailable('SplashScreen')) {
      await SplashScreen.hide();
    }

    // Handle app state changes
    if (Capacitor.isPluginAvailable('App')) {

      let backgroundedAt: number | null = null;

      App.addListener('appStateChange', async ({ isActive }) => {

        console.log('[AppState] Active:', isActive);

        // APP MOVED TO BACKGROUND
        if (!isActive) {
          backgroundedAt = Date.now();
          console.log('[Security] App backgrounded');
          return;
        }

        // APP RETURNED TO FOREGROUND
        const now = Date.now();
        const inactiveDuration =
          backgroundedAt ? now - backgroundedAt : 0;

        console.log(
          '[Security] App resumed after',
          inactiveDuration,
          'ms'
        );

        // Require biometric re-auth after 15 seconds
        const REQUIRE_REAUTH_AFTER_MS = 15000;

        if (inactiveDuration > REQUIRE_REAUTH_AFTER_MS) {

          console.log('[Security] Re-authentication required');

          try {

            const { performBiometricAuth } =
              await import('./capacitor-biometric-init');

            const result = await performBiometricAuth(
              'Authenticate to resume Forecura Health Signals'
            );

            if (!result.success) {

              console.warn(
                '[Security] Biometric authentication failed'
              );

              window.location.href = '/login';

              return;
            }

            console.log(
              '[Security] Biometric authentication successful'
            );

          } catch (authError) {

            console.error(
              '[Security] Re-authentication error:',
              authError
            );

            window.location.href = '/login';
          }
        }
      });

      App.addListener('backButton', ({ canGoBack }) => {
        if (!canGoBack) {
          App.exitApp();
        } else {
          window.history.back();
        }
      });
    }

    console.log('Capacitor initialization complete');
  } catch (error) {
    console.error('Error initializing Capacitor:', error);
  }
};

/**
 * Check if running on a native platform
 */
export const isNative = () => Capacitor.isNativePlatform();

/**
 * Get the current platform
 */
export const getPlatform = () => Capacitor.getPlatform();

/**
 * Check if a specific plugin is available
 */
export const isPluginAvailable = (pluginName: string) => 
  Capacitor.isPluginAvailable(pluginName);

/**
 * Get cached biometric availability (for quick checks without async)
 */
export const isBiometricAvailable = () => window.__BIOMETRIC_AVAILABLE__ === true;

/**
 * Get the biometric initialization result
 */
export const getBiometricInitResult = () => window.__BIOMETRIC_INIT_RESULT__;
