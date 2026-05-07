// @deprecated UnifiedCameraProvider migration
import { useRef, useState, useCallback, useEffect } from 'react';
import { useUnifiedCamera } from '@/camera/useUnifiedCamera';

export const useIPadMacCamera = () => {
  const { acquireCameraStream } = useUnifiedCamera();

  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  
  const [isActive, setIsActive] = useState(false);
  const [hasPermission, setHasPermission] = useState<boolean | null>(null);
  const [error, setError] = useState<string | null>(null);

  const initializeCamera = useCallback(async () => {
    try {
      setError(null);
      console.log('🎥 Initializing iPad/Mac camera...');
      
      // iPad/Mac optimized constraints with 4:3 aspect ratio for better face framing
      const constraints = {
        video: {
          facingMode: 'user',
          width: { ideal: 640, min: 480 },
          height: { ideal: 480, min: 360 },
          aspectRatio: { ideal: 4/3 } // 4:3 aspect ratio for better face framing
        },
        audio: false
      };

      const stream = await acquireCameraStream(constraints);
      streamRef.current = stream;
      
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        
        // Apply iPad/Mac-specific styling for proper orientation
        videoRef.current.style.transform = 'scaleX(-1)';
        videoRef.current.style.objectFit = 'cover';
        videoRef.current.style.objectPosition = 'center';
        
        // Safari-specific optimizations
        videoRef.current.setAttribute('playsinline', 'true');
        videoRef.current.setAttribute('webkit-playsinline', 'true');
        videoRef.current.muted = true;
        videoRef.current.autoplay = true;
        
        // Wait for video to be ready with improved event handling for iPad/Safari
        await new Promise<void>((resolve, reject) => {
          const video = videoRef.current!;
          let resolved = false;
          
          const onReady = async () => {
            if (resolved) return;
            resolved = true;
            video.removeEventListener('canplay', onReady);
            video.removeEventListener('loadeddata', onReady);
            video.removeEventListener('loadedmetadata', onReady);
            
            try {
              await video.play();
              console.log('✅ iPad/Mac camera initialized successfully');
              setIsActive(true);
              resolve();
            } catch (error) {
              reject(error);
            }
          };
          
          const onError = (error: Event) => {
            if (resolved) return;
            resolved = true;
            reject(error);
          };
          
          // Check if already ready
          if (video.readyState >= 2) {
            onReady();
          } else {
            // Add multiple event listeners for better compatibility
            video.addEventListener('canplay', onReady, { once: true });
            video.addEventListener('loadeddata', onReady, { once: true });
            video.addEventListener('loadedmetadata', onReady, { once: true });
            video.addEventListener('error', onError, { once: true });
            
            // Fallback timeout for iPad Safari (4 seconds)
            setTimeout(() => {
              if (!resolved && video.srcObject) {
                console.warn('⚠️ iPad/Mac camera: Fallback timeout triggered');
                onReady();
              }
            }, 4000);
          }
        });
      }
      
      setHasPermission(true);
      return true;
    } catch (err: any) {
      console.error('❌ iPad/Mac camera initialization failed:', err);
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
      
      // Reapply styling
      video.style.transform = 'scaleX(-1)';
      video.style.objectFit = 'cover';
      video.style.objectPosition = 'center';
      
      setIsActive(true);
      return true;
    } catch (error) {
      console.error('❌ iPad/Mac video playback failed:', error);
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
    console.log('🧹 Cleaning up iPad/Mac camera...');
    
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
    initializeCamera();
    return cleanup;
  }, [initializeCamera, cleanup]);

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
