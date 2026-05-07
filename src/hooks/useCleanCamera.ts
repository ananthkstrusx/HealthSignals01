// @deprecated UnifiedCameraProvider migration

import { useRef, useState, useCallback, useEffect } from 'react';
import { useMobileDetection } from './useMobileDetection';
import { useAndroidCamera } from './useAndroidCamera';
import { useIOSCamera } from './useIOSCamera';
import { useIPadMacCamera } from './useIPadMacCamera';
import { useUnifiedCamera } from '@/camera/useUnifiedCamera';

export const useCleanCamera = () => {
  const { acquireCameraStream } = useUnifiedCamera();

  const { isAndroid, isIOS, isIPad, isMacSafari } = useMobileDetection();
  const androidCamera = useAndroidCamera();
  const iosCamera = useIOSCamera();
  const ipadMacCamera = useIPadMacCamera();
  
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  
  const [isActive, setIsActive] = useState(false);
  const [hasPermission, setHasPermission] = useState<boolean | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Use platform-specific camera implementations
  // Note: These conditional returns should happen AFTER all hooks are declared
  const platformCamera = (isIPad || isMacSafari) ? ipadMacCamera :
                         isAndroid ? androidCamera :
                         isIOS ? iosCamera : null;

  // Default camera implementation for desktop and other platforms
  const initializeDefaultCamera = useCallback(async () => {
    try {
      setError(null);
      console.log('🎥 Initializing default camera...');
      
      const constraints = {
        video: {
          facingMode: 'user',
          width: { ideal: 640 },
          height: { ideal: 480 }
        },
        audio: false
      };

      const stream = await acquireCameraStream(constraints);
      streamRef.current = stream;
      
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        videoRef.current.style.transform = 'scaleX(-1)';
        videoRef.current.style.objectFit = 'cover';
        
        await videoRef.current.play();
        console.log('✅ Default camera initialized successfully');
      }
      
      setHasPermission(true);
      setIsActive(true);
      return true;
    } catch (err: any) {
      console.error('❌ Default camera initialization failed:', err);
      setHasPermission(false);
      setError(err.message || 'Camera access failed');
      setIsActive(false);
      return false;
    }
  }, []);

  const ensureVideoPlayback = useCallback(async () => {
    if (!videoRef.current || !streamRef.current) return false;

    const video = videoRef.current;
    
    try {
      if (video.srcObject !== streamRef.current) {
        video.srcObject = streamRef.current;
      }
      
      if (video.paused) {
        await video.play();
      }
      
      video.style.transform = 'scaleX(-1)';
      video.style.objectFit = 'cover';
      
      return true;
    } catch (error) {
      console.error('❌ Video playback failed:', error);
      return false;
    }
  }, []);

  const captureFrame = useCallback(() => {
    if (!videoRef.current || !canvasRef.current || !isActive) {
      return null;
    }

    const video = videoRef.current;
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    
    if (!ctx || video.readyState < 2) return null;

    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    ctx.drawImage(video, 0, 0);
    
    return ctx.getImageData(0, 0, canvas.width, canvas.height);
  }, [isActive]);

  const cleanup = useCallback(() => {
    console.log('🧹 Cleaning up default camera...');
    
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(track => track.stop());
      streamRef.current = null;
    }
    
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    
    setIsActive(false);
    setHasPermission(null);
    setError(null);
  }, []);

  useEffect(() => {
    if (!platformCamera) {
      initializeDefaultCamera();
    }
    return cleanup;
  }, [initializeDefaultCamera, cleanup, platformCamera]);

  // Return platform-specific camera if available
  if (platformCamera) {
    return platformCamera;
  }

  return {
    videoRef,
    canvasRef,
    isActive,
    hasPermission,
    error,
    captureFrame,
    ensureVideoPlayback,
    cleanup,
    streamRef: streamRef.current
  };
};
