
import React from 'react';
import FaceOvalOverlay from '../FaceOvalOverlay';
import FaceAdjustmentHelper from '../FaceAdjustmentHelper';
import { LightingQualityIndicator } from './LightingQualityIndicator';
import { useLightingQualityMonitor } from '@/hooks/biomarkers/useLightingQualityMonitor';
import type { LightingQualityResult } from '@/services/forecura/lightingQualityAssessment';

interface ScanInterfaceProps {
  videoRef: React.RefObject<HTMLVideoElement>;
  canvasRef: React.RefObject<HTMLCanvasElement>;
  isCameraActive: boolean;
  isScanning: boolean;
  scanProgress: number;
  timeRemaining: number;
  cameraError: string | null;
  faceDetected?: boolean;
  liveOdValues?: {
    R: number[];
    G: number[];
    B: number[];
    Y: number[];
  } | null;
  biomarkerMode?: boolean;
  onDurationChange?: (newDuration: number) => void;
  onLightingQualityChange?: (quality: LightingQualityResult) => void;
}

export const ScanInterface: React.FC<ScanInterfaceProps> = ({
  videoRef,
  canvasRef,
  isCameraActive,
  isScanning,
  scanProgress,
  timeRemaining,
  cameraError,
  faceDetected = false,
  liveOdValues,
  biomarkerMode = true,
  onDurationChange,
  onLightingQualityChange
}) => {
  // Monitor lighting quality during scan
  const {
    currentQuality,
    elapsedSeconds,
    recommendedDuration
  } = useLightingQualityMonitor({
    videoElement: videoRef.current,
    canvasElement: canvasRef.current,
    isScanning,
    biomarkerMode,
    onDurationChange,
    onQualityChange: onLightingQualityChange
  });
  
  const getLatestOdValues = () => {
    if (!liveOdValues || liveOdValues.R.length === 0) return null;
    return {
      R: liveOdValues.R[liveOdValues.R.length - 1] || 0,
      G: liveOdValues.G[liveOdValues.G.length - 1] || 0,
      B: liveOdValues.B[liveOdValues.B.length - 1] || 0,
      Y: liveOdValues.Y[liveOdValues.Y.length - 1] || 0
    };
  };

  const latestOd = getLatestOdValues();

  return (
    <div className="relative w-full max-w-md mx-auto">
      <div 
        className="relative bg-black rounded-lg overflow-hidden border-4 border-blue-500"
        style={{ aspectRatio: "1/1", minHeight: "400px" }}
      >
        {/* Video element */}
        <video
          ref={videoRef}
          className="absolute inset-0 w-full h-full object-cover"
          muted
          playsInline
          autoPlay
          style={{ transform: 'scaleX(-1)' }}
          aria-label="Live camera feed for biomarker scanning"
        />
        
        {/* Hidden canvas for frame capture */}
        <canvas ref={canvasRef} className="hidden" />
        
        {/* Face oval overlay with dynamic colors based on face detection */}
        {isCameraActive && (
          <div className="absolute inset-0 w-full h-full pointer-events-none">
            <FaceOvalOverlay 
              width={400} 
              height={400}
              postureValid={faceDetected}
              distanceValid={faceDetected}
            />
          </div>
        )}
        
        {/* Status indicators */}
        {isCameraActive && !isScanning && (
          <div className="absolute top-4 right-4 bg-green-500/90 text-white px-3 py-1 rounded-full text-sm font-medium shadow-lg z-10">
            {faceDetected ? 'FACE OK' : 'NO FACE'}
          </div>
        )}
        
        {isScanning && (
          <div className="absolute top-4 right-4 bg-red-500/90 text-white px-3 py-1 rounded-full text-sm font-medium shadow-lg z-10">
            SCANNING
          </div>
        )}
        
        {/* Guidance text overlay */}
        {isCameraActive && !isScanning && (
          <div className="absolute top-4 left-4 right-4 z-10">
            <div className="bg-blue-600/90 text-white px-3 py-2 rounded-lg text-center text-sm font-medium shadow-lg">
              Position your face within the blue frame
            </div>
          </div>
        )}
        
        {/* Lighting Quality Indicator - positioned at bottom to not obscure face */}
        <LightingQualityIndicator
          quality={currentQuality}
          isScanning={isScanning}
          elapsedSeconds={elapsedSeconds}
          recommendedDuration={recommendedDuration}
        />
        
        {/* Live OD Values Display - positioned higher to avoid oval area */}
        {isScanning && latestOd && (
          <div className="absolute top-4 left-4 right-4 z-10">
            <div className="bg-black/80 text-white px-3 py-2 rounded-lg">
              <div className="text-xs font-medium text-center mb-1">Live OD Values</div>
              <div className="grid grid-cols-4 gap-2 text-xs">
                <div className="text-center">
                  <div className="text-red-400 font-bold">R</div>
                  <div>{latestOd.R.toFixed(3)}</div>
                </div>
                <div className="text-center">
                  <div className="text-green-400 font-bold">G</div>
                  <div>{latestOd.G.toFixed(3)}</div>
                </div>
                <div className="text-center">
                  <div className="text-blue-400 font-bold">B</div>
                  <div>{latestOd.B.toFixed(3)}</div>
                </div>
                <div className="text-center">
                  <div className="text-yellow-400 font-bold">Y</div>
                  <div>{latestOd.Y.toFixed(3)}</div>
                </div>
              </div>
            </div>
          </div>
        )}
        
        {/* Scanning progress - moved down to bottom */}
        {isScanning && (
          <div className="absolute bottom-4 left-4 right-4 z-10">
            <div className="bg-black/80 text-white px-3 py-2 rounded-lg">
              <div className="flex justify-between items-center mb-2">
                <span className="text-sm">Scanning...</span>
                <span className="text-sm">{timeRemaining}s remaining of 60s scan</span>
              </div>
              <div className="w-full bg-gray-700 rounded-full h-2">
                <div 
                  className="bg-blue-500 h-2 rounded-full transition-all duration-300"
                  style={{ width: `${scanProgress}%` }}
                />
              </div>
              {timeRemaining <= 10 && timeRemaining > 0 && (
                <div className="text-yellow-400 text-xs mt-1 text-center">
                  Finalizing scan...
                </div>
              )}
            </div>
          </div>
        )}
        
        {/* Camera error or no camera state */}
        {!isCameraActive && (
          <div className="absolute inset-0 flex items-center justify-center bg-gray-800">
            <div className="text-center text-white p-4">
              {cameraError ? (
                <div className="text-red-400">
                  <p className="font-medium">Camera Error</p>
                  <p className="text-sm mt-1">{cameraError}</p>
                </div>
              ) : (
                <div>
                  <p className="font-medium">Camera Not Active</p>
                  <p className="text-sm mt-1">Click "Start Scan" to begin</p>
                </div>
              )}
            </div>
          </div>
        )}
        
        <FaceAdjustmentHelper />
      </div>
    </div>
  );
};
