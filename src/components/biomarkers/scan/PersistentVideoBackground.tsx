import React, { useEffect, useState, useCallback } from 'react';
import { useMobileDetection } from '@/hooks/useMobileDetection';
import { Fingerprint } from 'lucide-react';
import { SegmentedVideoDisplay } from './SegmentedVideoDisplay';

interface PersistentVideoBackgroundProps {
  videoRef: React.RefObject<HTMLVideoElement>;
  canvasRef: React.RefObject<HTMLCanvasElement>;
  hasPermission: boolean | null;
  isScanning: boolean;
  scanMode?: 'face' | 'finger';
  enableBackgroundSegmentation?: boolean;
}

export const PersistentVideoBackground: React.FC<PersistentVideoBackgroundProps> = ({
  videoRef,
  canvasRef,
  hasPermission,
  isScanning,
  scanMode = 'face',
  enableBackgroundSegmentation = false
}) => {
  const [isSegmentationActive, setIsSegmentationActive] = useState(false);

  const handleSegmentationStateChange = useCallback((ready: boolean) => {
    setIsSegmentationActive(ready);
  }, []);
  const { isIOS, isIPhone12Plus, iphoneModel, isIPad, isMacSafari, isMobile, isTablet } = useMobileDetection();

  // Determine if we should mirror the video (only for front camera / face mode)
  const shouldMirror = scanMode === 'face';

  useEffect(() => {
    if (!videoRef.current) return;

    const video = videoRef.current;
    
    if (isIOS || isIPad || isMacSafari) {
      video.setAttribute('webkit-playsinline', 'true');
      video.setAttribute('playsinline', 'true');
      video.muted = true;
      video.autoplay = true;
      
      if (isIPad || isMacSafari) {
        video.style.objectFit = 'cover';
        video.style.objectPosition = 'center';
      }
      
      if (isIPhone12Plus) {
        video.style.webkitBackfaceVisibility = 'hidden';
        video.style.webkitPerspective = '1000px';
        // Only apply mirror transform for face mode
        if (shouldMirror) {
          video.style.webkitTransform = 'scaleX(-1)';
        } else {
          video.style.webkitTransform = 'none';
        }
      }
    }
  }, [isIOS, isIPhone12Plus, isIPad, isMacSafari, videoRef, shouldMirror]);

  return (
    <div className="absolute inset-0 w-full h-full bg-muted-foreground/90">
      {/* Camera permission pending placeholder */}
      {hasPermission === null && (
        <div className="absolute inset-0 flex items-center justify-center bg-gray-800">
          <div className="text-center text-white">
            <div className="w-12 h-12 border-4 border-blue-500 border-t-transparent rounded-full animate-spin mx-auto mb-3"></div>
            <p className="text-sm">Initializing Camera...</p>
          </div>
        </div>
      )}
      
      {/* Camera permission denied placeholder */}
      {hasPermission === false && (
        <div className="absolute inset-0 flex items-center justify-center bg-gray-800">
          <div className="text-center text-white p-4">
            <p className="text-sm text-red-400 mb-2">Camera Access Required</p>
            <p className="text-xs text-gray-400">Please allow camera access to use this feature</p>
          </div>
        </div>
      )}
      
      {/* Single persistent video element optimized for iOS */}
      <video
        ref={videoRef}
        className={`absolute inset-0 w-full h-full object-cover ${
          hasPermission !== true ? 'opacity-0' : (isSegmentationActive ? 'opacity-0' : 'opacity-100')
        } ${isIOS || isIPad || isMacSafari ? 'ios-video' : ''}`}
        style={{ 
          transform: shouldMirror ? 'scaleX(-1)' : 'none',
          objectFit: 'cover',
          objectPosition: 'center',
          ...((isIOS || isIPad || isMacSafari) && {
            WebkitTransform: shouldMirror ? 'scaleX(-1)' : 'none',
            WebkitBackfaceVisibility: 'hidden',
            WebkitPerspective: '1000px'
          })
        }}
        muted
        playsInline
        autoPlay
        webkit-playsinline="true"
        onLoadedMetadata={() => {
          if (videoRef.current) {
            videoRef.current.play().catch(console.error);
          }
        }}
        onError={(e) => {
          console.error('Persistent video error:', e);
        }}
      />
      
      {/* Segmented display canvas — renders subject on white background */}
      {hasPermission === true && scanMode === 'face' && enableBackgroundSegmentation && (
        <SegmentedVideoDisplay
          videoRef={videoRef}
          enabled={enableBackgroundSegmentation}
          shouldMirror={shouldMirror}
          onSegmentationStateChange={handleSegmentationStateChange}
        />
      )}
      
      {/* Hidden canvas for frame capture */}
      <canvas ref={canvasRef} className="hidden" />
      
      {/* Face mode: Animated dotted circle face guide */}
      {hasPermission === true && scanMode === 'face' && (
        <div className="absolute inset-0 pointer-events-none flex items-center justify-center">
          <div 
            className={`rounded-full face-circle-guide face-circle-animated ${
              isScanning 
                ? 'border-4 border-dashed border-red-500' 
                : 'border-4 border-dashed border-blue-500'
            } w-48 h-48 sm:w-56 sm:h-56 md:w-64 md:h-64 lg:w-72 lg:h-72`}
            style={{
              animation: isScanning 
                ? 'face-circle-breathing 2s ease-in-out infinite, face-circle-rotate 8s linear infinite'
                : 'face-circle-breathing 3s ease-in-out infinite',
              boxShadow: isScanning 
                ? '0 0 20px rgba(239, 68, 68, 0.4), inset 0 0 20px rgba(239, 68, 68, 0.1)'
                : '0 0 15px rgba(59, 130, 246, 0.3), inset 0 0 15px rgba(59, 130, 246, 0.1)'
            }}
          />
        </div>
      )}
      
      {/* Finger mode: Fingertip placement guide - Only on mobile/tablet */}
      {hasPermission === true && scanMode === 'finger' && (isMobile || isTablet) && (
        <div className="absolute inset-0 pointer-events-none flex items-center justify-center">
          <div className="flex flex-col items-center gap-4">
            <div 
              className={`w-32 h-32 sm:w-40 sm:h-40 rounded-full border-4 border-dashed flex items-center justify-center ${
                isScanning ? 'border-red-500 bg-red-500/10' : 'border-amber-500 bg-amber-500/10'
              }`}
              style={{
                animation: 'face-circle-breathing 2s ease-in-out infinite'
              }}
            >
              <Fingerprint className={`w-16 h-16 sm:w-20 sm:h-20 ${
                isScanning ? 'text-red-400' : 'text-amber-400'
              }`} />
            </div>
            <p className={`text-sm font-medium px-4 py-2 rounded-full ${
              isScanning 
                ? 'bg-red-500/20 text-red-400' 
                : 'bg-amber-500/20 text-amber-400'
            }`}>
              {isScanning ? 'Hold steady...' : 'Place finger over camera'}
            </p>
          </div>
        </div>
      )}
      
      {/* Platform-specific user interaction prompt */}
      {(isIOS || isIPad || isMacSafari) && hasPermission === null && (
        <div className="absolute inset-0 flex items-center justify-center bg-black/50 text-white p-4">
          <div className="text-center">
            <p className="text-lg mb-2">Camera Initializing...</p>
            {isIPhone12Plus && iphoneModel && (
              <p className="text-sm opacity-75">Optimized for {iphoneModel}</p>
            )}
            {(isIPad || isMacSafari) && (
              <p className="text-sm opacity-75">Optimized for {isIPad ? 'iPad' : 'Mac Safari'}</p>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
