// @deprecated UnifiedCameraProvider migration\n// @deprecated UnifiedCameraProvider migration

import { useRef, useState, useCallback, useEffect } from 'react';
import { useUnifiedCamera } from '@/camera/useUnifiedCamera';

export const useStreamPersistentCamera = () => {
  const { acquireCameraStream } = useUnifiedCamera();

  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  
  const [isActive, setIsActive] = useState(false);
  const [hasPermission, setHasPermission] = useState<boolean | null>(null);
  const [error, setError] = useState<string | null>(null);

  const initializeCamera = useCallback(async () => {
    try {
      console.log('🎥 Initializing persistent camera stream...');
      
      // Get camera stream
      const stream = await acquireCameraStream({
        video: {
          facingMode: 'user',
          width: { ideal: 640 },
          height: { ideal: 480 }
        },
        audio: false
      });

      // Store stream reference
      streamRef.current = stream;
      console.log('✅ Camera stream obtained and stored');
      
      setHasPermission(true);
      setError(null);
      
      return stream;
    } catch (err: any) {
      console.error('❌ Camera initialization failed:', err);
      setHasPermission(false);
      setError(err.message || 'Camera access failed');
      throw err;
    }
  }, []);

  const connectVideoElement = useCallback(async () => {
    if (!videoRef.current || !streamRef.current) return false;

    const video = videoRef.current;
    
    try {
      // Connect stream to video element
      video.srcObject = streamRef.current;
      
      // Apply consistent styling
      video.style.transform = 'scaleX(-1)';
      video.style.objectFit = 'cover';
      
      // Wait for video to be ready and play
      await new Promise<void>((resolve, reject) => {
        const onCanPlay = async () => {
          try {
            await video.play();
            console.log('✅ Video element connected and playing');
            setIsActive(true);
            resolve();
          } catch (error) {
            reject(error);
          }
        };
        
        if (video.readyState >= 3) {
          onCanPlay();
        } else {
          video.addEventListener('canplay', onCanPlay, { once: true });
        }
      });
      
      return true;
    } catch (error) {
      console.error('❌ Failed to connect video element:', error);
      return false;
    }
  }, []);

  const ensureVideoPlaying = useCallback(async () => {
    if (!videoRef.current || !streamRef.current) return false;

    const video = videoRef.current;
    
    try {
      // Reconnect stream if needed
      if (video.srcObject !== streamRef.current) {
        console.log('🔄 Reconnecting stream to video element...');
        video.srcObject = streamRef.current;
      }
      
      // Ensure video is playing
      if (video.paused) {
        await video.play();
        console.log('✅ Video playback resumed');
      }
      
      // Reapply styling
      video.style.transform = 'scaleX(-1)';
      video.style.objectFit = 'cover';
      
      setIsActive(true);
      return true;
    } catch (error) {
      console.error('❌ Failed to ensure video playing:', error);
      return false;
    }
  }, []);

  const startCamera = useCallback(async () => {
    try {
      // Initialize camera if needed
      if (!streamRef.current) {
        await initializeCamera();
      }
      
      // Connect video element
      await connectVideoElement();
    } catch (error) {
      console.error('❌ Start camera failed:', error);
      throw error;
    }
  }, [initializeCamera, connectVideoElement]);

  const stopCamera = useCallback(() => {
    console.log('🛑 Stopping camera...');
    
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

  // Auto-start on mount
  useEffect(() => {
    startCamera().catch(console.error);
    
    return stopCamera;
  }, [startCamera, stopCamera]);

  return {
    videoRef,
    canvasRef,
    isActive,
    hasPermission,
    error,
    startCamera,
    stopCamera,
    captureFrame,
    ensureVideoPlaying,
    streamRef: streamRef.current
  };
};
