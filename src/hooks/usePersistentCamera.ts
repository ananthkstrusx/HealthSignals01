// @deprecated UnifiedCameraProvider migration\n// @deprecated UnifiedCameraProvider migration

import { useRef, useState, useCallback, useEffect } from 'react';
import { useUnifiedCamera } from '@/camera/useUnifiedCamera';

export const usePersistentCamera = () => {
  const { acquireCameraStream } = useUnifiedCamera();

  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  
  const [isStreamActive, setIsStreamActive] = useState(false);
  const [hasPermission, setHasPermission] = useState<boolean | null>(null);
  const [cameraError, setCameraError] = useState<string | null>(null);

  const startCamera = useCallback(async () => {
    try {
      console.log('🎥 Starting persistent camera...');
      
      // Clean up any existing stream first
      if (streamRef.current) {
        streamRef.current.getTracks().forEach(track => track.stop());
        streamRef.current = null;
      }

      // Get fresh camera stream
      const stream = await acquireCameraStream({
        video: {
          facingMode: 'user',
          width: { ideal: 640 },
          height: { ideal: 480 }
        },
        audio: false
      });

      console.log('✅ Camera stream obtained');
      streamRef.current = stream;
      
      if (videoRef.current) {
        const video = videoRef.current;
        video.srcObject = stream;
        
        // Apply consistent styling
        video.style.transform = 'scaleX(-1)';
        video.style.objectFit = 'cover';
        
        // Wait for video to be ready and start playing
        await new Promise<void>((resolve, reject) => {
          const onCanPlay = async () => {
            try {
              await video.play();
              console.log('✅ Video playing with persistent stream');
              setIsStreamActive(true);
              setHasPermission(true);
              setCameraError(null);
              resolve();
            } catch (error) {
              console.error('❌ Failed to play video:', error);
              reject(error);
            }
          };
          
          if (video.readyState >= 3) {
            onCanPlay();
          } else {
            video.addEventListener('canplay', onCanPlay, { once: true });
          }
          
          video.addEventListener('error', reject, { once: true });
          
          // Timeout fallback
          setTimeout(() => {
            reject(new Error('Video loading timeout'));
          }, 10000);
        });
      }
    } catch (error: any) {
      console.error('❌ Camera failed:', error);
      setHasPermission(false);
      setIsStreamActive(false);
      setCameraError(error.message || 'Camera access failed');
      throw error;
    }
  }, []);

  const ensureVideoPlaying = useCallback(async () => {
    if (!videoRef.current || !streamRef.current) {
      console.log('🔄 Video or stream not available, restarting camera...');
      await startCamera();
      return;
    }

    const video = videoRef.current;
    
    try {
      // Reconnect stream if disconnected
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
      
      setIsStreamActive(true);
    } catch (error) {
      console.error('❌ Failed to ensure video playing:', error);
      // Try to restart camera if video fails
      await startCamera();
    }
  }, [startCamera]);

  const captureFrame = useCallback(() => {
    if (!videoRef.current || !canvasRef.current || !isStreamActive) {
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
  }, [isStreamActive]);

  const cleanup = useCallback(() => {
    console.log('🧹 Cleaning up persistent camera...');
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(track => track.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setIsStreamActive(false);
    setHasPermission(null);
    setCameraError(null);
  }, []);

  // Auto-initialize camera on mount
  useEffect(() => {
    startCamera().catch(console.error);
    
    return cleanup;
  }, [startCamera, cleanup]);

  // Monitor stream health
  useEffect(() => {
    if (!isStreamActive) return;

    const healthCheckInterval = setInterval(() => {
      const video = videoRef.current;
      const stream = streamRef.current;
      
      if (!video || !stream) return;
      
      // Check if stream is still active
      const tracks = stream.getTracks();
      const hasActiveTracks = tracks.some(track => track.readyState === 'live');
      
      if (!hasActiveTracks || video.paused || video.ended) {
        console.log('🔍 Stream health check: restoring video...');
        ensureVideoPlaying().catch(console.error);
      }
    }, 5000); // Check every 5 seconds

    return () => clearInterval(healthCheckInterval);
  }, [isStreamActive, ensureVideoPlaying]);

  return {
    videoRef,
    canvasRef,
    isStreamActive,
    hasPermission,
    cameraError,
    startCamera,
    captureFrame,
    cleanup,
    ensureVideoPlaying
  };
};
