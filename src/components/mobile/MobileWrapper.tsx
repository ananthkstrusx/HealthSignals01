
import React, { useEffect } from 'react';
import { useMobileDetection } from '@/hooks/useMobileDetection';
import { useMobileCapacitor } from '@/hooks/useMobileCapacitor';
import { AppStoreOptimizations } from './AppStoreOptimizations';

interface MobileWrapperProps {
  children: React.ReactNode;
}

export function MobileWrapper({ children }: MobileWrapperProps) {
  const { isNative, isMobile } = useMobileDetection();
  const { initializeCapacitor } = useMobileCapacitor();

  useEffect(() => {
    if (isNative) {
      initializeCapacitor();
    }
  }, [isNative, initializeCapacitor]);

  // Enhanced mobile viewport handling
  useEffect(() => {
    if (isNative || isMobile) {
      // Ensure proper viewport settings for mobile
      let viewport = document.querySelector('meta[name=viewport]');
      if (!viewport) {
        viewport = document.createElement('meta');
        viewport.setAttribute('name', 'viewport');
        document.head.appendChild(viewport);
      }
      viewport.setAttribute('content', 'width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no, viewport-fit=cover');
      
      // Enhanced safe area handling
      const root = document.documentElement;
      root.style.setProperty('--safe-area-inset-top', 'env(safe-area-inset-top)');
      root.style.setProperty('--safe-area-inset-bottom', 'env(safe-area-inset-bottom)');
      root.style.setProperty('--safe-area-inset-left', 'env(safe-area-inset-left)');
      root.style.setProperty('--safe-area-inset-right', 'env(safe-area-inset-right)');
      
      // Add mobile class to body for CSS targeting
      document.body.classList.add('mobile-optimized');
      
      // Prevent double-tap zoom
      let lastTouchEnd = 0;
      const preventDoubleTapZoom = (event: TouchEvent) => {
        const now = Date.now();
        if (now - lastTouchEnd <= 300) {
          event.preventDefault();
        }
        lastTouchEnd = now;
      };
      
      document.addEventListener('touchend', preventDoubleTapZoom, { passive: false });

      // iOS scroll bounce fix: prevent overscroll on the root
      if (isNative) {
        document.body.style.overflow = 'hidden';
        document.documentElement.style.overflow = 'hidden';
      }
      
      return () => {
        document.removeEventListener('touchend', preventDoubleTapZoom);
        document.body.classList.remove('mobile-optimized');
        if (isNative) {
          document.body.style.overflow = '';
          document.documentElement.style.overflow = '';
        }
      };
    }
  }, [isNative, isMobile]);

  return (
    <AppStoreOptimizations>
      <div className={`
        min-h-screen w-full 
        ${isNative ? 'mobile-app capacitor-app overflow-hidden' : isMobile ? 'mobile-web' : 'web-app'}
        safe-area-container
      `}>
        <div className={isNative ? 'h-screen overflow-y-auto overflow-x-hidden' : ''} style={isNative ? { WebkitOverflowScrolling: 'touch' } : undefined}>
          {children}
        </div>
      </div>
    </AppStoreOptimizations>
  );
}
