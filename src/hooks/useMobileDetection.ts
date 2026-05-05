
import { useState, useEffect } from 'react';
import { Capacitor } from '@capacitor/core';

export interface MobileDetection {
  isMobile: boolean;
  isNative: boolean;
  isIOS: boolean;
  isAndroid: boolean;
  isTablet: boolean;
  isPWA: boolean;
  deviceType: 'mobile' | 'tablet' | 'desktop';
  androidVersion?: string;
  isSamsung: boolean;
  samsungModel?: string;
  webViewVersion?: string;
  iosVersion?: string;
  iphoneModel?: string;
  isIPhone12Plus: boolean;
  supportsAdvancedCamera: boolean;
  isIPad: boolean;
  isMacSafari: boolean;
  isIPadOrMac: boolean;
}

export const useMobileDetection = (): MobileDetection => {
  const [detection, setDetection] = useState<MobileDetection>({
    isMobile: false,
    isNative: false,
    isIOS: false,
    isAndroid: false,
    isTablet: false,
    isPWA: false,
    deviceType: 'desktop',
    isSamsung: false,
    isIPhone12Plus: false,
    supportsAdvancedCamera: false,
    isIPad: false,
    isMacSafari: false,
    isIPadOrMac: false,
  });

  useEffect(() => {
    const userAgent = navigator.userAgent;
    
    // Detect iPad even when iPadOS 13+ reports as macOS
    const isIPadOS13Plus = /Macintosh/.test(userAgent) && 
                           navigator.maxTouchPoints > 0 &&
                           navigator.maxTouchPoints > 1;
    const isIPad = /iPad/.test(userAgent) || isIPadOS13Plus;
    
    // Detect Mac Safari (not iPad)
    const isMacSafari = /Macintosh/.test(userAgent) && 
                        /Safari/.test(userAgent) && 
                        !isIPadOS13Plus &&
                        !/Chrome|Firefox|Edge/i.test(userAgent);
    
    const isMobile = /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(userAgent) || isIPad;
    const isIOS = /iPad|iPhone|iPod/.test(userAgent) || isIPad;
    const isAndroid = /Android/.test(userAgent);
    const isTablet = isIPad || /Android(?=.*\bMobile\b)(?!.*\bMobile\b)/i.test(userAgent) || 
                     (isIOS && window.screen.width >= 768);
    
    // Enhanced Samsung detection
    const isSamsung = /Samsung|SM-|Galaxy|GT-|SCH-|SPH-|SHV-|SHW-|SGH-/i.test(userAgent);
    
    // Samsung tablet detection (SM-T and SM-X series: Galaxy Tab)
    const isSamsungTablet = /SM-T|SM-X/i.test(userAgent);
    
    // Samsung model detection
    let samsungModel: string | undefined;
    if (isSamsung) {
      const modelMatch = userAgent.match(/SM-([A-Z0-9]+)|Galaxy\s+([A-Za-z0-9\s]+)|GT-([A-Z0-9]+)/i);
      if (modelMatch) {
        samsungModel = modelMatch[1] || modelMatch[2] || modelMatch[3];
        samsungModel = samsungModel?.trim().replace(/\s+/g, ' ');
      }
    }
    
    // iOS version detection
    let iosVersion: string | undefined;
    let iphoneModel: string | undefined;
    let isIPhone12Plus = false;
    if (isIOS) {
      const versionMatch = userAgent.match(/OS\s+([\d_]+)/i);
      if (versionMatch) {
        iosVersion = versionMatch[1].replace(/_/g, '.');
      }
      
      // iPhone model detection based on screen dimensions and user agent
      const screenWidth = window.screen.width;
      const screenHeight = window.screen.height;
      const pixelRatio = window.devicePixelRatio;
      
      // iPhone 12+ detection (iPhone 12, 12 Mini, 12 Pro, 12 Pro Max, 13-17 series)
      if (userAgent.includes('iPhone')) {
        // Screen size based detection for iPhone 12+
        // CRITICAL FIX: Added iPhone 16 and iPhone 17 screen dimensions
        if (
          (screenWidth === 390 && screenHeight === 844) || // iPhone 12, 12 Pro, 13, 13 Pro, 14
          (screenWidth === 375 && screenHeight === 812) || // iPhone 12 Mini, 13 Mini
          (screenWidth === 428 && screenHeight === 926) || // iPhone 12 Pro Max, 13 Pro Max, 14 Plus
          (screenWidth === 393 && screenHeight === 852) || // iPhone 14 Pro
          (screenWidth === 430 && screenHeight === 932) || // iPhone 14 Pro Max, 15 Plus, 15 Pro Max
          (screenWidth === 393 && screenHeight === 884) || // iPhone 15, 15 Pro
          // iPhone 16 series
          (screenWidth === 393 && screenHeight === 873) || // iPhone 16
          (screenWidth === 402 && screenHeight === 874) || // iPhone 16 Pro
          (screenWidth === 440 && screenHeight === 956) || // iPhone 16 Pro Max
          // iPhone 17 series (estimated dimensions based on reports)
          (screenWidth === 402 && screenHeight === 890) || // iPhone 17
          (screenWidth === 410 && screenHeight === 900) || // iPhone 17 Pro
          (screenWidth === 448 && screenHeight === 976) || // iPhone 17 Pro Max
          (screenWidth === 393 && screenHeight === 852) || // iPhone 17 (alternate)
          // Fallback: Any modern iPhone with 3x pixel ratio and reasonable dimensions
          (pixelRatio >= 3 && screenWidth >= 375 && screenHeight >= 800)
        ) {
          isIPhone12Plus = true;
          
          // More specific model detection
          if (screenWidth === 375 && screenHeight === 812) {
            iphoneModel = 'iPhone 12 Mini / 13 Mini';
          } else if (screenWidth === 390 && screenHeight === 844) {
            iphoneModel = 'iPhone 12/13/14 (6.1")';
          } else if (screenWidth === 428 && screenHeight === 926) {
            iphoneModel = 'iPhone 12/13 Pro Max / 14 Plus';
          } else if (screenWidth === 393 && screenHeight === 852) {
            iphoneModel = 'iPhone 14 Pro / 17';
          } else if (screenWidth === 430 && screenHeight === 932) {
            iphoneModel = 'iPhone 14/15 Pro Max';
          } else if (screenWidth === 393 && (screenHeight === 884 || screenHeight === 873)) {
            iphoneModel = 'iPhone 15/16 (6.1")';
          } else if (screenWidth === 402 && (screenHeight === 874 || screenHeight === 890)) {
            iphoneModel = 'iPhone 16/17 Pro';
          } else if (screenWidth >= 440 && screenHeight >= 950) {
            iphoneModel = 'iPhone 16/17 Pro Max';
          } else if (pixelRatio >= 3) {
            iphoneModel = 'iPhone 12+ Series (Modern)';
          } else {
            iphoneModel = 'iPhone 12+ Series';
          }
        } else {
          iphoneModel = 'iPhone (Legacy)';
        }
      }
    }
    
    // Android version detection
    let androidVersion: string | undefined;
    if (isAndroid) {
      const versionMatch = userAgent.match(/Android\s+([\d.]+)/i);
      if (versionMatch) {
        androidVersion = versionMatch[1];
      }
    }
    
    // WebView version detection for Android
    let webViewVersion: string | undefined;
    if (isAndroid) {
      const webViewMatch = userAgent.match(/Chrome\/([\d.]+)/i);
      if (webViewMatch) {
        webViewVersion = webViewMatch[1];
      }
    }
    
    // Check if running in Capacitor (native app) - use official API
    const isNative = Capacitor.isNativePlatform?.() === true;

    // Check if running as PWA
    const isPWA = window.matchMedia('(display-mode: standalone)').matches ||
                  (window.navigator as any)?.standalone === true ||
                  document.referrer.includes('android-app://');

    // Determine device type
    // CRITICAL: If running in Capacitor, it's ALWAYS mobile/tablet, never desktop
    let deviceType: 'mobile' | 'tablet' | 'desktop' = 'desktop';
    if (isNative) {
      // Capacitor apps are always mobile or tablet
      deviceType = isTablet ? 'tablet' : 'mobile';
    } else if (isTablet) {
      deviceType = 'tablet';
    } else if (isMobile) {
      deviceType = 'mobile';
    }

    // Advanced camera support detection
    const supportsAdvancedCamera = (
      (isIOS && isIPhone12Plus) || 
      (isAndroid && androidVersion && parseFloat(androidVersion) >= 7.0) ||
      (!isMobile && 'mediaDevices' in navigator)
    );

    const isIPadOrMac = isIPad || isMacSafari;
    
    setDetection({
      // CRITICAL FIX: Capacitor apps are ALWAYS mobile
      isMobile: isNative || isMobile,
      isNative,
      isIOS: isNative ? isIOS : isIOS,
      isAndroid: isNative ? isAndroid : isAndroid,
      isTablet,
      isPWA,
      deviceType,
      androidVersion,
      isSamsung,
      samsungModel,
      webViewVersion,
      iosVersion,
      iphoneModel,
      isIPhone12Plus,
      supportsAdvancedCamera,
      isIPad,
      isMacSafari,
      isIPadOrMac,
    });

    // Enhanced logging for debugging iPhone 12+ devices
    console.log('📱 Enhanced Mobile Detection Results:', {
      isMobile,
      isNative,
      isIOS,
      isAndroid,
      isTablet,
      isPWA,
      deviceType,
      androidVersion,
      isSamsung,
      samsungModel,
      webViewVersion,
      iosVersion,
      iphoneModel,
      isIPhone12Plus,
      supportsAdvancedCamera,
      isIPad,
      isMacSafari,
      isIPadOrMac,
      screenDimensions: {
        width: window.screen.width,
        height: window.screen.height,
        pixelRatio: window.devicePixelRatio
      },
      userAgent: userAgent.substring(0, 100) + '...'
    });

    // iPhone 12+ specific logging
    if (isIOS && isIPhone12Plus) {
      console.log('🍎 iPhone 12+ Device Detected:', {
        model: iphoneModel,
        iosVersion,
        supportsAdvancedCamera,
        isNative,
        isPWA,
        screenWidth: window.screen.width,
        screenHeight: window.screen.height,
        pixelRatio: window.devicePixelRatio
      });
    }
  }, []);

  return detection;
};
