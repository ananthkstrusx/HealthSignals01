

# Make All Pages App Store Submission Ready (iOS & Android)

## Current State

Your project already has solid Capacitor infrastructure:
- `MobileWrapper` and `AppStoreOptimizations` components wrapping the entire app
- Safe area insets configured in `index.html`, CSS, and components
- Touch targets (44px min) enforced via CSS media queries
- `viewport-fit=cover` set in the viewport meta tag
- Device detection with `useMobileDetection` hook
- Capacitor config for both iOS and Android with splash screen, status bar, and keyboard handling

## Remaining Gaps for App Store Submission

### 1. Global Native App CSS Hardening
**File:** `src/index.css`
- Add `.native-app` and `.capacitor-app` scoped styles for:
  - Disable rubber-band/bounce scrolling (`overscroll-behavior: none`)
  - Disable long-press callout and text selection on non-input elements
  - Ensure all interactive elements have `cursor: pointer` and `-webkit-tap-highlight-color: transparent`
  - Force `touch-action: manipulation` globally to prevent 300ms tap delay
  - Fix 100vh issue on mobile with `height: 100dvh` fallback
  - Add bottom nav safe area padding for pages with fixed bottom elements

### 2. AppLayout Notch/Island Awareness
**File:** `src/components/layout/AppLayout.tsx`
- Ensure the header accounts for Dynamic Island / notch on iOS when in native mode
- Add `env(safe-area-inset-top)` padding to the sticky header explicitly for native apps
- Ensure the main content area doesn't clip behind system navigation bars on Android

### 3. AppStoreOptimizations Enhancements
**File:** `src/components/mobile/AppStoreOptimizations.tsx`
- Add accessibility labels (`aria-label`) enforcement hint for screen readers (App Store review checks)
- Disable pull-to-refresh browser behavior in native mode (conflicts with native scroll)
- Set `overscroll-behavior: none` on the document body for native apps
- Add `apple-mobile-web-app-status-bar-style` to `black-translucent` dynamically for full-screen feel

### 4. MobileWrapper Scroll Fix
**File:** `src/components/mobile/MobileWrapper.tsx`
- Apply `overflow: hidden` on the root container and `overflow-y: auto` on the scrollable content to prevent bounce artifacts on iOS
- Add `-webkit-overflow-scrolling: touch` for smooth momentum scrolling

### 5. Capacitor Config Polish
**File:** `capacitor.config.ts`
- Update `appName` from `'Forecura Health Connect'` to match the manifest `short_name` consistently
- Ensure `webContentsDebuggingEnabled: false` for production builds (already set, verify)
- Add `allowNavigation` to restrict navigation to your own domain only (Apple requires this)

### 6. Index.html App Store Meta Tags
**File:** `index.html`
- Add `<meta name="apple-itunes-app" content="app-id=YOUR_APP_ID">` smart banner (once you have an App Store ID)
- Ensure the duplicate `apple-mobile-web-app-status-bar-style` meta tags are consolidated (currently two: lines 13 and 25)
- Add `<link rel="apple-touch-startup-image">` for launch screen on iOS PWA/Capacitor hybrid

### 7. Production Config Alignment
**File:** `capacitor.config.production.ts`
- Add `allowNavigation` whitelist matching the dev config
- Remove the `server.url` block for true offline/bundled builds (add a comment toggle as it currently loads from web)

## Summary of Changes

| File | Change |
|------|--------|
| `src/index.css` | Add `.native-app` / `.capacitor-app` styles for bounce, tap, scroll, dvh |
| `src/components/layout/AppLayout.tsx` | Native-aware header padding, Android nav bar clearance |
| `src/components/mobile/AppStoreOptimizations.tsx` | Pull-to-refresh disable, overscroll, accessibility hints |
| `src/components/mobile/MobileWrapper.tsx` | iOS scroll bounce fix, momentum scrolling |
| `capacitor.config.ts` | Add `allowNavigation`, verify debug off |
| `capacitor.config.production.ts` | Add `allowNavigation`, add offline toggle comment |
| `index.html` | Fix duplicate meta tags, add launch image link |

These changes ensure all pages render correctly within the native WebView shell, respect device safe areas universally, and meet Apple/Google's UX guidelines for app store review.

