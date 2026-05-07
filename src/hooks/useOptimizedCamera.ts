// @deprecated UnifiedCameraProvider migration\n// @deprecated UnifiedCameraProvider migration

import { useRef, useState, useCallback, useEffect } from 'react';
import { useUnifiedCamera } from '@/camera/useUnifiedCamera';

interface CameraCapabilities {
  frameRate: { min: number; max: number; ideal: number };
  resolution: { width: number; height: number };
  facingMode: string;
  browserOptimizations: {
    useRequestAnimationFrame: boolean;
    enableHardwareAcceleration: boolean;
    optimalSettings: any;
  };
}

export const useOptimizedCamera = () => {
  const { acquireCameraStream } = useUnifiedCamera();

  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const animationFrameRef = useRef<number>();
  const streamMonitorRef = useRef<NodeJS.Timeout | null>(null);
  const performanceMetricsRef = useRef({
    frameCount: 0,
    lastFrameTime: 0,
    averageFrameRate: 0,
    memoryUsage: 0
  });
  
  const [isActive, setIsActive] = useState(false);
  const [hasPermission, setHasPermission] = useState<boolean | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [cameraCapabilities, setCameraCapabilities] = useState<CameraCapabilities | null>(null);

  // Browser and device detection for optimal settings
  const detectBrowserOptimizations = useCallback((): CameraCapabilities['browserOptimizations'] => {
    const userAgent = navigator.userAgent.toLowerCase();
    const isChrome = userAgent.includes('chrome') && !userAgent.includes('edg');
    const isSafari = userAgent.includes('safari') && !userAgent.includes('chrome');
    const isFirefox = userAgent.includes('firefox');
    const isMobile = /android|webos|iphone|ipad|ipod|blackberry|iemobile|opera mini/i.test(userAgent);

    return {
      useRequestAnimationFrame: !isMobile, // Desktop benefits more from RAF
      enableHardwareAcceleration: isChrome || isSafari,
      optimalSettings: {
        chrome: { frameRate: 30, bufferSize: 'auto' },
        safari: { frameRate: 24, bufferSize: 'small' },
        firefox: { frameRate: 25, bufferSize: 'medium' },
        mobile: { frameRate: 20, bufferSize: 'small' }
      }[isChrome ? 'chrome' : isSafari ? 'safari' : isFirefox ? 'firefox' : 'mobile']
    };
  }, []);

  // Intelligent frame rate detection and adaptation
  const detectOptimalFrameRate = useCallback(async (): Promise<number> => {
    try {
      if (!navigator.mediaDevices?.getSupportedConstraints) return 30;
      
      const supportedConstraints = navigator.mediaDevices.getSupportedConstraints();
      if (!supportedConstraints.frameRate) return 30;

      // Test different frame rates and find optimal
      const testRates = [60, 30, 24, 20, 15];
      for (const rate of testRates) {
        try {
          const testStream = await acquireCameraStream({
            video: { frameRate: { ideal: rate }, width: 640, height: 480 }
          });
          
          const track = testStream.getVideoTracks()[0];
          const settings = track.getSettings();
          testStream.getTracks().forEach(track => track.stop());
          
          if (settings.frameRate && settings.frameRate >= rate * 0.8) {
            console.log(`✅ Optimal frame rate detected: ${rate}fps`);
            return rate;
          }
        } catch (error) {
          continue;
        }
      }
      
      return 30; // Fallback
    } catch (error) {
      console.warn('Frame rate detection failed, using default 30fps');
      return 30;
    }
  }, []);

  // Enhanced memory management with efficient canvas operations
  const optimizedCaptureFrame = useCallback(() => {
    if (!videoRef.current || !canvasRef.current || !isActive) {
      return null;
    }

    const video = videoRef.current;
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d', { 
      alpha: false, // Disable alpha for better performance
      desynchronized: true, // Allow async rendering
      willReadFrequently: true // Optimize for frequent reads
    });
    
    if (!ctx || video.readyState < 2) return null;

    // Optimize canvas size only when needed
    if (canvas.width !== video.videoWidth || canvas.height !== video.videoHeight) {
      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;
    }

    try {
      ctx.drawImage(video, 0, 0);
      
      // Update performance metrics
      const now = performance.now();
      const metrics = performanceMetricsRef.current;
      metrics.frameCount++;
      
      if (metrics.lastFrameTime > 0) {
        const deltaTime = now - metrics.lastFrameTime;
        metrics.averageFrameRate = 1000 / deltaTime;
      }
      metrics.lastFrameTime = now;

      return ctx.getImageData(0, 0, canvas.width, canvas.height);
    } catch (error) {
      console.error('Frame capture error:', error);
      return null;
    }
  }, [isActive]);

  // Enhanced stream management with automatic recovery
  const startOptimizedCamera = useCallback(async () => {
    try {
      console.log('🚀 Starting optimized camera system...');
      
      // Clean up any existing stream
      if (streamRef.current) {
        streamRef.current.getTracks().forEach(track => track.stop());
      }

      // Detect optimal settings
      const browserOpts = detectBrowserOptimizations();
      const optimalFrameRate = await detectOptimalFrameRate();
      
      console.log('📊 Browser optimizations:', browserOpts);
      console.log('🎯 Optimal frame rate:', optimalFrameRate);

      const capabilities: CameraCapabilities = {
        frameRate: { min: 15, max: 60, ideal: optimalFrameRate },
        resolution: { width: 640, height: 480 },
        facingMode: 'user',
        browserOptimizations: browserOpts
      };

      setCameraCapabilities(capabilities);

      // Request optimized camera stream
      const stream = await acquireCameraStream({
        video: {
          facingMode: capabilities.facingMode,
          width: { ideal: capabilities.resolution.width },
          height: { ideal: capabilities.resolution.height },
          frameRate: { 
            min: capabilities.frameRate.min,
            ideal: capabilities.frameRate.ideal,
            max: capabilities.frameRate.max
          }
        },
        audio: false
      });

      console.log('✅ Optimized camera stream obtained');
      streamRef.current = stream;
      
      if (videoRef.current) {
        const video = videoRef.current;
        video.srcObject = stream;
        
        // Apply browser-specific optimizations
        if (capabilities.browserOptimizations.enableHardwareAcceleration) {
          video.style.transform = 'scaleX(-1) translateZ(0)'; // Enable hardware acceleration
        } else {
          video.style.transform = 'scaleX(-1)';
        }
        
        await new Promise<void>((resolve, reject) => {
          const onLoadedMetadata = async () => {
            try {
              await video.play();
              
              video.style.objectFit = 'cover';
              
              console.log('✅ Optimized video playing');
              setIsActive(true);
              setHasPermission(true);
              setError(null);
              
              // Start performance monitoring
              startStreamMonitoring();
              
              resolve();
            } catch (error) {
              reject(error);
            }
          };
          
          if (video.readyState >= 1) {
            onLoadedMetadata();
          } else {
            video.addEventListener('loadedmetadata', onLoadedMetadata, { once: true });
          }
          
          video.addEventListener('error', reject, { once: true });
        });
      }
    } catch (err: any) {
      console.error('❌ Optimized camera failed:', err);
      setHasPermission(false);
      setIsActive(false);
      setError(err.message || 'Camera access failed');
      throw err;
    }
  }, [detectBrowserOptimizations, detectOptimalFrameRate]);

  // Enhanced stream monitoring with performance metrics
  const startStreamMonitoring = useCallback(() => {
    if (streamMonitorRef.current) {
      clearInterval(streamMonitorRef.current);
    }
    
    streamMonitorRef.current = setInterval(() => {
      if (!streamRef.current || !videoRef.current) return;
      
      const stream = streamRef.current;
      const video = videoRef.current;
      
      // Check stream health
      const isStreamActive = stream.getTracks().some(track => track.readyState === 'live');
      const isVideoPlaying = !video.paused && video.readyState >= 2;
      
      if (!isStreamActive || !isVideoPlaying) {
        console.warn('⚠️ Stream health issue detected, attempting recovery...');
        
        // Attempt automatic recovery
        if (video.paused) {
          video.play().catch(console.error);
        }
        
        // Re-apply styling if needed
        if (!video.style.transform.includes('scaleX(-1)')) {
          video.style.transform = 'scaleX(-1)';
          video.style.objectFit = 'cover';
        }
      }
      
      // Log performance metrics periodically
      const metrics = performanceMetricsRef.current;
      if (metrics.frameCount % 60 === 0) { // Every 60 frames
        console.log('📊 Camera performance:', {
          frameRate: metrics.averageFrameRate.toFixed(1) + 'fps',
          frameCount: metrics.frameCount,
          memoryUsage: (performance as any).memory?.usedJSHeapSize || 'unknown'
        });
      }
    }, 2000);
    
    console.log('📹 Enhanced stream monitoring started');
  }, []);

  const stopOptimizedCamera = useCallback(() => {
    console.log('🛑 Stopping optimized camera...');
    
    // Stop monitoring
    if (streamMonitorRef.current) {
      clearInterval(streamMonitorRef.current);
      streamMonitorRef.current = null;
    }
    
    // Stop animation frame
    if (animationFrameRef.current) {
      cancelAnimationFrame(animationFrameRef.current);
    }
    
    // Stop stream
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(track => {
        track.stop();
        console.log('🔌 Track stopped:', track.kind, track.label);
      });
      streamRef.current = null;
    }
    
    // Clean video element
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    
    // Reset state
    setIsActive(false);
    setHasPermission(null);
    setError(null);
    setCameraCapabilities(null);
    
    // Reset performance metrics
    performanceMetricsRef.current = {
      frameCount: 0,
      lastFrameTime: 0,
      averageFrameRate: 0,
      memoryUsage: 0
    };
  }, []);

  // Memory cleanup on unmount
  useEffect(() => {
    return () => {
      stopOptimizedCamera();
    };
  }, [stopOptimizedCamera]);

  return {
    videoRef,
    canvasRef,
    isActive,
    hasPermission,
    error,
    cameraCapabilities,
    startCamera: startOptimizedCamera,
    stopCamera: stopOptimizedCamera,
    captureFrame: optimizedCaptureFrame,
    performanceMetrics: performanceMetricsRef.current
  };
};
