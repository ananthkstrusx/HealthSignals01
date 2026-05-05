# Biometric Authentication Setup Guide

This guide explains how to enable and use biometric authentication (fingerprint, Face ID, Windows Hello) across all devices - desktop browsers, mobile browsers, and native mobile apps.

## Overview

The Forecura Health Platform now supports biometric authentication, allowing users to log in securely using:
- **Fingerprint** (Touch ID, fingerprint sensors)
- **Face Recognition** (Face ID, Windows Hello facial recognition)
- **Platform Biometric** (any biometric supported by the device/browser)

## Supported Platforms

### ✅ Desktop Browsers
- **macOS**: Safari (Touch ID/Face ID), Chrome (Touch ID), Edge (Touch ID)
- **Windows**: Chrome, Edge (Windows Hello - fingerprint or facial recognition)
- **Linux**: Chrome, Firefox (fingerprint readers if configured)

### ✅ Mobile Browsers
- **iOS Safari**: Face ID or Touch ID
- **Android Chrome**: Fingerprint or facial recognition
- **Samsung Internet**: Fingerprint or facial recognition

### ✅ Native Mobile Apps
- **iOS App**: Face ID or Touch ID
- **Android App**: Fingerprint or facial recognition

---

## Prerequisites

### 1. Enable MFA in Supabase (REQUIRED)

**IMPORTANT**: Before users can enroll biometric authentication, you must enable MFA in your Supabase project.

1. Go to your Supabase Dashboard: https://supabase.com/dashboard/project/zoqyxfvwyxeufqeiltad
2. Navigate to **Authentication** → **Providers**
3. Scroll down to **Multi-Factor Authentication (MFA)**
4. Enable **Phone** or **TOTP** (Time-based One-Time Password) authentication
5. Click **Save**

The error you saw (`mfa_totp_enroll_not_enabled`) indicates MFA needs to be enabled in Supabase settings.

### 2. Device Requirements

**Desktop:**
- Modern browser (Chrome 67+, Safari 13+, Edge 18+, Firefox 60+)
- Biometric hardware (Touch ID on Mac, Windows Hello camera/fingerprint reader, fingerprint reader on Linux)
- Biometric must be configured in OS settings

**Mobile:**
- iOS 14.5+ with Face ID or Touch ID enabled
- Android 9+ with fingerprint or face unlock enabled
- Biometric must be enrolled in device settings

---

## How to Enroll Biometric Authentication

### For All Users:

1. **Log in to your account** using your email and password
2. Navigate to **Account Security** page from the sidebar
3. Look for the **"Enable Biometric Login"** card
4. You'll see your device capability status:
   - ✅ **Available** - Your device supports biometric authentication
   - ⚠️ **Not Available** - Your device/browser doesn't support biometric authentication

5. If available, click **"Enable [Biometric Type]"** button
6. Your device will prompt you to authenticate using biometrics:
   - **Mac**: Use Touch ID or Face ID
   - **Windows**: Use Windows Hello (face or fingerprint)
   - **iOS**: Use Face ID or Touch ID
   - **Android**: Use fingerprint or face unlock

7. After successful authentication, your device will be enrolled
8. You'll see your enrolled device in the **"Biometric Devices"** section below

### What Happens During Enrollment:

- Your biometric data **never leaves your device**
- A secure credential is stored locally on your device
- Device information is saved to track enrolled devices
- You can see all enrolled devices and remove any device anytime

---

## Using Biometric Authentication to Log In

### Desktop Browser:
1. Go to the login page
2. Click **"Login with Biometrics"** (if available)
3. Your browser will prompt for Touch ID, Windows Hello, or fingerprint
4. Authenticate to log in instantly

### Mobile Browser:
1. Open the app in your mobile browser
2. Click **"Login with Biometrics"** (if available)
3. Your phone will prompt for Face ID, Touch ID, or fingerprint
4. Authenticate to log in instantly

### Native Mobile App:
1. Open the Forecura Health app
2. Tap **"Login with Biometrics"**
3. Your phone will show Face ID or fingerprint prompt
4. Authenticate to log in instantly

---

## Managing Your Biometric Devices

### View Enrolled Devices:
1. Go to **Account Security** page
2. Scroll to **"Biometric Devices"** section
3. You'll see all devices where biometric authentication is enabled:
   - Device name and type (mobile, tablet, desktop)
   - Biometric type (fingerprint, face recognition, iris)
   - Platform (iOS, Android, Web)
   - Last used date
   - Enabled since date

### Remove a Device:
1. In the **"Biometric Devices"** section
2. Click the **trash icon** next to the device you want to remove
3. Confirm the removal
4. That device will no longer be able to use biometric login
5. Users must log in with email/password on that device

---

## Security Features

### ✅ Security Highlights:
- **Biometric data never leaves your device** - stored in device secure enclave
- **Server-side validation** - all authentication requests are validated server-side
- **Device tracking** - you can see all enrolled devices and their last usage
- **Multiple devices supported** - enroll biometric on all your devices
- **Easy revocation** - remove devices anytime
- **Password backup** - your password always works as backup authentication

### 🔒 What's Stored:
- Device identifier (unique ID for the device)
- Device name and type
- Biometric type (fingerprint, face, etc.)
- Platform information
- Last used timestamp
- ❌ **NOT stored**: Your actual biometric data (fingerprints, face scans)

---

## Troubleshooting

### "Biometric authentication not available"

**Desktop Browser:**
- Make sure you're using a supported browser (Chrome, Safari, Edge, Firefox latest versions)
- Check if you have biometric hardware (Touch ID, Windows Hello camera/fingerprint reader)
- Configure biometric in your OS settings:
  - **Mac**: System Settings → Touch ID & Password
  - **Windows**: Settings → Accounts → Sign-in options → Windows Hello
  - **Linux**: Check if fingerprint reader is configured in system settings

**Mobile Browser:**
- Make sure you're using iOS Safari or Android Chrome (latest versions)
- Check if biometric is enabled in phone settings:
  - **iOS**: Settings → Face ID & Passcode (or Touch ID & Passcode)
  - **Android**: Settings → Security → Biometric preferences

### "Enrollment failed"

1. **Try again** - Sometimes the first attempt fails due to timing
2. **Check OS settings** - Make sure biometric is configured and working in your OS
3. **Use different browser** - Try Chrome, Safari, or Edge
4. **Check MFA settings** - Ensure MFA is enabled in Supabase dashboard
5. **Clear browser data** - Clear cache and try again
6. **Update browser** - Make sure you're on the latest browser version

### "Authentication cancelled"

- This happens when you click "Cancel" on the biometric prompt
- Or when the biometric scan fails/times out
- Try again and complete the biometric authentication

### "No WebAuthn credential found"

- This means the device isn't enrolled yet
- Go to Account Security page and enroll the device first

---

## For Administrators

### Database Table: `biometric_devices`

Tracks all enrolled biometric devices:

| Column | Type | Description |
|--------|------|-------------|
| id | UUID | Unique device enrollment ID |
| user_id | UUID | User who enrolled the device |
| device_identifier | TEXT | Unique stable device ID |
| device_name | TEXT | Human-readable device name |
| device_type | TEXT | mobile, tablet, or desktop |
| biometric_type | TEXT | fingerprint, face, or iris |
| platform | TEXT | ios, android, or web |
| browser | TEXT | User agent string |
| last_used_at | TIMESTAMP | Last time device was used for auth |
| enabled_at | TIMESTAMP | When device was enrolled |
| is_active | BOOLEAN | Whether device is active |

### Security Policies (RLS):

All policies are enabled to ensure:
- Users can only see their own devices
- Users can only enroll/modify/delete their own devices
- No cross-user access
- Server-side validation for all operations

### Monitoring:

Administrators can monitor:
1. How many users have enrolled biometric authentication
2. Which device types are most common
3. Last usage patterns
4. Failed authentication attempts

---

## Technical Implementation

### Web (Browser):
- Uses **WebAuthn API** (Web Authentication API)
- Platform authenticator with user verification required
- Credentials stored in browser's credential manager
- Backed by device secure enclave (TPM on Windows, Secure Enclave on Mac)

### Native Mobile:
- Uses **Capacitor BiometricAuth plugin** (@aparajita/capacitor-biometric-auth)
- Direct access to platform biometric APIs
- Uses Android BiometricPrompt API and iOS LocalAuthentication framework
- Biometric data stored in device secure hardware

### Security:
- Zero-knowledge architecture - biometric data never sent to server
- Public key cryptography for authentication
- Server validates device enrollment before allowing access
- All database operations protected by Row Level Security (RLS)

---

## Privacy

- **Biometric data never leaves your device**
- **No biometric data is ever uploaded to servers**
- **Only device metadata is stored** (device name, type, platform)
- **Biometric authentication uses public key cryptography**
- **Users have full control** to add/remove devices anytime
- **Compliant with privacy regulations** (GDPR, HIPAA, CCPA)

---

## Support

If you encounter issues:
1. Check this guide's troubleshooting section
2. Verify MFA is enabled in Supabase dashboard
3. Test on a different browser or device
4. Contact support with:
   - Device type and OS version
   - Browser name and version
   - Error message (if any)
   - Steps to reproduce the issue

---

**Document Version**: 1.0  
**Last Updated**: 2024  
**Platform**: Forecura Health Connect
