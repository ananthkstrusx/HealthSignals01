
import { useState, useEffect, useRef } from "react";

interface PostureState {
  isVertical: boolean;
  distanceValid: boolean;
  headTiltDetected: boolean;
  faceDetected: boolean;
}

export function usePostureDetection(
  videoRef: React.RefObject<HTMLVideoElement>,
  isScanning: boolean
) {
  const [postureState, setPostureState] = useState<PostureState>({
    isVertical: true,
    distanceValid: true,
    headTiltDetected: false,
    faceDetected: false
  });

  const detectionIntervalRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    if (!isScanning || !videoRef.current) {
      if (detectionIntervalRef.current) {
        clearInterval(detectionIntervalRef.current);
        detectionIntervalRef.current = null;
      }
      return;
    }

    // Simple posture detection based on device orientation and video dimensions
    const detectPosture = () => {
      if (!videoRef.current) return;

      const video = videoRef.current;
      const videoWidth = video.videoWidth;
      const videoHeight = video.videoHeight;
      
      // Check device orientation (90 degree vertical check)
      const isVertical = window.innerHeight > window.innerWidth;
      
      // Estimate distance based on video resolution and face detection
      // Higher resolution suggests closer distance
      const estimatedDistance = videoWidth > 1000 ? "close" : videoWidth < 600 ? "far" : "optimal";
      const distanceValid = estimatedDistance === "optimal" || 
                           (videoWidth >= 640 && videoWidth <= 1024);

      // Simple head tilt detection based on video aspect ratio changes
      const aspectRatio = videoWidth / videoHeight;
      const headTiltDetected = Math.abs(aspectRatio - 1) > 0.3; // Significant deviation from square

      // Basic face detection simulation (in real implementation, use face detection API)
      const faceDetected = videoWidth > 0 && videoHeight > 0;

      setPostureState({
        isVertical,
        distanceValid,
        headTiltDetected,
        faceDetected
      });
    };

    // Run detection every 500ms during scanning
    detectionIntervalRef.current = setInterval(detectPosture, 500);
    
    // Initial detection
    detectPosture();

    return () => {
      if (detectionIntervalRef.current) {
        clearInterval(detectionIntervalRef.current);
        detectionIntervalRef.current = null;
      }
    };
  }, [isScanning, videoRef]);

  return postureState;
}
