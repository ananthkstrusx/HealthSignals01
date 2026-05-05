
import React from 'react';
import { Badge } from '@/components/ui/badge';
import { Camera, CheckCircle, AlertCircle } from 'lucide-react';
import { useResponsiveCameraLayout } from '@/hooks/useResponsiveCameraLayout';
import FaceOvalOverlay from '../../FaceOvalOverlay';
import FaceAdjustmentHelper from '../../FaceAdjustmentHelper';

interface OptimizedScannerCameraProps {
  videoRef: React.RefObject<HTMLVideoElement>;
  canvasRef: React.RefObject<HTMLCanvasElement>;
  streamActive: boolean;
  faceDetected: boolean;
  isLightingOptimal: boolean;
  isScanning: boolean;
  cameraCapabilities?: {
    frameRate: { min: number; max: number; ideal: number };
    resolution: { width: number; height: number };
    facingMode: string;
    browserOptimizations: any;
  } | null;
  performanceMetrics?: {
    frameCount: number;
    lastFrameTime: number;
    averageFrameRate: number;
    memoryUsage: number;
  };
}

export const OptimizedScannerCamera: React.FC<OptimizedScannerCameraProps> = ({
  videoRef,
  canvasRef,
  streamActive,
  faceDetected,
  isLightingOptimal,
  isScanning,
  cameraCapabilities,
  performanceMetrics
}) => {
  const {
    layout,
    deviceType,
    getCameraContainerStyles,
    getStatusIndicatorStyles,
    getFaceOvalStyles
  } = useResponsiveCameraLayout();

  return (
    <div style={getCameraContainerStyles()}>
      {/* Optimized Video Stream */}
      <video
        ref={videoRef}
        className="absolute inset-0 w-full h-full object-cover bg-gray-200"
        muted
        playsInline
        autoPlay
        style={{ 
          transform: cameraCapabilities?.browserOptimizations?.enableHardwareAcceleration 
            ? 'scaleX(-1) translateZ(0)' 
            : 'scaleX(-1)',
          filter: streamActive ? 'brightness(1.1) contrast(1.05)' : 'brightness(0.3)'
        }}
        aria-label="Live camera feed for biomarker scanning"
      />
      
      {/* Optimized Canvas for Processing */}
      <canvas
        ref={canvasRef}
        className="hidden"
        width={cameraCapabilities?.resolution.width || 640}
        height={cameraCapabilities?.resolution.height || 480}
      />

      {/* Responsive Face Oval Overlay */}
      <div style={getFaceOvalStyles()}>
        <FaceOvalOverlay 
          width={layout.faceOvalDimensions.width} 
          height={layout.faceOvalDimensions.height}
          postureValid={faceDetected}
          distanceValid={true}
        />
      </div>

      {/* Face Adjustment Helper */}
      <FaceAdjustmentHelper 
        postureValid={faceDetected}
        distanceValid={true}
        tiltDetected={false}
      />

      {/* Responsive Status Overlays */}
      <div style={getStatusIndicatorStyles('camera')}>
        <Badge variant={streamActive ? "default" : "secondary"} className="bg-green-600 text-xs px-2 py-0">
          <Camera className="w-2 h-2 mr-1" />
          {streamActive ? "LIVE" : "CONNECTING"}
        </Badge>
      </div>
      
      <div style={getStatusIndicatorStyles('face')}>
        <Badge variant={faceDetected ? "default" : "secondary"} className={`text-xs px-2 py-0 ${faceDetected ? "bg-blue-600" : "bg-gray-600"}`}>
          {faceDetected ? <CheckCircle className="w-2 h-2 mr-1" /> : <AlertCircle className="w-2 h-2 mr-1" />}
          {faceDetected ? "FACE OK" : "NO FACE"}
        </Badge>
      </div>
      
      {isLightingOptimal && (
        <div style={getStatusIndicatorStyles('lighting')}>
          <Badge variant="default" className="bg-yellow-600 text-xs px-2 py-0">
            <CheckCircle className="w-2 h-2 mr-1" />
            LIGHT OK
          </Badge>
        </div>
      )}

      {/* Performance Indicator (Development Only) */}
      {process.env.NODE_ENV === 'development' && performanceMetrics && streamActive && (
        <div className="absolute bottom-2 left-2 z-30 bg-black/80 text-white text-xs px-2 py-1 rounded">
          FPS: {performanceMetrics.averageFrameRate.toFixed(1)} | 
          Frames: {performanceMetrics.frameCount}
          {cameraCapabilities && (
            <div className="text-xs opacity-75">
              Target: {cameraCapabilities.frameRate.ideal}fps | 
              Device: {deviceType}
            </div>
          )}
        </div>
      )}

      {/* Ready Status - Centered and Responsive */}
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
            {cameraCapabilities && (
              <p className="text-xs mt-1 text-gray-400">
                Optimized for {cameraCapabilities.frameRate.ideal}fps
              </p>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
