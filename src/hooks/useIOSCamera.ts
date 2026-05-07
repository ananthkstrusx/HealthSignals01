// @deprecated UnifiedCameraProvider migration

import { useRef, useState, useCallback, useEffect } from 'react';
import { useMobileDetection } from './useMobileDetection';
import { useUnifiedCamera } from '@/camera/useUnifiedCamera';

export const useIOSCamera = () => {
  const { acquireCameraStream } = useUnifiedCamera();

  const { isIOS, deviceType } = useMobileDetection();
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  
  const [isActive, setIsActive] = useState(false);
  const [hasPermission, setHasPermission] = useState<boolean | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [needsUserInteraction, setNeedsUserInteraction] = useState(false);

  // iOS-specific camera constraints optimized for iPhone 12-17+
  const getIOSCameraConstraints = useCallback(() => {
    const baseConstraints = {
      video: {
        facingMode: 'user',
        width: { ideal: 640, min: 480, max: 1280 },
        height: { ideal: 480, min: 360, max: 720 },
        frameRate: { ideal: 30, min: 15, max: 30 }
      },
      audio: false
    };

    // Enhanced constraints for iPhone 12-17+ with better resolution support
    if (deviceType === 'mobile' && isIOS) {
      // iPhone 16/17 have higher resolution cameras - use conservative settings
      // to avoid overloading the browser with high-res video processing
      return {
        ...baseConstraints,
        video: {
          ...baseConstraints.video,
          // iOS-specific optimizations for iPhone 16/17
          facingMode: { ideal: 'user' },
          width: { ideal: 640, min: 480, max: 1280 }, // Conservative for compatibility
          height: { ideal: 480, min: 360, max: 720 },
          aspectRatio: { ideal: 4/3 },
          // CRITICAL: Don't over-specify constraints that iPhone 16/17 might reject
          resizeMode: 'none' as any // Let iOS handle scaling
        }
      };
    }

    return baseConstraints;
  }, [deviceType, isIOS]);

  const initializeIOSCamera = useCallback(async () => {
    try {
      setError(null);
      console.log('📱 Initializing iOS camera (iPhone 12-17+ optimized)...');
      
      const constraints = getIOSCameraConstraints();
      console.log('📱 iOS camera constraints:', JSON.stringify(constraints.video));
      
      const stream = await acquireCameraStream(constraints);
      
      streamRef.current = stream;
      
      // Log actual video track settings
      const videoTrack = stream.getVideoTracks()[0];
      if (videoTrack) {
        const settings = videoTrack.getSettings();
        console.log('📱 iOS camera actual settings:', settings);
      }
      
      if (videoRef.current) {
        const video = videoRef.current;
        
        // iOS-specific video configuration
        video.srcObject = stream;
        video.setAttribute('webkit-playsinline', 'true');
        video.setAttribute('playsinline', 'true');
        video.muted = true;
        video.autoplay = true;
        
        // iOS-specific styling - CRITICAL for face detection alignment
        video.style.transform = 'scaleX(-1)';
        video.style.objectFit = 'cover';
        video.style.webkitTransform = 'scaleX(-1)';
        
        // CRITICAL: Wait for video metadata to load before playing
        // This fixes iPhone 16/17 timing issues
        await new Promise<void>((resolve, reject) => {
          const timeout = setTimeout(() => {
            console.warn('⚠️ iOS video metadata timeout - attempting play anyway');
            resolve();
          }, 3000);
          
          video.onloadedmetadata = () => {
            clearTimeout(timeout);
            console.log(`📱 iOS video metadata loaded: ${video.videoWidth}x${video.videoHeight}`);
            resolve();
          };
          
          video.onerror = () => {
            clearTimeout(timeout);
            reject(new Error('Video element error'));
          };
        });
        
        // Handle iOS autoplay restrictions
        const playPromise = video.play();
        if (playPromise !== undefined) {
          await playPromise;
        }
        
        console.log(`✅ iOS camera initialized successfully: ${videoRef.current.videoWidth}x${videoRef.current.videoHeight}`);
      }
      
      setHasPermission(true);
      setIsActive(true);
      setNeedsUserInteraction(false);
      return true;
    } catch (err: any) {
      console.error('❌ iOS camera initialization failed:', err);
      
      // Handle iOS-specific errors
      if (err.name === 'NotAllowedError') {
        setHasPermission(false);
        setError('Camera access denied. Please allow camera access in Safari settings.');
      } else if (err.name === 'NotSupportedError') {
        setError('Camera not supported on this iOS device.');
      } else if (err.name === 'AbortError') {
        setNeedsUserInteraction(true);
        setError('Camera requires user interaction to start. Please tap to activate.');
      } else {
        setError(err.message || 'iOS camera access failed');
      }
      
      setIsActive(false);
      return false;
    }
  }, [getIOSCameraConstraints]);

  const ensureVideoPlayback = useCallback(async () => {
    if (!videoRef.current || !streamRef.current) return false;

    const video = videoRef.current;
    
    try {
      // Reconnect stream if needed
      if (video.srcObject !== streamRef.current) {
        console.log('🔄 Reconnecting iOS video stream...');
        video.srcObject = streamRef.current;
      }
      
      // iOS-specific video setup
      video.setAttribute('webkit-playsinline', 'true');
      video.setAttribute('playsinline', 'true');
      video.muted = true;
      
      // Ensure video is playing (iOS Safari can pause videos)
      if (video.paused) {
        const playPromise = video.play();
        if (playPromise !== undefined) {
          await playPromise;
        }
        console.log('✅ iOS video playback resumed');
      }
      
      // Reapply iOS-specific styling
      video.style.transform = 'scaleX(-1)';
      video.style.objectFit = 'cover';
      video.style.webkitTransform = 'scaleX(-1)';
      
      return true;
    } catch (error) {
      console.error('❌ Failed to ensure iOS video playback:', error);
      setNeedsUserInteraction(true);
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

    // iOS-optimized frame capture
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    
    // Handle mirrored video for iOS
    ctx.save();
    ctx.scale(-1, 1);
    ctx.drawImage(video, -canvas.width, 0);
    ctx.restore();
    
    return ctx.getImageData(0, 0, canvas.width, canvas.height);
  }, [isActive]);

  const cleanup = useCallback(() => {
    console.log('🧹 Cleaning up iOS camera...');
    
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
    setNeedsUserInteraction(false);
  }, []);

  // Handle iOS orientation changes
  useEffect(() => {
    if (!isIOS) return;

    const handleOrientationChange = () => {
      if (isActive) {
        setTimeout(() => {
          ensureVideoPlayback();
        }, 500);
      }
    };

    window.addEventListener('orientationchange', handleOrientationChange);
    return () => window.removeEventListener('orientationchange', handleOrientationChange);
  }, [isActive, isIOS, ensureVideoPlayback]);

  // Auto-initialize for iOS
  useEffect(() => {
    if (isIOS) {
      initializeIOSCamera().catch(console.error);
    }
    
    return cleanup;
  }, [isIOS, initializeIOSCamera, cleanup]);

  return {
    videoRef,
    canvasRef,
    isActive,
    hasPermission,
    error,
    needsUserInteraction,
    captureFrame,
    ensureVideoPlayback,
    cleanup,
    initializeIOSCamera,
    streamRef: streamRef.current
  };
};
