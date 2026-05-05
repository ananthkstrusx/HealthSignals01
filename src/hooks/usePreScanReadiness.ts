/**
 * usePreScanReadiness
 * 
 * Centralized pre-scan verification hook for AI-powered readiness checking.
 * Validates distance, lighting, and stability before allowing scan to start.
 */

import { useState, useCallback, useEffect, useRef } from 'react';
import { useScanFeedback } from './useScanFeedback';

export type DistanceStatus = 'checking' | 'optimal' | 'too-far' | 'too-close';
export type LightingStatus = 'checking' | 'excellent' | 'good' | 'moderate' | 'poor';
export type StabilityStatus = 'checking' | 'stable' | 'unstable';

interface UsePreScanReadinessProps {
  videoRef: React.RefObject<HTMLVideoElement>;
  canvasRef: React.RefObject<HTMLCanvasElement>;
  isActive: boolean;
  scanMode: 'face' | 'finger';
}

interface PreScanReadinessResult {
  isReady: boolean;
  
  // Face mode checks
  distanceStatus: DistanceStatus;
  distanceMessage: string;
  faceCoveragePercent: number;
  
  lightingStatus: LightingStatus;
  lightingMessage: string;
  luxValue: number;
  
  stabilityStatus: StabilityStatus;
  stabilityMessage: string;
  
  // Finger mode checks
  fingerDetected: boolean;
  fingerCoverage: number;
  flashRecommended: boolean;
}

// Thresholds - Optimized for OD extraction with widened range (6-80%)
const DISTANCE_THRESHOLDS = {
  tooFar: 6,       // < 6% = too far (was 10%)
  optimalMin: 6,   // 6-80% = optimal range (widened)
  optimalMax: 80,  // 6-80% = optimal range (was 70%)
  tooClose: 80     // > 80% = too close (was 70%)
};

// Lowered lighting thresholds for typical indoor environments
const LUX_THRESHOLDS = {
  excellent: 300,  // was 400
  good: 150,       // was 200
  moderate: 75,    // was 100
  poor: 25         // was 50 - only rejects very dark rooms
};

// Relaxed stability for natural micro-movements (15% tolerance, was 5%)
const STABILITY_THRESHOLD = 0.15;

// Samsung and tablet device detection for special handling
const isSamsung = typeof navigator !== 'undefined' && 
  /Samsung|SM-/i.test(navigator.userAgent);
const isSamsungTablet = typeof navigator !== 'undefined' && 
  /SM-T|SM-X/i.test(navigator.userAgent);
const isIPad = typeof navigator !== 'undefined' && 
  (/iPad/.test(navigator.userAgent) || 
   (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1));

export function usePreScanReadiness({
  videoRef,
  canvasRef,
  isActive,
  scanMode
}: UsePreScanReadinessProps): PreScanReadinessResult {
  const [distanceStatus, setDistanceStatus] = useState<DistanceStatus>('checking');
  const [distanceMessage, setDistanceMessage] = useState('Checking distance...');
  const [faceCoveragePercent, setFaceCoveragePercent] = useState(0);
  
  const [lightingStatus, setLightingStatus] = useState<LightingStatus>('checking');
  const [lightingMessage, setLightingMessage] = useState('Checking lighting...');
  const [luxValue, setLuxValue] = useState(0);
  
  const [stabilityStatus, setStabilityStatus] = useState<StabilityStatus>('checking');
  const [stabilityMessage, setStabilityMessage] = useState('Hold still...');
  
  const [fingerDetected, setFingerDetected] = useState(false);
  const [fingerCoverage, setFingerCoverage] = useState(0);
  const [flashRecommended, setFlashRecommended] = useState(false);
  
  const { triggerFeedback } = useScanFeedback({ enabled: true });
  
  // Track position history for stability detection
  const positionHistory = useRef<{ x: number; y: number; timestamp: number }[]>([]);
  const lastReadyState = useRef(false);
  const frameAnalysisAttempts = useRef(0);
  const fallbackTriggered = useRef(false);
  
  // Analyze frame for lighting and face detection
  const analyzeFrame = useCallback(() => {
    const video = videoRef.current;
    const canvas = canvasRef.current;
    
    if (!video || !canvas) return;
    
    // Samsung-specific: Check if stream tracks are live even if readyState is low
    const stream = video.srcObject as MediaStream | null;
    const hasLiveTracks = stream?.getVideoTracks().some(t => t.readyState === 'live') ?? false;
    
    // More lenient check: proceed if we have live tracks (Samsung/iPad fix)
    if (video.readyState < 1 && !hasLiveTracks) {
      frameAnalysisAttempts.current++;
      
      // Reduced timeout: 20 attempts = 4 seconds at 200ms intervals (was 6s)
      const maxAttempts = (isSamsungTablet || isIPad) ? 15 : 20;
      if (frameAnalysisAttempts.current <= maxAttempts) {
        console.log(`⏳ Waiting for video readyState (attempt ${frameAnalysisAttempts.current}/${maxAttempts}), current: ${video.readyState}, liveTracks: ${hasLiveTracks}`);
        
        // Try to play the video if paused (Samsung/iPad requires user gesture)
        if (video.paused && video.srcObject) {
          video.play().catch(() => {});
        }
        return;
      }
      
      // Fallback: After timeout, assume conditions are acceptable
      // This prevents infinite "Checking..." state on Samsung/iPad devices
      if (!fallbackTriggered.current) {
        const deviceType = isSamsungTablet ? 'Samsung tablet' : (isIPad ? 'iPad' : 'Samsung');
        console.warn(`⚠️ ${deviceType} fallback: Assuming optimal conditions after timeout`);
        fallbackTriggered.current = true;
        setDistanceStatus('optimal');
        setDistanceMessage('Ready (auto-detected)');
        setLightingStatus('good');
        setLightingMessage('Lighting acceptable');
        setStabilityStatus('stable');
        setStabilityMessage('Ready to scan');
      }
      return;
    }
    
    // Reset attempts counter once we have video data
    frameAnalysisAttempts.current = 0;
    fallbackTriggered.current = false;
    
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    
    // Set canvas size to match video (with fallbacks for Samsung)
    canvas.width = video.videoWidth || 640;
    canvas.height = video.videoHeight || 480;
    
    // Draw current frame
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    
    // Get image data for analysis
    const centerX = canvas.width / 2;
    const centerY = canvas.height / 2;
    const sampleSize = Math.min(canvas.width, canvas.height) * 0.4;
    
    try {
      const imageData = ctx.getImageData(
        Math.max(0, centerX - sampleSize / 2),
        Math.max(0, centerY - sampleSize / 2),
        sampleSize,
        sampleSize
      );
      
      const pixels = imageData.data;
      let totalLuma = 0;
      let redChannel = 0;
      let greenChannel = 0;
      let skinPixels = 0;
      let totalPixels = pixels.length / 4;
      
      // Analyze pixels
      for (let i = 0; i < pixels.length; i += 4) {
        const r = pixels[i];
        const g = pixels[i + 1];
        const b = pixels[i + 2];
        
        // Calculate luminance (approximate lux)
        const luma = 0.2126 * r + 0.7152 * g + 0.0722 * b;
        totalLuma += luma;
        
        redChannel += r;
        greenChannel += g;
        
        // Simple skin tone detection (face mode)
        if (scanMode === 'face') {
          const isSkinTone = r > 95 && g > 40 && b > 20 &&
                            r > g && r > b &&
                            Math.abs(r - g) > 15 &&
                            r - b > 15;
          if (isSkinTone) skinPixels++;
        }
      }
      
      const avgLuma = totalLuma / totalPixels;
      const estimatedLux = (avgLuma / 255) * 1000; // Rough lux estimation
      setLuxValue(Math.round(estimatedLux));
      
      if (scanMode === 'face') {
        // Face mode analysis
        const skinPercentage = (skinPixels / totalPixels) * 100;
        setFaceCoveragePercent(Math.round(skinPercentage));
        
        // Distance check based on skin coverage
        if (skinPercentage < DISTANCE_THRESHOLDS.tooFar) {
          setDistanceStatus('too-far');
          setDistanceMessage('Move closer to camera');
        } else if (skinPercentage > DISTANCE_THRESHOLDS.tooClose) {
          setDistanceStatus('too-close');
          setDistanceMessage('Move back slightly');
        } else {
          setDistanceStatus('optimal');
          setDistanceMessage('Distance is good');
        }
        
        // Update position history for stability
        positionHistory.current.push({
          x: skinPercentage,
          y: avgLuma,
          timestamp: Date.now()
        });
        
        // Keep only last 0.8 seconds of history (faster response)
        const cutoffTime = Date.now() - 800;
        positionHistory.current = positionHistory.current.filter(p => p.timestamp > cutoffTime);
        
        // Check stability - needs 3 samples (achievable in 600ms at 200ms intervals)
        if (positionHistory.current.length >= 3) {
          const values = positionHistory.current.map(p => p.x);
          const mean = values.reduce((a, b) => a + b, 0) / values.length;
          const variance = values.reduce((a, b) => a + Math.pow(b - mean, 2), 0) / values.length;
          const normalizedVariance = variance / (mean * mean || 1);
          
          if (normalizedVariance < STABILITY_THRESHOLD) {
            setStabilityStatus('stable');
            setStabilityMessage('Position stable');
          } else {
            setStabilityStatus('unstable');
            setStabilityMessage('Hold still...');
          }
        }
        
      } else {
        // Finger mode analysis
        const avgRed = redChannel / totalPixels;
        const avgGreen = greenChannel / totalPixels;
        
        // Finger detection: high red saturation when finger covers camera
        const isFingerCovering = avgRed > 150 && avgRed > avgGreen * 1.3;
        const coverage = Math.min(100, (avgRed / 255) * 100);
        
        setFingerDetected(isFingerCovering);
        setFingerCoverage(Math.round(coverage));
        setFlashRecommended(estimatedLux < 200);
        
        // Set distance as optimal for finger mode (no face distance check)
        setDistanceStatus('optimal');
        setDistanceMessage(isFingerCovering ? 'Finger detected' : 'Place finger over camera');
        
        // Stability always OK in finger mode
        setStabilityStatus('stable');
        setStabilityMessage('Ready');
      }
      
      // Lighting check (both modes)
      if (estimatedLux >= LUX_THRESHOLDS.excellent) {
        setLightingStatus('excellent');
        setLightingMessage('Excellent lighting');
      } else if (estimatedLux >= LUX_THRESHOLDS.good) {
        setLightingStatus('good');
        setLightingMessage('Good lighting');
      } else if (estimatedLux >= LUX_THRESHOLDS.moderate) {
        setLightingStatus('moderate');
        setLightingMessage('Acceptable lighting');
      } else {
        setLightingStatus('poor');
        setLightingMessage('Improve lighting');
      }
      
    } catch (error) {
      console.warn('[PreScanReadiness] Frame analysis error:', error);
    }
  }, [videoRef, canvasRef, scanMode]);
  
  // Run analysis loop when active
  useEffect(() => {
    if (!isActive) {
      // Reset states when inactive
      setDistanceStatus('checking');
      setLightingStatus('checking');
      setStabilityStatus('checking');
      positionHistory.current = [];
      return;
    }
    
    // Immediate first analysis (skip initial delay)
    analyzeFrame();
    
    // Then continue with fast interval (200ms = 5 updates/sec)
    const interval = setInterval(analyzeFrame, 200);
    return () => clearInterval(interval);
  }, [isActive, analyzeFrame]);
  
  // Calculate overall readiness
  const isReady = scanMode === 'face'
    ? distanceStatus === 'optimal' && 
      (lightingStatus === 'excellent' || lightingStatus === 'good' || lightingStatus === 'moderate') && 
      stabilityStatus === 'stable'
    : fingerDetected && lightingStatus !== 'poor';
  
  // Trigger feedback when becoming ready
  useEffect(() => {
    if (isReady && !lastReadyState.current) {
      triggerFeedback('success');
      console.log('✅ Pre-scan readiness: All conditions met');
    }
    lastReadyState.current = isReady;
  }, [isReady, triggerFeedback]);
  
  return {
    isReady,
    distanceStatus,
    distanceMessage,
    faceCoveragePercent,
    lightingStatus,
    lightingMessage,
    luxValue,
    stabilityStatus,
    stabilityMessage,
    fingerDetected,
    fingerCoverage,
    flashRecommended
  };
}
