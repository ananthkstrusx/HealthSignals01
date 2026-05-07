// @deprecated UnifiedCameraProvider migration
import { useRef, useState, useCallback, useEffect } from 'react';
import { useMobileDetection } from './useMobileDetection';
import { Camera } from '@capacitor/camera';
import { useUnifiedCamera } from '@/camera/useUnifiedCamera';

export const useAndroidCamera = () => {
  const { acquireCameraStream } = useUnifiedCamera();

  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const { isAndroid, deviceType } = useMobileDetection();
  
  const [isActive, setIsActive] = useState(false);
  const [hasPermission, setHasPermission] = useState<boolean | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Android-specific camera constraints with Samsung phone/tablet optimizations
  const getAndroidCameraConstraints = useCallback(() => {
    const userAgent = navigator.userAgent;
    
    // Detect Samsung tablets (SM-T and SM-X series: Galaxy Tab)
    const isSamsungTablet = /SM-T|SM-X/i.test(userAgent);
    const isSamsungPhone = /Samsung|SM-|Galaxy/i.test(userAgent) && !isSamsungTablet;
    
    const baseConstraints = {
      video: {
        facingMode: 'user',
        width: { ideal: 640, min: 320, max: 1280 },
        height: { ideal: 480, min: 240, max: 720 },
        frameRate: { ideal: 30, min: 15, max: 30 }
      },
      audio: false
    };

    // Samsung tablet optimizations - allow higher resolution for larger screens
    if (isSamsungTablet) {
      console.log('📱 Samsung tablet detected - using tablet-optimized constraints');
      return {
        ...baseConstraints,
        video: {
          facingMode: 'user',
          width: { ideal: 720, min: 480, max: 1280 },
          height: { ideal: 720, min: 480, max: 960 },
          frameRate: { ideal: 30, min: 15, max: 30 },
          aspectRatio: { ideal: 1 } // Square aspect for face framing
        }
      };
    }

    // Samsung phone optimizations
    if (isSamsungPhone) {
      console.log('📱 Samsung phone detected - using phone-optimized constraints');
      return {
        ...baseConstraints,
        video: {
          ...baseConstraints.video,
          width: { ideal: 640 },
          height: { ideal: 480 },
          frameRate: { ideal: 24, max: 30 }, // More conservative for Samsung phones
          facingMode: { ideal: 'user' }
        }
      };
    }

    return baseConstraints;
  }, []);

  const requestAndroidPermissions = useCallback(async () => {
    try {
      // Check if we're in a Capacitor environment for native permissions
      if ((window as any)?.Capacitor) {
        try {
          const permission = await Camera.checkPermissions();
          
          if (permission.camera !== 'granted') {
            const requested = await Camera.requestPermissions();
            if (requested.camera !== 'granted') {
              throw new Error('Camera permission denied');
            }
          }
        } catch (error) {
          console.warn('Capacitor Camera plugin not available:', error);
          // Continue with web permissions
        }
      }
      
      return true;
    } catch (error) {
      console.warn('Native permission check failed, continuing with web permissions:', error);
      return true; // Continue with web permissions
    }
  }, []);

  const initializeAndroidCamera = useCallback(async () => {
    if (!isAndroid) return false;

    try {
      setError(null);
      console.log('🤖 Initializing Android camera...');

      // Request native permissions if available
      await requestAndroidPermissions();

      // Get Android-optimized constraints
      const constraints = getAndroidCameraConstraints();
      console.log('📱 Using Android camera constraints:', constraints);

      // Try to get camera stream with Android-specific handling
      const stream = await acquireCameraStream(constraints);
      
      streamRef.current = stream;
      
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        
        // Android-specific video element configuration
        videoRef.current.setAttribute('playsinline', 'true');
        videoRef.current.setAttribute('webkit-playsinline', 'true');
        videoRef.current.muted = true;
        
        // Wait for video to be ready
        await new Promise<void>((resolve, reject) => {
          const video = videoRef.current!;
          
          const onLoadedMetadata = () => {
            video.removeEventListener('loadedmetadata', onLoadedMetadata);
            video.removeEventListener('error', onError);
            resolve();
          };
          
          const onError = (error: Event) => {
            video.removeEventListener('loadedmetadata', onLoadedMetadata);
            video.removeEventListener('error', onError);
            reject(error);
          };
          
          video.addEventListener('loadedmetadata', onLoadedMetadata);
          video.addEventListener('error', onError);
          
          if (video.readyState >= 1) {
            onLoadedMetadata();
          }
        });

        await videoRef.current.play();
        console.log('✅ Android camera initialized successfully');
      }

      setHasPermission(true);
      setIsActive(true);
      return true;

    } catch (error: any) {
      console.error('❌ Android camera initialization failed:', error);
      setError(`Android camera error: ${error.message}`);
      setHasPermission(false);
      setIsActive(false);
      return false;
    }
  }, [isAndroid, getAndroidCameraConstraints, requestAndroidPermissions]);

  const ensureVideoPlayback = useCallback(async () => {
    if (!videoRef.current || !streamRef.current || !isAndroid) return false;

    const video = videoRef.current;
    
    try {
      // Reconnect stream if needed
      if (video.srcObject !== streamRef.current) {
        video.srcObject = streamRef.current;
      }

      // Android-specific playback handling
      if (video.paused) {
        // On Android, sometimes we need to handle user gesture requirements
        try {
          await video.play();
        } catch (playError: any) {
          if (playError.name === 'NotAllowedError') {
            console.warn('⚠️ Android requires user gesture for video play');
            // The video will play when user interacts with the interface
          } else {
            throw playError;
          }
        }
      }

      return true;
    } catch (error) {
      console.error('❌ Android video playback failed:', error);
      return false;
    }
  }, [isAndroid]);

  const captureFrame = useCallback(() => {
    if (!videoRef.current || !canvasRef.current || !isActive) {
      return null;
    }

    const video = videoRef.current;
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    
    if (!ctx || video.readyState < 2) return null;

    // Android-specific frame capture optimizations
    canvas.width = video.videoWidth || 640;
    canvas.height = video.videoHeight || 480;
    
    try {
      ctx.drawImage(video, 0, 0);
      return ctx.getImageData(0, 0, canvas.width, canvas.height);
    } catch (error) {
      console.error('❌ Android frame capture failed:', error);
      return null;
    }
  }, [isActive]);

  const cleanup = useCallback(() => {
    console.log('🧹 Cleaning up Android camera...');
    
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

  // Auto-initialize for Android devices
  useEffect(() => {
    if (isAndroid) {
      initializeAndroidCamera();
    }
    
    return cleanup;
  }, [isAndroid, initializeAndroidCamera, cleanup]);

  return {
    videoRef,
    canvasRef,
    isActive,
    hasPermission,
    error,
    captureFrame,
    ensureVideoPlayback,
    cleanup,
    initializeAndroidCamera,
    streamRef: streamRef.current
  };
};
