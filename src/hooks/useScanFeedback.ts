/**
 * useScanFeedback
 * 
 * Provides audio and haptic feedback for scan status changes.
 * - Haptic vibration on errors and status changes
 * - Audio chimes on successful verification
 * - Status-specific feedback patterns
 */

import { useCallback, useRef, useEffect } from 'react';
import { useMobileDetection } from './useMobileDetection';
import { Haptics, ImpactStyle, NotificationType } from '@capacitor/haptics';

export type FeedbackType = 
  | 'success'           // Verification complete, scan complete
  | 'warning'           // Face moved, distance changed
  | 'error'             // Verification failed, face lost
  | 'info'              // Status update
  | 'blink_detected'    // Blink detected during scan
  | 'face_detected'     // Face entered scan area
  | 'face_lost'         // Face left scan area
  | 'distance_warning'  // Too close or too far
  | 'scan_start'        // Scan started
  | 'scan_complete';    // Scan finished successfully

interface UseScanFeedbackOptions {
  enabled?: boolean;
  audioEnabled?: boolean;
  hapticEnabled?: boolean;
}

interface UseScanFeedbackReturn {
  triggerFeedback: (type: FeedbackType) => Promise<void>;
  playSuccessChime: () => Promise<void>;
  playErrorBeep: () => Promise<void>;
  playWarningTone: () => Promise<void>;
  triggerHaptic: (style: 'light' | 'medium' | 'heavy' | 'success' | 'warning' | 'error') => Promise<void>;
}

// Audio context singleton
let audioContext: AudioContext | null = null;

const getAudioContext = (): AudioContext => {
  if (!audioContext) {
    audioContext = new (window.AudioContext || (window as any).webkitAudioContext)();
  }
  return audioContext;
};

export function useScanFeedback(options: UseScanFeedbackOptions = {}): UseScanFeedbackReturn {
  const { 
    enabled = true, 
    audioEnabled = true, 
    hapticEnabled = true 
  } = options;
  
  const { isNative } = useMobileDetection();
  const lastFeedbackTime = useRef<Record<string, number>>({});
  
  // Debounce feedback to prevent spam
  const shouldTrigger = useCallback((type: FeedbackType, minIntervalMs: number = 500): boolean => {
    const now = Date.now();
    const lastTime = lastFeedbackTime.current[type] || 0;
    
    if (now - lastTime < minIntervalMs) {
      return false;
    }
    
    lastFeedbackTime.current[type] = now;
    return true;
  }, []);

  // Haptic feedback with platform-specific handling
  const triggerHaptic = useCallback(async (
    style: 'light' | 'medium' | 'heavy' | 'success' | 'warning' | 'error'
  ) => {
    if (!hapticEnabled || !enabled) return;
    
    try {
      // Map notification types
      if (style === 'success' || style === 'warning' || style === 'error') {
        const notificationMap = {
          success: NotificationType.Success,
          warning: NotificationType.Warning,
          error: NotificationType.Error,
        };
        
        if (isNative) {
          await Haptics.notification({ type: notificationMap[style] });
        } else {
          // Web fallback using vibration API
          if ('vibrate' in navigator) {
            const patterns = {
              success: [50, 50, 50],
              warning: [100, 50, 100],
              error: [200, 100, 200],
            };
            navigator.vibrate(patterns[style]);
          }
        }
      } else {
        // Impact style
        const impactMap = {
          light: ImpactStyle.Light,
          medium: ImpactStyle.Medium,
          heavy: ImpactStyle.Heavy,
        };
        
        if (isNative) {
          await Haptics.impact({ style: impactMap[style] });
        } else {
          // Web fallback
          if ('vibrate' in navigator) {
            const durations = { light: 10, medium: 25, heavy: 50 };
            navigator.vibrate(durations[style]);
          }
        }
      }
    } catch (error) {
      console.warn('[ScanFeedback] Haptic error:', error);
    }
  }, [hapticEnabled, enabled, isNative]);

  // Play a tone using Web Audio API
  const playTone = useCallback(async (
    frequency: number,
    duration: number,
    type: OscillatorType = 'sine',
    volume: number = 0.3
  ) => {
    if (!audioEnabled || !enabled) return;
    
    try {
      const ctx = getAudioContext();
      
      // Resume audio context if suspended (required for user interaction)
      if (ctx.state === 'suspended') {
        await ctx.resume();
      }
      
      const oscillator = ctx.createOscillator();
      const gainNode = ctx.createGain();
      
      oscillator.connect(gainNode);
      gainNode.connect(ctx.destination);
      
      oscillator.type = type;
      oscillator.frequency.setValueAtTime(frequency, ctx.currentTime);
      
      // Fade in/out for smoother sound
      gainNode.gain.setValueAtTime(0, ctx.currentTime);
      gainNode.gain.linearRampToValueAtTime(volume, ctx.currentTime + 0.01);
      gainNode.gain.linearRampToValueAtTime(0, ctx.currentTime + duration);
      
      oscillator.start(ctx.currentTime);
      oscillator.stop(ctx.currentTime + duration);
    } catch (error) {
      console.warn('[ScanFeedback] Audio error:', error);
    }
  }, [audioEnabled, enabled]);

  // Success chime - pleasant ascending tones
  const playSuccessChime = useCallback(async () => {
    if (!audioEnabled || !enabled) return;
    
    try {
      const ctx = getAudioContext();
      if (ctx.state === 'suspended') await ctx.resume();
      
      // Play ascending chord: C5, E5, G5
      const notes = [523.25, 659.25, 783.99];
      const duration = 0.15;
      
      for (let i = 0; i < notes.length; i++) {
        setTimeout(() => {
          playTone(notes[i], duration, 'sine', 0.25);
        }, i * 100);
      }
    } catch (error) {
      console.warn('[ScanFeedback] Success chime error:', error);
    }
  }, [audioEnabled, enabled, playTone]);

  // Error beep - descending harsh tone
  const playErrorBeep = useCallback(async () => {
    if (!audioEnabled || !enabled) return;
    
    try {
      // Lower frequency, longer duration, square wave for harsher sound
      await playTone(220, 0.3, 'square', 0.2);
    } catch (error) {
      console.warn('[ScanFeedback] Error beep error:', error);
    }
  }, [audioEnabled, enabled, playTone]);

  // Warning tone - attention-getting but not harsh
  const playWarningTone = useCallback(async () => {
    if (!audioEnabled || !enabled) return;
    
    try {
      // Two quick beeps
      await playTone(440, 0.1, 'triangle', 0.25);
      setTimeout(() => playTone(440, 0.1, 'triangle', 0.25), 150);
    } catch (error) {
      console.warn('[ScanFeedback] Warning tone error:', error);
    }
  }, [audioEnabled, enabled, playTone]);

  // Main feedback trigger with type-specific behavior
  const triggerFeedback = useCallback(async (type: FeedbackType) => {
    if (!enabled) return;
    
    // Define debounce intervals per type
    const debounceIntervals: Record<FeedbackType, number> = {
      success: 1000,
      warning: 500,
      error: 500,
      info: 300,
      blink_detected: 800,
      face_detected: 1000,
      face_lost: 1000,
      distance_warning: 1000,
      scan_start: 500,
      scan_complete: 1000,
    };
    
    if (!shouldTrigger(type, debounceIntervals[type])) {
      return;
    }
    
    // Type-specific feedback
    switch (type) {
      case 'success':
      case 'scan_complete':
        await Promise.all([
          triggerHaptic('success'),
          playSuccessChime(),
        ]);
        break;
        
      case 'error':
      case 'face_lost':
        await Promise.all([
          triggerHaptic('error'),
          playErrorBeep(),
        ]);
        break;
        
      case 'warning':
      case 'distance_warning':
        await Promise.all([
          triggerHaptic('warning'),
          playWarningTone(),
        ]);
        break;
        
      case 'face_detected':
        await Promise.all([
          triggerHaptic('light'),
          playTone(880, 0.1, 'sine', 0.2),
        ]);
        break;
        
      case 'blink_detected':
        await triggerHaptic('light');
        // Subtle tick sound for each blink
        await playTone(1000, 0.08, 'sine', 0.2);
        break;
        
      case 'scan_start':
        await Promise.all([
          triggerHaptic('medium'),
          playTone(660, 0.15, 'sine', 0.25),
        ]);
        break;
        
      case 'info':
        await triggerHaptic('light');
        break;
        
      default:
        await triggerHaptic('light');
    }
  }, [enabled, shouldTrigger, triggerHaptic, playSuccessChime, playErrorBeep, playWarningTone, playTone]);

  // Cleanup audio context on unmount
  useEffect(() => {
    return () => {
      // Don't close the shared context, just let it persist
    };
  }, []);

  return {
    triggerFeedback,
    playSuccessChime,
    playErrorBeep,
    playWarningTone,
    triggerHaptic,
  };
}
