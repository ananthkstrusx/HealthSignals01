# iOS Login Issue - Solution

## The Problem
The app is configured for **development mode** with hot-reload, which causes authentication issues on iOS. For production iOS builds (TestFlight/App Store), you need to use the production configuration.

## Solution: Switch to Production Configuration

### Step 1: Update Capacitor Configuration

**Before building for App Store/TestFlight:**

1. Temporarily rename your files:
   ```bash
   mv capacitor.config.ts capacitor.config.dev.ts
   mv capacitor.config.production.ts capacitor.config.ts
   ```

2. Build your app:
   ```bash
   npm run build
   npx cap sync ios
   ```

3. Open in Xcode and archive:
   ```bash
   npx cap open ios
   ```

### Step 2: Configure Supabase Auth URLs

In your Supabase Dashboard, go to **Authentication > URL Configuration** and add:

**Redirect URLs:**
- `https://d25f9226-8e6c-4d08-825c-e4cd25affa8a.lovableproject.com/**`
- `app.lovable.d25f92268e6c4d08825ce4cd25affa8a:///**` (for deep linking)

**Site URL:**
- Set to your production URL or `https://d25f9226-8e6c-4d08-825c-e4cd25affa8a.lovableproject.com`

### Step 3: Configure iOS Network Security (CRITICAL for Edge Functions)

In Xcode, open `ios/App/App/Info.plist` and add these configurations:

**1. URL Scheme (for deep linking):**
```xml
<key>CFBundleURLTypes</key>
<array>
  <dict>
    <key>CFBundleURLSchemes</key>
    <array>
      <string>app.lovable.d25f92268e6c4d08825ce4cd25affa8a</string>
    </array>
  </dict>
</array>
```

**2. App Transport Security (CRITICAL - allows Supabase API calls):**
```xml
<key>NSAppTransportSecurity</key>
<dict>
  <key>NSExceptionDomains</key>
  <dict>
    <key>supabase.co</key>
    <dict>
      <key>NSIncludesSubdomains</key>
      <true/>
      <key>NSExceptionAllowsInsecureHTTPLoads</key>
      <false/>
      <key>NSExceptionRequiresForwardSecrecy</key>
      <false/>
      <key>NSExceptionMinimumTLSVersion</key>
      <string>TLSv1.2</string>
    </dict>
  </dict>
</dict>
```

**Why this is needed:** iOS blocks network requests to certain domains by default. The App Transport Security (ATS) configuration explicitly allows your app to communicate with Supabase's servers, including edge functions.

## Why This Happens

- **Development Config**: Uses live server URL for hot-reload debugging
- **Production Config**: Uses bundled app files with proper session storage
- **iOS Requirement**: Native apps need proper session persistence (now using Capacitor Preferences)

## Testing

After making these changes:
1. Build a new version: `npm run build`
2. Sync to iOS: `npx cap sync ios`
3. Test in Xcode or on a physical device
4. Login should now work with proper session persistence

## Troubleshooting

### Error: "FunctionsFetchError" or "Failed to send a request to the Edge Function"

This error occurs when iOS blocks network requests to Supabase. **Solution:**

1. Open Xcode → `ios/App/App/Info.plist`
2. Add the App Transport Security configuration from Step 3 above
3. Clean build: In Xcode, go to Product → Clean Build Folder (Cmd+Shift+K)
4. Rebuild and run the app

### Login not persisting after app restart

Make sure the Capacitor Preferences storage is properly configured (already done in `src/integrations/supabase/client.ts`).

## After App Store Upload

Restore your development configuration:
```bash
mv capacitor.config.ts capacitor.config.production.ts
mv capacitor.config.dev.ts capacitor.config.ts
```

---

**Need Help?** Check the [Capacitor iOS documentation](https://capacitorjs.com/docs/ios/configuration) or Supabase authentication docs.
