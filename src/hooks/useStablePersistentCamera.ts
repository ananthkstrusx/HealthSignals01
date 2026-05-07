// @deprecated UnifiedCameraProvider migration

import { useRef, useState, useCallback, useEffect } from 'react';
import { useUnifiedCamera } from '@/camera/useUnifiedCamera';

export type CameraFacingMode = 'user' | 'environment';
export type ScanCameraMode = 'face' | 'finger';

export const useStablePersistentCamera = (initialScanMode: ScanCameraMode = 'face') => {
  const { acquireCameraStream } = useUnifiedCamera();

  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const initializationRef = useRef<boolean>(false);
  const isActiveRef = useRef<boolean>(false);
  const scanProtectionRef = useRef<boolean>(false);
  const currentFacingModeRef = useRef<CameraFacingMode>(initialScanMode === 'finger' ? 'environment' : 'user');
  
  const [isActive, setIsActive] = useState(false);
  const [hasPermission, setHasPermission] = useState<boolean | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [currentScanMode, setCurrentScanMode] = useState<ScanCameraMode>(initialScanMode);
  const [isSwitchingCamera, setIsSwitchingCamera] = useState(false);

  // Stream health monitoring
  const checkStreamHealth = useCallback(() => {
    if (!streamRef.current) return false;
    
    const tracks = streamRef.current.getVideoTracks();
    if (tracks.length === 0) return false;
    
    const track = tracks[0];
    const isHealthy = track.readyState === 'live' && track.enabled;
    
    console.log('🔍 Stream health check:', {
      readyState: track.readyState,
      enabled: track.enabled,
      isHealthy
    });
    
    return isHealthy;
  }, []);

  // Detect Samsung devices for optimized constraints
  const isSamsung = typeof navigator !== 'undefined' && navigator.userAgent.includes('Samsung');
  
  // Get device-optimized camera constraints
  const getCameraConstraints = useCallback((facingMode: CameraFacingMode): MediaStreamConstraints => {
    // Samsung-specific constraints (S25, S26, etc.)
    if (isSamsung) {
      console.log('📱 Using Samsung-optimized camera constraints');
      return {
        video: {
          facingMode: { ideal: facingMode },
          width: { ideal: 640 },
          height: { ideal: 480 },
          frameRate: { ideal: 24, max: 30 }
        },
        audio: false
      };
    }
    
    // iOS constraints
    const isIOS = typeof navigator !== 'undefined' && /iPhone|iPad|iPod/.test(navigator.userAgent);
    if (isIOS) {
      console.log('📱 Using iOS-optimized camera constraints');
      return {
        video: {
          facingMode: facingMode,
          width: { ideal: 1280 },
          height: { ideal: 720 },
          frameRate: { ideal: 30 }
        },
        audio: false
      };
    }
    
    // Default constraints — upgraded to 720p with minimal resampling
    const videoConstraints: Record<string, any> = {
      facingMode: facingMode,
      width: { ideal: 1280 },
      height: { ideal: 720 },
      frameRate: { ideal: 30 },
      resizeMode: 'none', // minimize browser-side resampling
    };
    return {
      video: videoConstraints as MediaTrackConstraints,
      audio: false
    };
  }, [isSamsung]);

  // Stable initialization with scan protection
  const initializeCamera = useCallback(async (facingMode: CameraFacingMode = 'user') => {
    // Prevent multiple initialization attempts
    if (initializationRef.current) {
      console.log('⚠️ Camera already initializing, skipping...');
      return;
    }
    
    initializationRef.current = true;

    try {
      console.log(`🎥 Initializing camera with facingMode: ${facingMode}...`);
      
      // Get device-optimized camera constraints
      const constraints = getCameraConstraints(facingMode);
      console.log('📹 Camera constraints:', JSON.stringify(constraints.video));
      
      // Get camera stream with optimal settings
      const stream = await acquireCameraStream(constraints);

      streamRef.current = stream;
      currentFacingModeRef.current = facingMode;
      isActiveRef.current = true;
      console.log(`✅ Camera stream obtained (${facingMode})`);
      
      // Connect to video element immediately
      if (videoRef.current) {
        const video = videoRef.current;
        video.srcObject = stream;
        
        // Critical mobile attributes for autoplay (especially Samsung)
        video.setAttribute('playsinline', 'true');
        video.setAttribute('webkit-playsinline', 'true');
        video.setAttribute('autoplay', 'true');
        video.muted = true;
        video.playsInline = true;
        video.autoplay = true;
        
        // Apply styling - mirror only for front camera (user mode)
        video.style.transform = facingMode === 'user' ? 'scaleX(-1)' : 'none';
        video.style.objectFit = 'cover';
        
        // Samsung-specific: Wait for loadeddata event to ensure frames are available
        if (isSamsung) {
          console.log('📱 Samsung: Waiting for loadeddata event...');
          await new Promise<void>((resolve) => {
            const onLoadedData = () => {
              video.removeEventListener('loadeddata', onLoadedData);
              console.log('✅ Samsung: loadeddata event received');
              resolve();
            };
            video.addEventListener('loadeddata', onLoadedData, { once: true });
            
            // Fallback timeout for Samsung (2 seconds)
            setTimeout(() => {
              video.removeEventListener('loadeddata', onLoadedData);
              console.warn('⚠️ Samsung: loadeddata timeout, proceeding anyway');
              resolve();
            }, 2000);
          });
        } else {
          // Non-Samsung: Wait for video metadata to load with timeout
          await new Promise<void>((resolve, reject) => {
            const timeoutId = setTimeout(() => {
              console.warn('⚠️ Video metadata load timeout, proceeding anyway');
              resolve();
            }, 3000);
            
            const onLoadedMetadata = () => {
              clearTimeout(timeoutId);
              video.removeEventListener('loadedmetadata', onLoadedMetadata);
              console.log('✅ Video metadata loaded');
              resolve();
            };
            
            if (video.readyState >= 1) {
              clearTimeout(timeoutId);
              resolve();
            } else {
              video.addEventListener('loadedmetadata', onLoadedMetadata, { once: true });
            }
          });
        }
        
        // Start playing with retry logic for Samsung/Android
        try {
          await video.play();
          console.log('✅ Video connected and playing');
        } catch (playError: any) {
          if (playError.name === 'NotAllowedError') {
            console.warn('⚠️ Autoplay blocked, will play on user interaction');
            // Still set as ready - video will play when user taps Start Scan
          } else {
            throw playError;
          }
        }
      }
      
      setHasPermission(true);
      setIsActive(true);
      setError(null);
      initializationRef.current = false;
      
      // Attempt to lock exposure, white balance, and gain after 2 seconds
      setTimeout(() => {
        try {
          const track = stream.getVideoTracks()[0];
          if (track && typeof track.applyConstraints === 'function') {
            const capabilities = track.getCapabilities?.() as any;
            const advancedConstraints: any[] = [];
            
            if (capabilities?.exposureMode?.includes('manual')) {
              advancedConstraints.push({ exposureMode: 'manual' });
              console.log('🔒 Exposure locked to manual');
            }
            if (capabilities?.whiteBalanceMode?.includes('manual')) {
              advancedConstraints.push({ whiteBalanceMode: 'manual' });
              console.log('🔒 White balance locked to manual');
            }
            // Attempt gain lock (ISO) — available on some mobile browsers
            if (capabilities?.iso) {
              const currentIso = (track.getSettings() as any).iso;
              if (currentIso) {
                advancedConstraints.push({ iso: currentIso });
                console.log(`🔒 Gain (ISO) locked to ${currentIso}`);
              }
            }
            
            if (advancedConstraints.length > 0) {
              track.applyConstraints({ advanced: advancedConstraints } as any).catch(() => {
                console.log('ℹ️ Exposure/WB/Gain lock not supported on this device');
              });
            }
          }
        } catch {
          // Graceful fallback — locks are best-effort
          console.log('ℹ️ Camera parameter locks not available');
        }
      }, 2000);
      
    } catch (err: any) {
      console.error('❌ Camera initialization failed:', err);
      setHasPermission(false);
      setError(err.message || 'Camera access failed');
      initializationRef.current = false;
      isActiveRef.current = false;
      throw err;
    }
  }, [getCameraConstraints]);

  // Switch camera for different scan modes
  const switchToScanMode = useCallback(async (newMode: ScanCameraMode) => {
    if (newMode === currentScanMode && isActiveRef.current) {
      console.log(`📷 Already in ${newMode} mode, skipping switch`);
      return;
    }

    console.log(`🔄 Switching camera from ${currentScanMode} to ${newMode}...`);
    setIsSwitchingCamera(true);
    
    try {
      // Stop existing stream
      if (streamRef.current) {
        streamRef.current.getTracks().forEach(track => {
          console.log(`🛑 Stopping track: ${track.kind} (${track.label})`);
          track.stop();
        });
        streamRef.current = null;
      }
      
      if (videoRef.current) {
        videoRef.current.srcObject = null;
      }
      
      // Reset initialization flag to allow re-init
      initializationRef.current = false;
      isActiveRef.current = false;
      
      // Determine new facing mode
      const newFacingMode: CameraFacingMode = newMode === 'finger' ? 'environment' : 'user';
      
      // Small delay for camera release on some devices
      await new Promise(resolve => setTimeout(resolve, 300));
      
      // Initialize with new facing mode
      await initializeCamera(newFacingMode);
      
      setCurrentScanMode(newMode);
      console.log(`✅ Camera switched to ${newMode} mode (${newFacingMode})`);
      
    } catch (err: any) {
      console.error('❌ Failed to switch camera:', err);
      setError(err.message || 'Failed to switch camera');
      
      // Try to recover by switching back to original mode
      try {
        const originalFacingMode: CameraFacingMode = currentScanMode === 'finger' ? 'environment' : 'user';
        initializationRef.current = false;
        await initializeCamera(originalFacingMode);
      } catch (recoveryError) {
        console.error('❌ Recovery failed:', recoveryError);
      }
    } finally {
      setIsSwitchingCamera(false);
    }
  }, [currentScanMode, initializeCamera]);

  // Enhanced video connection with health monitoring
  const ensureVideoConnection = useCallback(async () => {
    if (!videoRef.current || !streamRef.current) return false;

    const video = videoRef.current;
    
    try {
      // Check if stream is still healthy
      if (!checkStreamHealth()) {
        console.log('🔄 Stream unhealthy, attempting recovery...');
        return false;
      }
      
      // Reconnect if needed
      if (video.srcObject !== streamRef.current) {
        console.log('🔄 Reconnecting stream to video element...');
        video.srcObject = streamRef.current;
      }
      
      // Ensure video is playing
      if (video.paused) {
        await video.play();
        console.log('✅ Video playback resumed');
      }
      
      // Reapply styling to ensure consistency
      const facingMode = currentFacingModeRef.current;
      video.style.transform = facingMode === 'user' ? 'scaleX(-1)' : 'none';
      video.style.objectFit = 'cover';
      
      return true;
    } catch (error) {
      console.error('❌ Failed to ensure video connection:', error);
      return false;
    }
  }, [checkStreamHealth]);

  // Scan protection - prevents cleanup during scanning
  const enableScanProtection = useCallback(() => {
    console.log('🛡️ Enabling scan protection for camera stream');
    scanProtectionRef.current = true;
  }, []);

  const disableScanProtection = useCallback(() => {
    console.log('🛡️ Disabling scan protection for camera stream');
    scanProtectionRef.current = false;
  }, []);

  const captureFrame = useCallback(() => {
    if (!videoRef.current || !canvasRef.current || !isActiveRef.current) {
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
  }, []);

  // Protected cleanup that respects scan protection
  const cleanup = useCallback(() => {
    if (scanProtectionRef.current) {
      console.log('🛡️ Cleanup blocked by scan protection');
      return;
    }
    
    console.log('🧹 Cleaning up stable camera...');
    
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
    initializationRef.current = false;
    isActiveRef.current = false;
  }, []);

  // Stream health monitoring interval
  useEffect(() => {
    if (!isActiveRef.current) return;
    
    const healthCheckInterval = setInterval(() => {
      if (isActiveRef.current && !checkStreamHealth()) {
        console.log('⚠️ Stream health check failed, attempting recovery...');
        ensureVideoConnection();
      }
    }, 5000); // Check every 5 seconds
    
    return () => clearInterval(healthCheckInterval);
  }, [checkStreamHealth, ensureVideoConnection]);

  // Auto-initialization on mount
  useEffect(() => {
    console.log('🚀 Starting camera initialization...');
    const initialFacingMode: CameraFacingMode = initialScanMode === 'finger' ? 'environment' : 'user';
    initializeCamera(initialFacingMode).catch(console.error);
    
    // Only cleanup on unmount, not on re-renders
    return () => {
      console.log('🔚 Component unmounting, cleaning up camera...');
      // Force cleanup on unmount regardless of protection
      scanProtectionRef.current = false;
      cleanup();
    };
  }, []); // Empty dependency array for one-time effect

  return {
    videoRef,
    canvasRef,
    isActive,
    hasPermission,
    error,
    captureFrame,
    cleanup,
    ensureVideoConnection,
    enableScanProtection,
    disableScanProtection,
    streamRef: streamRef.current,
    // New exports for camera switching
    currentScanMode,
    switchToScanMode,
    isSwitchingCamera,
    currentFacingMode: currentFacingModeRef.current
  };
};
