import { useEffect, useRef, useCallback } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { secureLog } from '@/utils/secureLogger';

interface ActivityTrackerOptions {
  timeoutMinutes?: number;
  excludePaths?: string[];
  excludeSelectors?: string[];
}

/**
 * SECURITY FEATURE: Auto-logout after inactivity
 * Tracks user activity and logs out after specified timeout
 * Excludes critical operations from being interrupted
 */
export const useActivityTracker = (options: ActivityTrackerOptions = {}) => {
  const {
    timeoutMinutes = 3,
    excludePaths = [
      '/ai/biomarkers',
      '/ai/imaging',
      '/ai/ecg',
      '/video-stream',
      '/camera-config'
    ],
    excludeSelectors = [
      '[data-video-stream]',
      '[data-camera-active]',
      '[data-scan-active]',
      '[data-critical-operation]',
      '.sidebar',
      '.video-container',
      '.scan-interface'
    ]
  } = options;

  const { logout, user } = useAuth();
  const timeoutRef = useRef<NodeJS.Timeout | null>(null);
  const lastActivityRef = useRef<number>(Date.now());

  // Check if current context should be excluded from auto-logout
  const isExcludedContext = useCallback((): boolean => {
    // Check current path
    const currentPath = window.location.pathname;
    if (excludePaths.some(path => currentPath.includes(path))) {
      return true;
    }

    // Check for critical operation elements
    for (const selector of excludeSelectors) {
      const elements = document.querySelectorAll(selector);
      for (const element of elements) {
        // Check if element is visible and active
        const rect = element.getBoundingClientRect();
        const isVisible = rect.width > 0 && rect.height > 0;
        const hasActiveClass = element.classList.contains('active') || 
                             element.classList.contains('scanning') ||
                             element.classList.contains('recording');
        
        if (isVisible && (hasActiveClass || element.getAttribute('data-active') === 'true')) {
          return true;
        }
      }
    }

    // Check for ongoing video streams
    const videoElements = document.querySelectorAll('video');
    for (const video of videoElements) {
      if (!video.paused && video.currentTime > 0) {
        return true;
      }
    }

    // Check for active WebRTC connections
    if ((window as any).activeWebRTCConnections > 0) {
      return true;
    }

    // Check for active scans or measurements
    const scanElements = document.querySelectorAll('[data-scanning="true"], [data-measuring="true"]');
    if (scanElements.length > 0) {
      return true;
    }

    return false;
  }, [excludePaths, excludeSelectors]);

  const resetTimer = useCallback(() => {
    console.log('resetTimer called, user:', !!user);
    
    // Always update last activity timestamp for session timer display
    lastActivityRef.current = Date.now();
    console.log('resetTimer: Updated lastActivity timestamp');
    
    if (!user) {
      console.warn('resetTimer: No user, skipping timeout creation');
      return;
    }

    // Clear existing timer
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
      console.log('resetTimer: Cleared existing timeout');
    }

    // Set new timer
    timeoutRef.current = setTimeout(() => {
      // Double-check if we should still logout (in case user is in critical operation)
      if (isExcludedContext()) {
        secureLog.log('Auto-logout skipped due to critical operation in progress');
        // Reset timer for another cycle
        resetTimer();
        return;
      }

      secureLog.log('Auto-logout triggered after inactivity');
      logout();
    }, timeoutMinutes * 60 * 1000);
    
    console.log('resetTimer: New timeout set for', timeoutMinutes, 'minutes');
  }, [user, timeoutMinutes, logout, isExcludedContext]);

  const handleActivity = useCallback((event: Event) => {
    // Ignore activity during critical operations
    if (isExcludedContext()) {
      return;
    }

    // Ignore synthetic events or events from excluded elements
    const target = event.target as Element;
    if (target && excludeSelectors.some(selector => target.closest(selector))) {
      return;
    }

    // Reset timer on genuine user activity
    resetTimer();
  }, [resetTimer, isExcludedContext, excludeSelectors]);

  useEffect(() => {
    if (!user) {
      // Clear timer when user logs out
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
        timeoutRef.current = null;
      }
      return;
    }

    // Activity events to track (excluding mousemove and keypress per requirements)
    const events = [
      'mousedown',
      'scroll',
      'touchstart',
      'click'
    ];

    // Add event listeners
    events.forEach(event => {
      document.addEventListener(event, handleActivity, true);
    });

    // Start the timer
    resetTimer();

    // Cleanup
    return () => {
      events.forEach(event => {
        document.removeEventListener(event, handleActivity, true);
      });
      
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
      }
    };
  }, [user, handleActivity, resetTimer]);

  // Expose method to manually reset timer (for critical operations)
  const extendSession = useCallback(() => {
    console.log('extendSession called, resetting timer');
    resetTimer();
    secureLog.log('Session extended manually by user');
  }, [resetTimer]);

  // Get remaining time until logout
  const getRemainingTime = useCallback((): number => {
    const elapsed = Date.now() - lastActivityRef.current;
    const remaining = (timeoutMinutes * 60 * 1000) - elapsed;
    return Math.max(0, remaining);
  }, [timeoutMinutes]);

  return {
    extendSession,
    getRemainingTime,
    isExcludedContext: isExcludedContext()
  };
};