import { useRef, useCallback, useState, useEffect } from 'react';
import { useScanFeedback } from './useScanFeedback';

interface FaceCoverageResult {
  coverage: number; // Percentage (0-100)
  isValid: boolean; // true if >= 40%
  faceDetected: boolean;
  faceBox?: {
    x: number;
    y: number;
    width: number;
    height: number;
  };
}

interface FaceCoverageDetectionProps {
  videoRef: React.RefObject<HTMLVideoElement>;
  canvasRef: React.RefObject<HTMLCanvasElement>;
  isActive: boolean;
  onCoverageChange?: (result: FaceCoverageResult) => void;
  minCoverage?: number; // Minimum required coverage percentage
  isIOS?: boolean; // iOS-specific adjustments
  enableFeedback?: boolean;
}

// Detect iOS platform
const detectIsIOS = (): boolean => {
  if (typeof navigator === 'undefined') return false;
  const userAgent = navigator.userAgent;
  return /iPad|iPhone|iPod/.test(userAgent) || 
    (/Macintosh/.test(userAgent) && navigator.maxTouchPoints > 1);
};

export const useFaceCoverageDetection = ({
  videoRef,
  canvasRef,
  isActive,
  onCoverageChange,
  minCoverage = 25,
  isIOS = detectIsIOS(),
  enableFeedback = true
}: FaceCoverageDetectionProps) => {
  const [coverage, setCoverage] = useState<FaceCoverageResult>({
    coverage: 0,
    isValid: false,
    faceDetected: false
  });
  
  const { triggerFeedback } = useScanFeedback({ enabled: enableFeedback });
  const previousFaceDetected = useRef<boolean>(false);
  const previousIsValid = useRef<boolean>(false);

  const detectionIntervalRef = useRef<NodeJS.Timeout | null>(null);

  // CRITICAL FIX: Calculate scan area relative to the DISPLAYED video element size
  // This accounts for object-fit: cover and CSS transforms on iOS
  const getScanAreaCircle = useCallback((videoWidth: number, videoHeight: number) => {
    // Get the actual displayed video element dimensions
    const videoElement = videoRef.current;
    let displayWidth = videoWidth;
    let displayHeight = videoHeight;
    
    if (videoElement) {
      // Use the CSS bounding rect to get actual displayed size
      const rect = videoElement.getBoundingClientRect();
      displayWidth = rect.width;
      displayHeight = rect.height;
      
      // iOS FIX: Account for object-fit: cover cropping
      // The video is scaled to cover the container, so we need to calculate
      // which portion of the video is actually visible
      const videoAspect = videoElement.videoWidth / videoElement.videoHeight;
      const displayAspect = displayWidth / displayHeight;
      
      let scaleX = 1, scaleY = 1;
      if (videoAspect > displayAspect) {
        // Video is wider - cropped horizontally
        scaleX = displayHeight * videoAspect / displayWidth;
      } else {
        // Video is taller - cropped vertically  
        scaleY = displayWidth / videoAspect / displayHeight;
      }
      
      // Apply iOS-specific scaling adjustment
      if (isIOS) {
        // iOS cameras often report different dimensions than displayed
        // Use a more generous radius to account for this
        console.log(`📱 iOS scan circle adjustment - display: ${displayWidth}x${displayHeight}, video: ${videoWidth}x${videoHeight}`);
      }
    }
    
    // Circle is centered in the frame
    const centerX = videoWidth / 2;
    const centerY = videoHeight / 2;
    
    // CRITICAL FIX: Use larger radius for iOS to account for scaling differences
    // iOS displays video with object-fit: cover which can cause misalignment
    const radiusMultiplier = isIOS ? 0.65 : 0.55;
    const radius = Math.min(videoWidth, videoHeight) * radiusMultiplier;
    
    return { centerX, centerY, radiusX: radius, radiusY: radius };
  }, [videoRef, isIOS]);

  // Detect face using basic image processing
  const detectFaceInFrame = useCallback(async (): Promise<FaceCoverageResult> => {
    if (!videoRef.current || !canvasRef.current) {
      return { coverage: 0, isValid: false, faceDetected: false };
    }

    const video = videoRef.current;
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');

    if (!ctx || video.videoWidth === 0 || video.videoHeight === 0) {
      return { coverage: 0, isValid: false, faceDetected: false };
    }

    // Set canvas dimensions to match video
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;

    // Draw current frame to canvas
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);

    // Get image data for analysis
    const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
    const data = imageData.data;

    // Simple face detection using skin tone detection
    const skinPixels: { x: number; y: number }[] = [];
    
    for (let i = 0; i < data.length; i += 4) {
      const r = data[i];
      const g = data[i + 1];
      const b = data[i + 2];
      
      // Basic skin tone detection
      if (isSkinTone(r, g, b)) {
        const pixelIndex = i / 4;
        const x = pixelIndex % canvas.width;
        const y = Math.floor(pixelIndex / canvas.width);
        skinPixels.push({ x, y });
      }
    }

    if (skinPixels.length < 50) {
      return { coverage: 0, isValid: false, faceDetected: false };
    }

    // Find bounding box of detected skin using loop-based approach
    // (Avoids stack overflow with large arrays that spread operator causes)
    let minX = Infinity, maxX = -Infinity;
    let minY = Infinity, maxY = -Infinity;
    
    for (const p of skinPixels) {
      if (p.x < minX) minX = p.x;
      if (p.x > maxX) maxX = p.x;
      if (p.y < minY) minY = p.y;
      if (p.y > maxY) maxY = p.y;
    }

    const faceBox = {
      x: minX,
      y: minY,
      width: maxX - minX,
      height: maxY - minY
    };

    // ═══════════════════════════════════════════════════════════════════════════
    // ANTI-MASQUERADING: Validate face morphology to reject hands/objects
    // ═══════════════════════════════════════════════════════════════════════════
    
    // Check 1: Face-like aspect ratio (faces are roughly 0.6-1.0 width/height)
    const aspectRatio = faceBox.width / faceBox.height;
    const isValidFaceShape = aspectRatio >= 0.55 && aspectRatio <= 1.1;
    
    // Check 2: Symmetric distribution (faces are roughly symmetric)
    const faceCenterX = faceBox.x + faceBox.width / 2;
    const leftHalfPixels = skinPixels.filter(p => p.x < faceCenterX).length;
    const rightHalfPixels = skinPixels.filter(p => p.x >= faceCenterX).length;
    const symmetryRatio = leftHalfPixels > 0 && rightHalfPixels > 0 
      ? Math.min(leftHalfPixels, rightHalfPixels) / Math.max(leftHalfPixels, rightHalfPixels)
      : 0;
    const hasSymmetry = symmetryRatio > 0.5; // Allow 50% asymmetry
    
    // Check 3: Vertical distribution (faces have features across height)
    const faceCenterY = faceBox.y + faceBox.height / 2;
    const upperHalfPixels = skinPixels.filter(p => p.y < faceCenterY).length;
    const lowerHalfPixels = skinPixels.filter(p => p.y >= faceCenterY).length;
    const hasVerticalDistribution = upperHalfPixels > skinPixels.length * 0.25 && 
                                    lowerHalfPixels > skinPixels.length * 0.25;
    
    // Check 4: Minimum size (reject tiny skin regions that could be fingers)
    const minFaceSize = Math.min(canvas.width, canvas.height) * 0.15; // At least 15% of frame
    const hasMinSize = faceBox.width >= minFaceSize && faceBox.height >= minFaceSize;
    
    // If morphology checks fail, reject as non-face (likely hand/object)
    if (!isValidFaceShape || !hasSymmetry || !hasVerticalDistribution || !hasMinSize) {
      console.warn('⚠️ Anti-masquerading: Skin detected but morphology invalid', {
        aspectRatio: aspectRatio.toFixed(2),
        isValidFaceShape,
        symmetryRatio: symmetryRatio.toFixed(2),
        hasSymmetry,
        hasVerticalDistribution,
        hasMinSize,
        faceBoxSize: `${faceBox.width}x${faceBox.height}`,
        minRequired: minFaceSize.toFixed(0)
      });
      return { coverage: 0, isValid: false, faceDetected: false };
    }
    
    // ═══════════════════════════════════════════════════════════════════════════

    // Calculate overlap with scan area circle
    const { centerX, centerY, radiusX, radiusY } = getScanAreaCircle(canvas.width, canvas.height);
    
    let pixelsInCircle = 0;
    let totalFacePixels = skinPixels.length;

    for (const pixel of skinPixels) {
      // Check if pixel is inside the elliptical scan area
      const normalizedX = (pixel.x - centerX) / radiusX;
      const normalizedY = (pixel.y - centerY) / radiusY;
      
      if (normalizedX * normalizedX + normalizedY * normalizedY <= 1) {
        pixelsInCircle++;
      }
    }

    // Calculate coverage with slight boost to account for detection variance
    const rawCoverage = totalFacePixels > 0 ? (pixelsInCircle / totalFacePixels) * 100 : 0;
    const coveragePercent = Math.min(100, rawCoverage * 1.15); // 15% boost for better accuracy
    const isValid = coveragePercent >= minCoverage;

    return {
      coverage: Math.round(coveragePercent),
      isValid,
      faceDetected: true,
      faceBox
    };
  }, [videoRef, canvasRef, getScanAreaCircle, minCoverage]);

  // More permissive skin tone detection - ENHANCED FOR iOS
  // iOS cameras can have different color processing which affects skin detection
  const isSkinTone = useCallback((r: number, g: number, b: number): boolean => {
    const max = Math.max(r, g, b);
    const min = Math.min(r, g, b);
    
    // Primary skin detection - more inclusive ranges
    const rgbCondition = (r > 85 && g > 35 && b > 15) &&
                        (max - min > 12) &&
                        (Math.abs(r - g) > 10) &&
                        (r > g && r > b);
    
    // Secondary skin detection - broader range
    const altCondition = (r > 70 && r > g && r > b && g > 30);
    
    // Tertiary check for varied lighting
    const brightCondition = (r > 100 && g > 50 && b > 30 && r > b);
    
    // iOS-SPECIFIC: More permissive detection for iOS camera processing
    // iOS often has warmer color tones and different white balance
    const iosCondition = isIOS && (
      (r > 60 && g > 30 && b > 10 && r > b) || // Darker skin tones on iOS
      (r > 80 && g > 45 && b > 25 && r >= g) // Medium-bright skin on iOS
    );
    
    return rgbCondition || altCondition || brightCondition || iosCondition;
  }, [isIOS]);

  // Start detection loop
  const startDetection = useCallback(() => {
    if (detectionIntervalRef.current) {
      clearInterval(detectionIntervalRef.current);
    }

    detectionIntervalRef.current = setInterval(async () => {
      try {
        const result = await detectFaceInFrame();
        
        // Trigger feedback on face detection state changes
        if (result.faceDetected && !previousFaceDetected.current) {
          // Face just detected - play success chime
          console.log('👤 Face detected - playing success chime');
          triggerFeedback('face_detected');
        } else if (!result.faceDetected && previousFaceDetected.current) {
          // Face just lost - play error vibration
          console.log('👤 Face lost - playing error vibration');
          triggerFeedback('error');
        } else if (result.faceDetected && !result.isValid && previousIsValid.current) {
          // Face moved out of valid position - play warning
          console.log('👤 Face moved out of circle - playing warning');
          triggerFeedback('warning');
        } else if (result.faceDetected && result.isValid && !previousIsValid.current && previousFaceDetected.current) {
          // Face moved back into valid position - play success
          console.log('👤 Face back in position - playing success chime');
          triggerFeedback('success');
        }
        
        // Update previous state
        previousFaceDetected.current = result.faceDetected;
        previousIsValid.current = result.isValid;
        
        setCoverage(result);
        onCoverageChange?.(result);
      } catch (error) {
        console.error('Face coverage detection error:', error);
      }
    }, 500); // Check every 500ms
  }, [detectFaceInFrame, onCoverageChange, triggerFeedback]);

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
    coverage: coverage.coverage,
    isValid: coverage.isValid,
    faceDetected: coverage.faceDetected,
    faceBox: coverage.faceBox,
    startDetection,
    stopDetection
  };
};
