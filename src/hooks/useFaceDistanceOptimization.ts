/**
 * useFaceDistanceOptimization
 * 
 * Monitors face-to-camera distance using face bounding box size
 * and triggers audio/haptic feedback on distance status changes.
 */

import { useCallback, useState, useEffect, useRef } from 'react';
import { useScanFeedback } from './useScanFeedback';

export type DistanceStatus = 'too-far' | 'optimal' | 'too-close' | 'unknown';

interface FaceDistanceResult {
  status: DistanceStatus;
  faceCoveragePercent: number;
  recommendation: string;
}

interface UseFaceDistanceOptimizationProps {
  faceBox?: {
    x: number;
    y: number;
    width: number;
    height: number;
  };
  videoWidth: number;
  videoHeight: number;
  isActive: boolean;
  faceDetected: boolean;
  enableFeedback?: boolean;
}

// Distance thresholds as percentage of frame coverage - Optimized for OD extraction
// Widened range (6-80%) for more forgiving user experience across devices
const DISTANCE_THRESHOLDS = {
  tooFar: 6,       // Less than 6% = too far (was 10%)
  optimalMin: 6,   // 6-80% = optimal range (widened for OD)
  optimalMax: 80,  // 6-80% = optimal range (was 70%)
  tooClose: 80     // More than 80% = too close (was 70%)
};

// Hysteresis buffer to prevent rapid status flipping at boundaries
const HYSTERESIS_BUFFER = 2;

export function useFaceDistanceOptimization({
  faceBox,
  videoWidth,
  videoHeight,
  isActive,
  faceDetected,
  enableFeedback = true
}: UseFaceDistanceOptimizationProps) {
  const [distanceResult, setDistanceResult] = useState<FaceDistanceResult>({
    status: 'unknown',
    faceCoveragePercent: 0,
    recommendation: 'Center your face in the camera view'
  });
  
  const { triggerFeedback } = useScanFeedback({ enabled: enableFeedback });
  const previousStatus = useRef<DistanceStatus>('unknown');
  const lastFeedbackTime = useRef<number>(0);
  
  // Calculate distance status from face bounding box
  const calculateDistanceStatus = useCallback((): FaceDistanceResult => {
    if (!faceDetected || !faceBox || videoWidth === 0 || videoHeight === 0) {
      return {
        status: 'unknown',
        faceCoveragePercent: 0,
        recommendation: 'Center your face in the camera view'
      };
    }
    
    // Calculate face area as percentage of frame
    const frameArea = videoWidth * videoHeight;
    const faceArea = faceBox.width * faceBox.height;
    const coveragePercent = (faceArea / frameArea) * 100;
    
    let status: DistanceStatus;
    let recommendation: string;
    
    if (coveragePercent < DISTANCE_THRESHOLDS.tooFar) {
      status = 'too-far';
      recommendation = 'Move closer to the camera';
    } else if (coveragePercent > DISTANCE_THRESHOLDS.tooClose) {
      status = 'too-close';
      recommendation = 'Move back slightly';
    } else {
      status = 'optimal';
      recommendation = 'Distance is good - hold steady';
    }
    
    return {
      status,
      faceCoveragePercent: Math.round(coveragePercent),
      recommendation
    };
  }, [faceBox, faceDetected, videoWidth, videoHeight]);
  
  // Monitor distance changes and trigger feedback
  useEffect(() => {
    if (!isActive) {
      previousStatus.current = 'unknown';
      return;
    }
    
    const result = calculateDistanceStatus();
    setDistanceResult(result);
    
    const now = Date.now();
    const minInterval = 1000; // Minimum 1 second between distance feedbacks
    
    // Trigger feedback on status change
    if (result.status !== previousStatus.current && now - lastFeedbackTime.current > minInterval) {
      if (result.status === 'optimal' && previousStatus.current !== 'unknown') {
        // Moving TO optimal = success feedback
        triggerFeedback('success');
        console.log('📏 Distance now optimal - success chime');
      } else if (result.status === 'too-far' || result.status === 'too-close') {
        // Moving TO non-optimal = warning feedback
        triggerFeedback('distance_warning');
        console.log(`📏 Distance warning: ${result.status} - ${result.recommendation}`);
      }
      
      lastFeedbackTime.current = now;
      previousStatus.current = result.status;
    }
  }, [isActive, calculateDistanceStatus, triggerFeedback]);
  
  return {
    distanceStatus: distanceResult.status,
    faceCoveragePercent: distanceResult.faceCoveragePercent,
    recommendation: distanceResult.recommendation,
    isOptimal: distanceResult.status === 'optimal'
  };
}
