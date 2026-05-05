import React from 'react';
import { useBackgroundSegmentation } from '@/hooks/useBackgroundSegmentation';
import { useMobileDetection } from '@/hooks/useMobileDetection';

interface SegmentedVideoDisplayProps {
  videoRef: React.RefObject<HTMLVideoElement>;
  enabled: boolean;
  shouldMirror: boolean;
  onSegmentationStateChange?: (ready: boolean) => void;
}

export const SegmentedVideoDisplay: React.FC<SegmentedVideoDisplayProps> = ({
  videoRef,
  enabled,
  shouldMirror,
  onSegmentationStateChange
}) => {
  const { isIOS, isIPad, isMacSafari } = useMobileDetection();
  const { displayCanvasRef, isSegmentationReady, isSupported, isEnabled, isLoading } = useBackgroundSegmentation({
    enabled,
    videoRef
  });

  // Signal parent about segmentation state
  React.useEffect(() => {
    if (!isEnabled || !isSupported || isLoading || !isSegmentationReady) {
      onSegmentationStateChange?.(false);
    } else {
      onSegmentationStateChange?.(true);
    }
  }, [isEnabled, isSupported, isLoading, isSegmentationReady, onSegmentationStateChange]);

  // Not enabled or not supported — don't render (raw video shows through)
  if (!isEnabled || !isSupported) {
    return null;
  }

  // Loading state — show white overlay while model downloads
  if (isLoading || !isSegmentationReady) {
    return (
      <div
        className="absolute inset-0 bg-white flex items-center justify-center"
        style={{ zIndex: 1 }}
      >
        <div className="text-center">
          <div className="w-8 h-8 border-3 border-primary border-t-transparent rounded-full animate-spin mx-auto mb-2" />
          <p className="text-xs text-muted-foreground">Preparing background...</p>
        </div>
      </div>
    );
  }

  return (
    <canvas
      ref={displayCanvasRef}
      className="absolute inset-0 w-full h-full object-cover"
      style={{
        transform: shouldMirror ? 'scaleX(-1)' : 'none',
        objectFit: 'cover',
        objectPosition: 'center',
        zIndex: 1,
        ...((isIOS || isIPad || isMacSafari) && {
          WebkitTransform: shouldMirror ? 'scaleX(-1)' : 'none',
          WebkitBackfaceVisibility: 'hidden'
        })
      }}
    />
  );
};
