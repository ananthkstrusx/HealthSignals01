# iOS App Store Deployment Guide

## ✅ Completed Steps

- [x] Fixed all dynamic Capacitor imports (Camera, Haptics, StatusBar)
- [x] Fixed ECG device integration dynamic imports
- [x] Fixed biomarker ML fine-tuning dynamic imports
- [x] Fixed CVD API service dynamic imports

## 📋 Remaining Steps for App Store Deployment

### Step 1: Create iOS App Icons

**Required Sizes:**
- 1024x1024 (App Store)
- 180x180 (iPhone App iOS 14+)
- 167x167 (iPad Pro)
- 152x152 (iPad, iPad mini)
- 120x120 (iPhone)
- 87x87 (iPhone Notification)
- 80x80 (iPad Notification)
- 76x76 (iPad App)
- 60x60 (iPhone Notification)
- 58x58 (iPhone Settings)
- 40x40 (Spotlight)
- 29x29 (Settings)
- 20x20 (Notification)

**How to Generate:**
1. Create a 1024x1024 master icon (PNG, no transparency)
2. Use a tool like [AppIcon.co](https://www.appicon.co) or [MakeAppIcon](https://makeappicon.com) to generate all sizes
3. Place generated icons in `ios/App/App/Assets.xcassets/AppIcon.appiconset/`

**Icon Requirements:**
- No transparency (alpha channel)
- Square (1:1 aspect ratio)
- PNG format
- RGB color space
- Professional, clear design representing your health app

### Step 2: Add Privacy Descriptions to Info.plist

**Location:** `ios/App/App/Info.plist`

Add these entries before the closing `</dict>` tag:

```xml
<!-- Camera Permission -->
<key>NSCameraUsageDescription</key>
<string>We need camera access to scan biomarkers and capture health data using your device's camera.</string>

<!-- Photo Library Permission -->
<key>NSPhotoLibraryUsageDescription</key>
<string>We need photo library access to save your biomarker scan results and health reports.</string>

<!-- Photo Library Add Permission (iOS 11+) -->
<key>NSPhotoLibraryAddUsageDescription</key>
<string>We need permission to save health scan results to your photo library.</string>

<!-- Health Data Permission (if using HealthKit) -->
<key>NSHealthShareUsageDescription</key>
<string>We need access to read your health data to provide comprehensive health insights.</string>

<key>NSHealthUpdateUsageDescription</key>
<string>We need permission to save health data to your Health app for tracking your wellness.</string>

<!-- Microphone Permission (if using speech analysis) -->
<key>NSMicrophoneUsageDescription</key>
<string>We need microphone access for speech analysis features in AI neuropsychiatric assessments.</string>

<!-- Location Permission (if needed) -->
<key>NSLocationWhenInUseUsageDescription</key>
<string>We use your location to provide location-based health services and emergency assistance.</string>

<!-- Face ID Permission (if using biometric auth) -->
<key>NSFaceIDUsageDescription</key>
<string>We use Face ID to securely authenticate and protect your health data.</string>

<!-- Bluetooth Permission (if using health devices) -->
<key>NSBluetoothAlwaysUsageDescription</key>
<string>We need Bluetooth access to connect to your health monitoring devices.</string>
```

### Step 3: Create iOS Splash Screens

**Required:**
- Launch Storyboard (recommended, adaptive for all devices)
- OR Static launch images for each device size

**Recommended Approach:**
1. Create a launch storyboard in Xcode:
   - Open `ios/App/App.xcodeproj` in Xcode
   - Navigate to App > Assets.xcassets
   - Create a new Image Set for your splash logo
   - Design a simple, clean splash screen with your logo
   - Use Auto Layout for proper scaling

**Alternative (Static Images):**
- 2732x2732 (iPad Pro 12.9")
- 2048x2732 (iPad Pro 12.9")
- 1668x2388 (iPad Pro 11")
- 1668x2224 (iPad Pro 10.5")
- 1536x2048 (iPad)
- 1242x2688 (iPhone 11 Pro Max, XS Max)
- 1125x2436 (iPhone 11 Pro, X, XS)
- 750x1334 (iPhone 8, 7, 6s)
- 1242x2208 (iPhone 8 Plus, 7 Plus, 6s Plus)

### Step 4: Configure Production Build

**Create:** `capacitor.config.production.ts`

```typescript
import { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'app.lovable.d25f92268e6c4d08825ce4cd25affa8a',
  appName: 'smartforecura-health-connect',
  webDir: 'dist',
  // REMOVE or comment out server config for production builds
  // server: {
  //   url: 'https://...',
  //   cleartext: true
  // },
  plugins: {
    SplashScreen: {
      launchShowDuration: 2000,
      launchAutoHide: true,
      backgroundColor: '#262683',
      androidSplashResourceName: 'splash',
      androidScaleType: 'CENTER_CROP',
      showSpinner: false,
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
  },
  ios: {
    contentInset: 'automatic',
  }
};

export default config;
```

**Production Build Commands:**
```bash
# Build web app
npm run build

# Copy production config (when ready for production)
cp capacitor.config.production.ts capacitor.config.ts

# Sync to iOS
npx cap sync ios

# Open in Xcode for final build
npx cap open ios
```

### Step 5: Xcode Project Configuration

**In Xcode:**

1. **Signing & Capabilities:**
   - Select your Development Team
   - Configure Bundle Identifier: `app.lovable.d25f92268e6c4d08825ce4cd25affa8a`
   - Enable automatic signing (or configure manual signing)
   - Add capabilities as needed:
     - Push Notifications (if using)
     - HealthKit (if using)
     - Background Modes (if needed)

2. **Build Settings:**
   - Deployment Target: iOS 13.0 or higher
   - Supported Devices: iPhone & iPad (Universal)
   - Build Configuration: Release
   - Enable Bitcode: NO (Capacitor apps don't need it)

3. **General:**
   - Display Name: "Forecura Health Connect" (or your preferred name)
   - Version: 1.0.0
   - Build: 1

4. **Info Tab:**
   - Verify all privacy descriptions are present
   - Set supported orientations
   - Configure URL schemes if needed

### Step 6: App Store Connect Setup

1. **Create App Record:**
   - Log in to [App Store Connect](https://appstoreconnect.apple.com)
   - Create new app with Bundle ID: `app.lovable.d25f92268e6c4d08825ce4cd25affa8a`
   - Fill in app metadata:
     - App Name
     - Subtitle
     - Description
     - Keywords
     - Screenshots (required for all device sizes)
     - App Preview video (optional but recommended)
     - Category: Medical or Health & Fitness

2. **Prepare Screenshots:**
   - iPhone 6.7" (1290x2796) - iPhone 14 Pro Max
   - iPhone 6.5" (1242x2688) - iPhone 11 Pro Max, XS Max
   - iPhone 5.5" (1242x2208) - iPhone 8 Plus
   - iPad Pro 12.9" (2048x2732)
   - iPad Pro 11" (1668x2388)

3. **App Review Information:**
   - Test account credentials (if app requires login)
   - Contact information
   - Notes for reviewer explaining health features

### Step 7: Final Build & Submit

```bash
# 1. Ensure production config is active
# 2. Build in Xcode
Product > Archive

# 3. In Organizer:
# - Validate App
# - Distribute App > App Store Connect
# - Upload to App Store

# 4. In App Store Connect:
# - Select build
# - Complete all metadata
# - Submit for Review
```

## ⚠️ Important Notes

1. **Development vs Production:**
   - Keep `capacitor.config.ts` with live reload URL for development
   - Use `capacitor.config.production.ts` only when building for App Store
   - Don't commit production config changes that break dev environment

2. **Health Data Compliance:**
   - Your app handles sensitive health data
   - Apple requires explicit privacy descriptions
   - May require additional review for medical apps
   - Consider HIPAA compliance documentation

3. **Testing Requirements:**
   - Test on real iOS devices before submission
   - Test all camera and health scanning features
   - Verify all permissions work correctly
   - Test offline functionality

4. **App Review Guidelines:**
   - Medical apps may have longer review times
   - Prepare detailed explanation of health features
   - Include medical disclaimers if required
   - Provide test data/accounts for reviewers

## 🔍 Pre-Submission Checklist

- [ ] All dynamic imports converted to static imports ✅
- [ ] App icons created and added to Xcode project
- [ ] Launch screens configured
- [ ] Info.plist privacy descriptions added
- [ ] Production build configuration tested
- [ ] Code signing configured in Xcode
- [ ] App tested on real iOS devices
- [ ] All features working without live reload
- [ ] Screenshots prepared for all device sizes
- [ ] App Store metadata completed
- [ ] TestFlight build uploaded and tested
- [ ] App submitted for review

## 📞 Support

If you encounter issues:
1. Check Xcode build logs for specific errors
2. Verify all Capacitor plugins are iOS-compatible
3. Test on multiple iOS versions
4. Review Apple's [App Store Review Guidelines](https://developer.apple.com/app-store/review/guidelines/)

## 🎯 Next Steps

1. **Immediate:** Add Info.plist privacy descriptions
2. **Short-term:** Create app icons and splash screens
3. **Before submission:** Create production config and test thoroughly
4. **For review:** Prepare App Store metadata and screenshots
