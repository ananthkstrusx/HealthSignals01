
import React, { useEffect } from 'react';
import { useMobileDetection } from '@/hooks/useMobileDetection';

interface AppStoreOptimizationsProps {
  children: React.ReactNode;
}

export function AppStoreOptimizations({ children }: AppStoreOptimizationsProps) {
  const { isNative, isIOS, isAndroid } = useMobileDetection();

  useEffect(() => {
    if (isNative) {
      // Add app store specific optimizations
      document.documentElement.style.setProperty('--app-height', '100vh');
      
      // iOS specific optimizations
      if (isIOS) {
        // Prevent zoom on input focus
        const viewport = document.querySelector('meta[name=viewport]');
        if (viewport) {
          viewport.setAttribute('content', 
            'width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no, viewport-fit=cover'
          );
        }
        
        // Add iOS specific styling
        document.body.classList.add('ios-app');
        
        // Handle safe areas
        document.documentElement.style.setProperty('--safe-area-inset-top', 'env(safe-area-inset-top)');
        document.documentElement.style.setProperty('--safe-area-inset-bottom', 'env(safe-area-inset-bottom)');
        document.documentElement.style.setProperty('--safe-area-inset-left', 'env(safe-area-inset-left)');
        document.documentElement.style.setProperty('--safe-area-inset-right', 'env(safe-area-inset-right)');

        // Set status bar style for full-screen feel
        const statusBarMeta = document.querySelector('meta[name="apple-mobile-web-app-status-bar-style"]');
        if (statusBarMeta) {
          statusBarMeta.setAttribute('content', 'black-translucent');
        }
      }
      
      // Android specific optimizations
      if (isAndroid) {
        document.body.classList.add('android-app');
        
        // Android navigation bar handling
        document.documentElement.style.setProperty('--navigation-bar-height', 'env(keyboard-inset-height)');
      }

      // Disable overscroll/pull-to-refresh in native mode
      document.body.style.overscrollBehavior = 'none';
      document.documentElement.style.overscrollBehavior = 'none';
      
      // Performance optimizations for app stores
      if ('serviceWorker' in navigator) {
        navigator.serviceWorker.register('/sw.js').catch(console.error);
      }
      
      // Prevent context menu on long press (better UX for native apps)
      const preventContextMenu = (e: MouseEvent) => {
        e.preventDefault();
      };
      document.addEventListener('contextmenu', preventContextMenu);
      
      // Prevent text selection in native app (except inputs/textareas)
      const preventSelect = (e: Event) => {
        const target = e.target as HTMLElement;
        if (target.tagName !== 'INPUT' && 
            target.tagName !== 'TEXTAREA' &&
            !target.getAttribute('contenteditable')) {
          e.preventDefault();
        }
      };
      document.addEventListener('selectstart', preventSelect);

      // Accessibility: ensure interactive elements have labels
      const checkAccessibility = () => {
        const buttons = document.querySelectorAll('button:not([aria-label]):not([aria-labelledby])');
        buttons.forEach(btn => {
          if (!btn.textContent?.trim()) {
            console.warn('[A11y] Button missing aria-label:', btn);
          }
        });
      };
      // Run accessibility check in development
      if (import.meta.env.DEV) {
        setTimeout(checkAccessibility, 3000);
      }

      return () => {
        document.removeEventListener('contextmenu', preventContextMenu);
        document.removeEventListener('selectstart', preventSelect);
        document.body.classList.remove('ios-app', 'android-app');
        document.body.style.overscrollBehavior = '';
        document.documentElement.style.overscrollBehavior = '';
      };
    }
  }, [isNative, isIOS, isAndroid]);

  return (
    <div 
      className={`app-container ${isNative ? 'native-app' : 'web-app'} ${isIOS ? 'ios' : ''} ${isAndroid ? 'android' : ''}`}
      role="application"
      aria-label="Forecura Health Connect"
    >
      {children}
    </div>
  );
}
