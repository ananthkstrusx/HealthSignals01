# Mobile App Setup Guide - iOS & Android

Your Forecura Health Connect app is now ready for iOS and Android deployment using Capacitor!

## Prerequisites

- **Node.js** (v16 or higher)
- **Git** for version control
- **For iOS**: Mac with Xcode installed
- **For Android**: Android Studio installed

## Quick Start

### 1. Export to GitHub

1. Click the **"Export to Github"** button in Lovable
2. Clone your repository locally:
   ```bash
   git clone [your-repo-url]
   cd [your-repo-name]
   ```

### 2. Install Dependencies

```bash
npm install
```

### 3. Build the Web App

```bash
npm run build
```

### 4. Add Native Platforms

For iOS (Mac only):
```bash
npx cap add ios
```

For Android:
```bash
npx cap add android
```

### 5. Sync Capacitor

After adding platforms, sync your web code:
```bash
npx cap sync
```

**Important**: Run `npx cap sync` every time you:
- Make code changes and want to test on device
- Update Capacitor plugins
- Modify the capacitor.config.ts file

### 6. Open in Native IDE

For iOS:
```bash
npx cap open ios
```
This opens Xcode where you can build and run on simulator/device.

For Android:
```bash
npx cap open android
```
This opens Android Studio where you can build and run on emulator/device.

## Development Workflow

### Testing Changes

1. Make your code changes in the project
2. Build the web app: `npm run build`
3. Sync to native platforms: `npx cap sync`
4. The app will automatically reload in your IDE

### Running on Devices

**iOS (Xcode)**:
1. Connect your iOS device via USB
2. Select your device in Xcode
3. Click the Play button to build and run

**Android (Android Studio)**:
1. Enable Developer Options on your Android device
2. Enable USB Debugging
3. Connect via USB
4. Select your device in Android Studio
5. Click Run

### Running on Emulators/Simulators

```bash
# Android
npx cap run android

# iOS (Mac only)
npx cap run ios
```

## Live Development Mode

Your app is currently configured with live reload from the Lovable preview URL. This means:
- ✅ You can test immediately on devices without rebuilding
- ✅ Changes in Lovable reflect instantly on device
- ⚠️ Requires internet connection on device
- ⚠️ For production, you'll want to build and deploy standalone

### Switching to Production Mode

When ready for production deployment, update `capacitor.config.ts`:

```typescript
const config: CapacitorConfig = {
  appId: 'app.lovable.d25f92268e6c4d08825ce4cd25affa8a',
  appName: 'smartforecura-health-connect',
  webDir: 'dist',
  // Remove the server section for production
  // server: {
  //   url: '...',
  //   cleartext: true
  // }
};
```

Then rebuild and sync:
```bash
npm run build
npx cap sync
```

## Native Features Configured

The app is pre-configured with these Capacitor plugins:

- ✅ **Status Bar** - Custom status bar styling
- ✅ **Splash Screen** - Branded launch screen
- ✅ **Keyboard** - Smart keyboard handling
- ✅ **App** - App state management & back button
- ✅ **Camera** - Photo capture capabilities
- ✅ **Filesystem** - File operations
- ✅ **Haptics** - Touch feedback
- ✅ **Local Notifications** - Push notifications
- ✅ **Network** - Connection status
- ✅ **Preferences** - Secure storage
- ✅ **Device** - Device information

## Troubleshooting

### Build Errors

If you get build errors after syncing:
1. Clean build folders: `npx cap sync --clean`
2. Update Capacitor: `npm install @capacitor/core@latest @capacitor/cli@latest`
3. Re-add platforms if needed

### iOS Signing Issues

For iOS, you'll need:
1. Apple Developer Account
2. Valid signing certificate
3. Provisioning profile configured in Xcode

### Android Build Issues

Ensure you have:
1. Android SDK installed
2. Build tools version 33 or higher
3. Java JDK 11 or higher

## App Store Deployment

### iOS App Store

1. Configure signing in Xcode
2. Create app in App Store Connect
3. Archive and upload via Xcode

### Google Play Store

1. Generate signed APK/AAB in Android Studio
2. Create app in Google Play Console
3. Upload and publish

## Support & Resources

- [Capacitor Documentation](https://capacitorjs.com/docs)
- [iOS Setup Guide](https://capacitorjs.com/docs/ios)
- [Android Setup Guide](https://capacitorjs.com/docs/android)
- [Lovable Mobile Docs](https://docs.lovable.dev/features/mobile)

## Configuration Files

- `capacitor.config.ts` - Main Capacitor configuration
- `src/utils/capacitor-init.ts` - Native plugin initialization
- `index.html` - Mobile-optimized viewport & safe areas
- `vite.config.ts` - Build configuration

Your app is fully configured and ready to run on iOS and Android! 🚀
