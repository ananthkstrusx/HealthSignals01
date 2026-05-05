import { useRef, useCallback, useState, useEffect } from 'react';
import { useScanFeedback } from './useScanFeedback';

interface EyeBlinkResult {
  blinkCount: number;
  hasMinimumBlinks: boolean;
  isDetecting: boolean;
}

interface EyeBlinkDetectionProps {
  videoRef: React.RefObject<HTMLVideoElement>;
  canvasRef: React.RefObject<HTMLCanvasElement>;
  isActive: boolean;
  minimumBlinks?: number;
  onBlinkDetected?: () => void;
  onMinimumReached?: () => void;
  enableFeedback?: boolean;
}

export const useEyeBlinkDetection = ({
  videoRef,
  canvasRef,
  isActive,
  minimumBlinks = 2,
  onBlinkDetected,
  onMinimumReached,
  enableFeedback = true
}: EyeBlinkDetectionProps) => {
  const [blinkCount, setBlinkCount] = useState(0);
  const [hasMinimumBlinks, setHasMinimumBlinks] = useState(false);
  const { triggerFeedback } = useScanFeedback({ enabled: enableFeedback });
  
  const detectionIntervalRef = useRef<NodeJS.Timeout | null>(null);
  const previousBrightnessRef = useRef<number>(0);
  const blinkThresholdRef = useRef<number>(0);
  const lastBlinkTimeRef = useRef<number>(0);
  const hasReachedMinimumRef = useRef<boolean>(false);

  // Detect eye blinks using brightness changes in the eye region
  const detectBlinkInFrame = useCallback(async (): Promise<boolean> => {
    if (!videoRef.current || !canvasRef.current) {
      return false;
    }

    const video = videoRef.current;
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');

    if (!ctx || video.videoWidth === 0 || video.videoHeight === 0) {
      return false;
    }

    // Set canvas dimensions
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;

    // Draw current frame
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);

    // Get image data for the upper-middle region (eye area)
    const eyeRegionHeight = Math.floor(canvas.height * 0.3);
    const eyeRegionY = Math.floor(canvas.height * 0.25);
    const imageData = ctx.getImageData(0, eyeRegionY, canvas.width, eyeRegionHeight);
    const data = imageData.data;

    // Calculate average brightness in the eye region
    let totalBrightness = 0;
    let pixelCount = 0;

    for (let i = 0; i < data.length; i += 4) {
      const r = data[i];
      const g = data[i + 1];
      const b = data[i + 2];
      const brightness = (r + g + b) / 3;
      totalBrightness += brightness;
      pixelCount++;
    }

    const avgBrightness = totalBrightness / pixelCount;

    // Initialize threshold on first run with more sensitive detection
    if (blinkThresholdRef.current === 0) {
      blinkThresholdRef.current = avgBrightness * 0.08; // Increased sensitivity from 15% to 8%
      previousBrightnessRef.current = avgBrightness;
      console.log('👁️ Eye blink detection initialized', {
        initialBrightness: avgBrightness.toFixed(2),
        threshold: blinkThresholdRef.current.toFixed(2)
      });
      return false;
    }

    // Detect significant brightness drop (eye closure)
    const brightnessDrop = previousBrightnessRef.current - avgBrightness;
    const currentTime = Date.now();
    const timeSinceLastBlink = currentTime - lastBlinkTimeRef.current;

    // Debug logging every 50 frames
    if (Math.random() < 0.02) {
      console.log('👁️ Blink detection status:', {
        currentBrightness: avgBrightness.toFixed(2),
        previousBrightness: previousBrightnessRef.current.toFixed(2),
        brightnessDrop: brightnessDrop.toFixed(2),
        threshold: blinkThresholdRef.current.toFixed(2),
        timeSinceLastBlink
      });
    }

    // Blink detected: brightness drops significantly and enough time has passed since last blink
    if (brightnessDrop > blinkThresholdRef.current && timeSinceLastBlink > 250) {
      console.log('✅ BLINK DETECTED!', {
        brightnessDrop: brightnessDrop.toFixed(2),
        threshold: blinkThresholdRef.current.toFixed(2)
      });
      lastBlinkTimeRef.current = currentTime;
      previousBrightnessRef.current = avgBrightness;
      return true;
    }

    // Update previous brightness with smoothing
    previousBrightnessRef.current = avgBrightness * 0.3 + previousBrightnessRef.current * 0.7;
    return false;
  }, [videoRef, canvasRef]);

  // Start detection loop
  const startDetection = useCallback(() => {
    if (detectionIntervalRef.current) {
      clearInterval(detectionIntervalRef.current);
    }

    // Reset state
    setBlinkCount(0);
    setHasMinimumBlinks(false);
    previousBrightnessRef.current = 0;
    blinkThresholdRef.current = 0;
    lastBlinkTimeRef.current = 0;
    hasReachedMinimumRef.current = false;

    detectionIntervalRef.current = setInterval(async () => {
      try {
        const blinkDetected = await detectBlinkInFrame();
        if (blinkDetected) {
          // Trigger haptic feedback for blink
          triggerFeedback('blink_detected');
          
          setBlinkCount(prev => {
            const newCount = prev + 1;
            console.log(`👁️ Blink detected! Count: ${newCount}`);
            onBlinkDetected?.();
            
            // Use ref to avoid stale closure issue
            if (newCount >= minimumBlinks && !hasReachedMinimumRef.current) {
              hasReachedMinimumRef.current = true;
              setHasMinimumBlinks(true);
              onMinimumReached?.();
              // Success chime when minimum blinks reached (liveness verified)
              setTimeout(() => {
                triggerFeedback('success');
              }, 100);
              console.log(`✅ Minimum blinks (${minimumBlinks}) reached - liveness verified!`);
            }
            
            return newCount;
          });
        }
      } catch (error) {
        console.error('Eye blink detection error:', error);
      }
    }, 200); // Check every 200ms
  }, [detectBlinkInFrame, onBlinkDetected, onMinimumReached, minimumBlinks, triggerFeedback]);

  // Stop detection loop
  const stopDetection = useCallback(() => {
    if (detectionIntervalRef.current) {
      clearInterval(detectionIntervalRef.current);
      detectionIntervalRef.current = null;
    }
  }, []);

  // Handle active state changes
  useEffect(() => {
    if (isActive) {
      startDetection();
    } else {
      stopDetection();
    }

    return () => stopDetection();
  }, [isActive, startDetection, stopDetection]);

  return {
    blinkCount,
    hasMinimumBlinks,
    isDetecting: isActive,
    startDetection,
    stopDetection
  };
};
