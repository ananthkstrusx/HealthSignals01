
import React from 'react';
import { Badge } from '@/components/ui/badge';
import { Camera, CheckCircle, AlertCircle } from 'lucide-react';
import FaceOvalOverlay from '../../FaceOvalOverlay';
import FaceAdjustmentHelper from '../../FaceAdjustmentHelper';
import { LuxIndicator } from './LuxIndicator';
import { useLuxMonitor } from '@/hooks/biomarkers/useLuxMonitor';

interface ScannerCameraProps {
  videoRef: React.RefObject<HTMLVideoElement>;
  canvasRef: React.RefObject<HTMLCanvasElement>;
  streamActive: boolean;
  faceDetected: boolean;
  isLightingOptimal: boolean;
  isScanning: boolean;
  onLuxChange?: (luxQuality: any) => void;
}

export const ScannerCamera: React.FC<ScannerCameraProps> = ({
  videoRef,
  canvasRef,
  streamActive,
  faceDetected,
  isLightingOptimal,
  isScanning,
  onLuxChange
}) => {
  // Monitor lux levels during camera stream
  const { luxQuality, isMonitoring } = useLuxMonitor({
    videoRef,
    canvasRef,
    isActive: streamActive && !isScanning
  });

  // Notify parent of lux changes
  React.useEffect(() => {
    if (luxQuality && onLuxChange) {
      onLuxChange(luxQuality);
    }
  }, [luxQuality, onLuxChange]);
  return (
    <div className="relative bg-gray-100 rounded-lg overflow-hidden mx-auto w-full max-w-md" style={{ aspectRatio: "3/4" }}>
      {/* Video Stream with proper brightness */}
      <video
        ref={videoRef}
        className="absolute inset-0 w-full h-full object-cover bg-gray-200"
        muted
        playsInline
        autoPlay
        style={{ 
          transform: 'scaleX(-1)',
          filter: streamActive ? 'brightness(1.1) contrast(1.05)' : 'brightness(0.3)'
        }}
        aria-label="Live camera feed for biomarker scanning"
      />
      
      {/* Hidden canvas for processing */}
      <canvas
        ref={canvasRef}
        className="hidden"
        width={640}
        height={480}
      />

      {/* Face Oval Overlay - Responsive sizing */}
      <div className="absolute inset-0 w-full h-full pointer-events-none flex items-center justify-center">
        <FaceOvalOverlay width={280} height={380} />
      </div>

      {/* Face Adjustment Helper */}
      <FaceAdjustmentHelper 
        postureValid={faceDetected}
        distanceValid={true}
        tiltDetected={false}
      />

      {/* Compact Status Overlays */}
      <div className="absolute top-2 right-2 z-40 group">
        <div className="flex flex-col gap-1">
          <Badge variant={streamActive ? "default" : "secondary"} className="bg-green-600 text-xs px-2 py-0">
            <Camera className="w-2 h-2 mr-1" />
            {streamActive ? "LIVE" : "CONNECTING"}
          </Badge>
          
          <Badge variant={faceDetected ? "default" : "secondary"} className={`text-xs px-2 py-0 ${faceDetected ? "bg-blue-600" : "bg-gray-600"}`}>
            {faceDetected ? <CheckCircle className="w-2 h-2 mr-1" /> : <AlertCircle className="w-2 h-2 mr-1" />}
            {faceDetected ? "FACE OK" : "NO FACE"}
          </Badge>
          
          {/* Lux Indicator - Real-time lighting quality */}
          <LuxIndicator luxQuality={luxQuality} isMonitoring={isMonitoring} />
          
          {isLightingOptimal && (
            <Badge variant="default" className="bg-yellow-600 text-xs px-2 py-0">
              <CheckCircle className="w-2 h-2 mr-1" />
              LIGHT OK
            </Badge>
          )}
        </div>
      </div>

      {/* Ready Status */}
      {!isScanning && streamActive && faceDetected && isLightingOptimal && (
        <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 z-30 pointer-events-none">
          <div className="bg-green-600/90 text-white px-4 py-2 rounded-full shadow-lg backdrop-blur-sm">
            <div className="flex items-center gap-2">
              <CheckCircle className="w-4 h-4" />
              <span className="text-sm font-medium">Ready to Scan</span>
            </div>
          </div>
        </div>
      )}

      {/* Camera Not Active State */}
      {!streamActive && (
        <div className="absolute inset-0 flex items-center justify-center bg-gray-900/50">
          <div className="text-center text-white p-4">
            <Camera className="h-8 w-8 mx-auto mb-2 text-gray-300" />
            <p className="font-medium">Camera Ready</p>
            <p className="text-xs mt-1 text-gray-300">Click "Start Scan" to begin</p>
          </div>
        </div>
      )}
    </div>
  );
};
