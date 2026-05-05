import { CapacitorConfig } from '@capacitor/cli';

/**
 * PRODUCTION CAPACITOR CONFIGURATION
 * 
 * USE THIS CONFIG FOR:
 * - App Store builds (iOS)
 * - Google Play Store builds (Android)
 * - TestFlight builds
 * - Production releases
 * 
 * DEPLOYMENT OPTIONS:
 * 
 * OPTION A - OTA Updates (Current):
 *   Keep the server.url to load from the web. This allows:
 *   - Instant bug fixes without app store review
 *   - Faster iteration on features
 *   - Requires internet connection
 * 
 * OPTION B - Fully Bundled (Offline):
 *   Remove the entire `server` block to bundle web assets.
 *   The app will use files from the `dist` folder:
 *   - Works completely offline
 *   - Requires app store update for any changes
 *   - Best for apps needing full offline capability
 * 
 * HOW TO USE:
 * 1. When ready to build for App Store:
 *    - Temporarily rename capacitor.config.ts to capacitor.config.dev.ts
 *    - Rename this file to capacitor.config.ts
 * 2. Build your app: npm run build
 * 3. Sync to iOS: npx cap sync ios
 * 4. Open in Xcode: npx cap open ios
 * 5. Archive and upload to App Store
 * 6. After uploading, restore the dev config for development
 * 
 * IMPORTANT: 
 * - For OPTION B (offline), comment out or remove the entire `server` block
 * - Keep your development config (capacitor.config.ts) for daily work
 */

const config: CapacitorConfig = {
  appId: 'app.lovable.d25f92268e6c4d08825ce4cd25affa8a',
  appName: 'Forecura Health Connect',
  webDir: 'dist',
  
  // OPTION A: OTA Updates - Load from web (current approach)
  // Comment this entire `server` block out for OPTION B (fully bundled/offline)
  server: {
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
    // Biometric authentication for native apps
    BiometricAuth: {
      allowDeviceCredential: true,
      iosFallbackTitle: 'Use Passcode',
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
      releaseType: 'AAB' // Use AAB for Google Play Store submission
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
