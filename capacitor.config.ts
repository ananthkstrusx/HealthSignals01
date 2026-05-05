import { CapacitorConfig } from '@capacitor/cli';

/**
 * DEVELOPMENT CAPACITOR CONFIGURATION
 * 
 * This config uses a live server URL for hot-reload during development.
 * The app loads from the Lovable preview URL, allowing instant updates.
 * 
 * For production builds, use capacitor.config.production.ts
 */

const config: CapacitorConfig = {
  appId: 'app.lovable.d25f92268e6c4d08825ce4cd25affa8a',
  appName: 'Forecura Health Connect',
  webDir: 'dist',
  server: {
    // Development: Live reload from Lovable preview
    // Production: Remove this block to bundle web assets
    url: 'https://d25f9226-8e6c-4d08-825c-e4cd25affa8a.lovableproject.com?forceHideBadge=true&appVersion=2.0.3',
    cleartext: true,
    iosScheme: 'capacitor',
    allowNavigation: [
      'https://*.lovableproject.com',
      'https://*.lovable.app',
      'https://*.supabase.co',
      'https://*.supabase.in',
    ],
  },
  plugins: {
    SplashScreen: {
      launchShowDuration: 2000,
      launchAutoHide: true,
      backgroundColor: '#262683',
      androidSplashResourceName: 'splash',
      androidScaleType: 'CENTER_CROP',
      showSpinner: false,
      androidSpinnerStyle: 'large',
      iosSpinnerStyle: 'small',
      spinnerColor: '#ffffff',
      splashFullScreen: true,
      splashImmersive: true,
    },
    StatusBar: {
      style: 'DARK',
      backgroundColor: '#262683',
    },
    Keyboard: {
      resize: 'body',
      style: 'DARK',
      resizeOnFullScreen: true,
    },
    // Biometric authentication plugin configuration
    BiometricAuth: {
      // iOS specific settings
      allowDeviceCredential: true,
      iosFallbackTitle: 'Use Passcode',
      // Android specific settings
      androidTitle: 'Forecura Authentication',
      androidSubtitle: 'Verify your identity to continue',
      androidConfirmationRequired: false,
      androidBiometryStrength: 'strong',
    },
  },
  android: {
    buildOptions: {
      keystorePath: undefined,
      keystorePassword: undefined,
      keystoreAlias: undefined,
      keystoreAliasPassword: undefined,
      releaseType: 'AAB' // Use AAB for Google Play Store
    },
    webContentsDebuggingEnabled: false,
    appendUserAgent: 'ForecuraHealth/2.0.3',
    allowMixedContent: false,
  },
  ios: {
    contentInset: 'automatic',
    preferredContentMode: 'mobile',
    limitsNavigationsToAppBoundDomains: false,
    allowsLinkPreview: false,
    appendUserAgent: 'ForecuraHealth/2.0.3',
    backgroundColor: '#262683',
  }
};

export default config;
