import React from 'react';
import { Button } from '@/components/ui/button';
import { Camera, RotateCcw, Loader2 } from 'lucide-react';
import { ScanModeSelector, type ScanMethodMode } from './ScanModeSelector';
import { PreScanReadinessChecker } from './PreScanReadinessChecker';
import { usePreScanReadiness } from '@/hooks/usePreScanReadiness';
import { useMobileDetection } from '@/hooks/useMobileDetection';

interface ScanIdleProps {
  startScan: () => void;
  hasPermission?: boolean | null;
  faceDetectionError?: string | null;
  onClearError?: () => void;
  // New props for AI readiness and scan mode
  videoRef?: React.RefObject<HTMLVideoElement>;
  canvasRef?: React.RefObject<HTMLCanvasElement>;
  scanMode?: ScanMethodMode;
  onScanModeChange?: (mode: ScanMethodMode) => void;
  // Overlay mode for mobile (renders compact version)
  isOverlay?: boolean;
  // Camera switching state
  isSwitchingCamera?: boolean;
}

export const ScanIdle: React.FC<ScanIdleProps> = ({ 
  startScan, 
  hasPermission = null,
  faceDetectionError = null,
  onClearError,
  videoRef,
  canvasRef,
  scanMode = 'face',
  onScanModeChange,
  isOverlay = false,
  isSwitchingCamera = false
}) => {
  const handleRestartScan = () => {
    if (onClearError) {
      onClearError();
    }
  };

  // Detect device type for finger scan mode visibility
  const { isMobile, isTablet } = useMobileDetection();
  const isMobileOrTablet = isMobile || isTablet;

  // Use pre-scan readiness hook when refs are available
  const readiness = usePreScanReadiness({
    videoRef: videoRef || { current: null },
    canvasRef: canvasRef || { current: null },
    isActive: hasPermission === true && !faceDetectionError && !isSwitchingCamera,
    scanMode
  });

  // Ensure video is playing when component is active (fixes Samsung autoplay issue)
  React.useEffect(() => {
    if (videoRef?.current && hasPermission === true && !isSwitchingCamera) {
      const video = videoRef.current;
      if (video.paused && video.srcObject) {
        video.play().catch(err => {
          console.warn('⚠️ Auto-play blocked, will play on user interaction:', err.name);
        });
      }
    }
  }, [videoRef, hasPermission, isSwitchingCamera]);

  // Determine if we can show the AI readiness checker
  const showReadinessChecker = videoRef && canvasRef && hasPermission === true && !faceDetectionError && !isSwitchingCamera;
  
  // Button is enabled only when readiness check passes (or fallback to legacy behavior)
  const canStartScan = showReadinessChecker ? readiness.isReady : hasPermission === true;
  
  // Handle start scan with video play (ensures video is playing on user gesture)
  const handleStartScan = React.useCallback(() => {
    if (videoRef?.current && videoRef.current.paused) {
      videoRef.current.play().catch(() => {});
    }
    startScan();
  }, [startScan, videoRef]);

  // Overlay mode - compact layout for mobile (renders inside camera frame)
  if (isOverlay) {
    const isReady = readiness.isReady;
    
    return (
      <div className="bg-black/70 backdrop-blur-sm rounded-xl p-3 transition-all duration-300 space-y-2">
        {/* Scan Mode Selector - Only show when NOT ready */}
        {onScanModeChange && isMobileOrTablet && !isReady && !isSwitchingCamera && (
          <div className="bg-white/10 rounded-lg p-2">
            <ScanModeSelector
              mode={scanMode}
              onModeChange={onScanModeChange}
              disabled={hasPermission !== true || isSwitchingCamera}
            />
          </div>
        )}

        {/* Camera switching indicator */}
        {isSwitchingCamera && (
          <div className="flex items-center justify-center gap-2 py-2 px-3 bg-[hsl(var(--united-gold))]/30 text-white rounded-lg">
            <Loader2 className="w-4 h-4 animate-spin" />
            <span className="text-sm font-medium">Switching camera...</span>
          </div>
        )}
        
        {/* AI Pre-Scan Readiness Checker (compact) - Hide when ready */}
        {showReadinessChecker && !isSwitchingCamera && !isReady && (
          <PreScanReadinessChecker
            scanMode={scanMode}
            distanceStatus={readiness.distanceStatus}
            distanceMessage={readiness.distanceMessage}
            faceCoveragePercent={readiness.faceCoveragePercent}
            lightingStatus={readiness.lightingStatus}
            lightingMessage={readiness.lightingMessage}
            luxValue={readiness.luxValue}
            stabilityStatus={readiness.stabilityStatus}
            stabilityMessage={readiness.stabilityMessage}
            fingerDetected={readiness.fingerDetected}
            fingerCoverage={readiness.fingerCoverage}
            flashRecommended={readiness.flashRecommended}
            isReady={readiness.isReady}
            compact={true}
          />
        )}

        {/* Ready state - prominent Start Scan button */}
        {isReady && !faceDetectionError && (
          <div className="text-center space-y-2">
            <div className="flex items-center justify-center gap-2 text-green-400 text-sm font-semibold">
              <span className="w-2 h-2 bg-green-400 rounded-full animate-pulse" />
              Ready to scan
            </div>
            <Button
              onClick={handleStartScan}
              size="lg"
              className="w-full bg-green-600 hover:bg-green-700 text-white font-bold shadow-lg animate-pulse"
            >
              <Camera className="mr-2 h-5 w-5" />
              Start Scan
            </Button>
          </div>
        )}

        {/* Not ready state - show checking message */}
        {!isReady && !faceDetectionError && !isSwitchingCamera && showReadinessChecker && (
          <div className="text-center text-white/80 text-sm py-1">
            Adjust position to continue
          </div>
        )}

        {/* Error state */}
        {faceDetectionError && (
          <Button
            onClick={handleRestartScan}
            size="sm"
            variant="outline"
            className="w-full border-red-500/50 text-red-400 hover:bg-red-500/20 font-semibold"
          >
            <RotateCcw className="mr-2 h-3 w-3" />
            Restart
          </Button>
        )}

        {/* Fallback button when no readiness checker */}
        {!showReadinessChecker && !faceDetectionError && !isSwitchingCamera && (
          <Button
            onClick={handleStartScan}
            disabled={!canStartScan}
            size="sm"
            className="w-full bg-[hsl(var(--united-navy))] hover:bg-[hsl(var(--united-navy-dark))] text-white font-semibold shadow-lg disabled:opacity-50"
          >
            <Camera className="mr-2 h-3 w-3" />
            {hasPermission === null ? 'Loading...' :
             hasPermission === false ? 'No Camera' :
             'Start Scan'}
          </Button>
        )}
      </div>
    );
  }

  // Return content for RIGHT SIDE of scan area (desktop/tablet side panel)
  return (
    <div className="flex flex-col items-start gap-3 w-full sm:w-auto sm:min-w-[220px] sm:max-w-[280px]">
      {/* Scan Mode Selector - Only show on mobile/tablet devices */}
      {onScanModeChange && isMobileOrTablet && (
        <ScanModeSelector
          mode={scanMode}
          onModeChange={onScanModeChange}
          disabled={hasPermission !== true || isSwitchingCamera}
        />
      )}

      {/* Camera switching indicator */}
      {isSwitchingCamera && (
        <div className="flex items-center gap-2 py-2.5 px-4 bg-[hsl(var(--united-gold))]/20 text-[hsl(var(--united-navy))] dark:text-[hsl(var(--united-gold))] rounded-lg border-2 border-[hsl(var(--united-gold))]/40">
          <Loader2 className="w-4 h-4 animate-spin" />
          <span className="text-sm font-semibold">Switching camera...</span>
        </div>
      )}
      
      {/* AI Pre-Scan Readiness Checker */}
      {showReadinessChecker && !isSwitchingCamera ? (
        <PreScanReadinessChecker
          scanMode={scanMode}
          distanceStatus={readiness.distanceStatus}
          distanceMessage={readiness.distanceMessage}
          faceCoveragePercent={readiness.faceCoveragePercent}
          lightingStatus={readiness.lightingStatus}
          lightingMessage={readiness.lightingMessage}
          luxValue={readiness.luxValue}
          stabilityStatus={readiness.stabilityStatus}
          stabilityMessage={readiness.stabilityMessage}
          fingerDetected={readiness.fingerDetected}
          fingerCoverage={readiness.fingerCoverage}
          flashRecommended={readiness.flashRecommended}
          isReady={readiness.isReady}
        />
      ) : !isSwitchingCamera ? (
        /* Legacy status indicators when refs not available */
        <div className="flex flex-wrap sm:flex-col items-start gap-2">
          {/* Error state - face detection failed */}
          {faceDetectionError && (
            <div className="inline-flex items-center bg-[hsl(0,84%,60%)]/15 text-[hsl(0,84%,45%)] dark:text-[hsl(0,84%,65%)] px-3 py-1.5 rounded-full text-xs font-semibold border border-[hsl(0,84%,60%)]/30">
              <span className="w-2 h-2 bg-[hsl(0,84%,60%)] rounded-full mr-2"></span>
              ERROR
            </div>
          )}
          
          {/* Camera permission states */}
          {!faceDetectionError && (
            hasPermission === true ? (
              <div className="inline-flex items-center bg-[hsl(142,76%,36%)]/15 text-[hsl(142,76%,25%)] dark:text-[hsl(142,76%,65%)] px-3 py-1.5 rounded-full text-xs font-semibold border border-[hsl(142,76%,36%)]/30">
                <span className="w-2 h-2 bg-[hsl(142,76%,36%)] rounded-full mr-2 animate-pulse"></span>
                READY
              </div>
            ) : hasPermission === false ? (
              <div className="inline-flex items-center bg-[hsl(0,84%,60%)]/15 text-[hsl(0,84%,45%)] dark:text-[hsl(0,84%,65%)] px-3 py-1.5 rounded-full text-xs font-semibold border border-[hsl(0,84%,60%)]/30">
                <span className="w-2 h-2 bg-[hsl(0,84%,60%)] rounded-full mr-2"></span>
                NO CAMERA
              </div>
            ) : (
              <div className="inline-flex items-center bg-[hsl(var(--united-navy))]/10 text-[hsl(var(--united-navy))] dark:text-[hsl(210,100%,75%)] px-3 py-1.5 rounded-full text-xs font-semibold border border-[hsl(var(--united-navy))]/20">
                <span className="w-2 h-2 bg-[hsl(var(--united-navy))] dark:bg-[hsl(210,100%,75%)] rounded-full mr-2 animate-pulse"></span>
                INIT...
              </div>
            )
          )}
        </div>
      ) : null}

      {/* Error message and instructions */}
      {faceDetectionError && (
        <div className="text-left space-y-1.5 p-3 rounded-lg bg-[hsl(0,84%,60%)]/10 border border-[hsl(0,84%,60%)]/20">
          <p className="text-[hsl(0,84%,45%)] dark:text-[hsl(0,84%,65%)] font-semibold text-xs">
            {faceDetectionError}
          </p>
          <p className="text-[hsl(var(--united-navy))]/70 dark:text-muted-foreground text-xs">
            Position face in frame, then tap Restart
          </p>
        </div>
      )}

      {/* Buttons */}
      {faceDetectionError ? (
        <Button
          onClick={handleRestartScan}
          size="sm"
          variant="outline"
          className="w-full mt-2 border-2 border-[hsl(0,84%,60%)]/50 text-[hsl(0,84%,45%)] dark:text-[hsl(0,84%,65%)] hover:bg-[hsl(0,84%,60%)]/10 font-semibold"
        >
          <RotateCcw className="mr-2 h-3 w-3" />
          Restart Scan
        </Button>
      ) : (
        <Button
          onClick={handleStartScan}
          disabled={!canStartScan || isSwitchingCamera}
          size="sm"
          className="w-full mt-2 bg-[hsl(var(--united-navy))] hover:bg-[hsl(var(--united-navy-dark))] text-white font-semibold shadow-lg disabled:opacity-50"
        >
          {isSwitchingCamera ? (
            <Loader2 className="mr-2 h-3 w-3 animate-spin" />
          ) : (
            <Camera className="mr-2 h-3 w-3" />
          )}
          {isSwitchingCamera ? 'Switching...' :
           hasPermission === null ? 'Loading...' :
           hasPermission === false ? 'No Camera' :
           !canStartScan ? 'Checking...' :
           'Start Scan'}
        </Button>
      )}
    </div>
  );
};
