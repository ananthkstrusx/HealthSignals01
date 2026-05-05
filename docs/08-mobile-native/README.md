# Mobile Native Documentation

## Overview

The Forecura platform supports native iOS and Android applications built with Capacitor. This section covers platform-specific implementations, biometric authentication, and native capabilities.

---

## Documentation Index

| Module | Description |
|--------|-------------|
| [iOS Integration](./ios-integration.md) | iOS-specific features |
| [Android Integration](./android-integration.md) | Android-specific features |
| [Biometric Authentication](./biometric-authentication.md) | Face ID, Touch ID, fingerprint |

---

## Capacitor Configuration

```json
// capacitor.config.json
{
  "appId": "com.forecura.app",
  "appName": "Forecura",
  "webDir": "dist",
  "bundledWebRuntime": false,
  "plugins": {
    "SplashScreen": {
      "launchAutoHide": false
    },
    "PushNotifications": {
      "presentationOptions": ["badge", "sound", "alert"]
    },
    "Camera": {
      "permissions": ["camera"]
    }
  }
}
```

---

## Native Plugins Used

| Plugin | Purpose |
|--------|---------|
| `@capacitor/camera` | Photo/video capture |
| `@capacitor/preferences` | Secure storage |
| `@capacitor/push-notifications` | Push notifications |
| `@capacitor/network` | Network status |
| `@capacitor/haptics` | Haptic feedback |
| `@aparajita/capacitor-biometric-auth` | Biometrics |

---

## Platform Detection

```typescript
// src/utils/platformUtils.ts
import { Capacitor } from '@capacitor/core';

export const platformInfo = {
  isNative: Capacitor.isNativePlatform(),
  platform: Capacitor.getPlatform(), // 'ios' | 'android' | 'web'
  isIOS: Capacitor.getPlatform() === 'ios',
  isAndroid: Capacitor.getPlatform() === 'android',
  isWeb: Capacitor.getPlatform() === 'web'
};
```
