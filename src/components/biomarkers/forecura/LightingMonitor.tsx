
import React, { useState, useEffect, useRef } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Sun, AlertTriangle, CheckCircle, XCircle } from 'lucide-react';

interface LightingMonitorProps {
  videoRef?: React.RefObject<HTMLVideoElement>;
  onLightingChange?: (lux: number, quality: number) => void;
  showAdvancedMetrics?: boolean;
}

export const LightingMonitor: React.FC<LightingMonitorProps> = ({
  videoRef,
  onLightingChange,
  showAdvancedMetrics = false
}) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [currentLux, setCurrentLux] = useState<number>(300);
  const [lightingQuality, setLightingQuality] = useState<number>(70);
  const [isMonitoring, setIsMonitoring] = useState(false);
  const [lightingHistory, setLightingHistory] = useState<number[]>([]);
  const [calibrationFactor, setCalibrationFactor] = useState<number>(2.5); // Default K value
  const [frameBuffer, setFrameBuffer] = useState<number[]>([]);

  useEffect(() => {
    let interval: NodeJS.Timeout;
    
    if (isMonitoring) {
      interval = setInterval(() => {
        const estimatedLux = estimateLightingFromCamera();
        const quality = calculateLightingQuality(estimatedLux);
        
        setCurrentLux(estimatedLux);
        setLightingQuality(quality);
        setLightingHistory(prev => [...prev.slice(-19), estimatedLux]);
        
        if (onLightingChange) {
          onLightingChange(estimatedLux, quality);
        }
      }, 1000);
    }

    return () => {
      if (interval) clearInterval(interval);
    };
  }, [isMonitoring, onLightingChange, videoRef]);

  const captureFrameFromVideo = (): ImageData | null => {
    if (!videoRef?.current || !canvasRef.current) return null;
    
    const video = videoRef.current;
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    
    if (!ctx || video.videoWidth === 0 || video.videoHeight === 0) return null;
    
    // Set canvas size to match video
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    
    // Draw current video frame to canvas
    ctx.drawImage(video, 0, 0);
    
    // Get image data
    return ctx.getImageData(0, 0, canvas.width, canvas.height);
  };

  const convertToGrayscale = (imageData: ImageData): number => {
    const { data, width, height } = imageData;
    let totalBrightness = 0;
    const totalPixels = width * height;
    
    // Apply Forecura's grayscale formula: Gray = 0.299*R + 0.587*G + 0.114*B
    for (let i = 0; i < data.length; i += 4) {
      const r = data[i];
      const g = data[i + 1];
      const b = data[i + 2];
      const gray = 0.299 * r + 0.587 * g + 0.114 * b;
      totalBrightness += gray;
    }
    
    return totalBrightness / totalPixels;
  };

  const smoothFrameBuffer = (newBrightness: number): number => {
    // Add new frame to buffer (keep last 5-10 frames for smoothing)
    const updatedBuffer = [...frameBuffer, newBrightness].slice(-8);
    setFrameBuffer(updatedBuffer);
    
    // Filter out extreme spikes (beyond 2 standard deviations)
    if (updatedBuffer.length > 3) {
      const mean = updatedBuffer.reduce((a, b) => a + b, 0) / updatedBuffer.length;
      const variance = updatedBuffer.reduce((a, b) => a + Math.pow(b - mean, 2), 0) / updatedBuffer.length;
      const stdDev = Math.sqrt(variance);
      
      const filtered = updatedBuffer.filter(val => Math.abs(val - mean) <= 2 * stdDev);
      return filtered.length > 0 ? filtered.reduce((a, b) => a + b, 0) / filtered.length : mean;
    }
    
    return updatedBuffer.reduce((a, b) => a + b, 0) / updatedBuffer.length;
  };

  const estimateLightingFromCamera = (): number => {
    // Try to get real camera data first
    if (videoRef?.current && videoRef.current.readyState >= 2) {
      const frameData = captureFrameFromVideo();
      if (frameData) {
        const avgBrightness = convertToGrayscale(frameData);
        const smoothedBrightness = smoothFrameBuffer(avgBrightness);
        
        // Apply calibration factor: Estimated Lux = AvgBrightness × K
        const estimatedLux = Math.round(smoothedBrightness * calibrationFactor);
        
        // Clamp to reasonable range
        return Math.max(10, Math.min(2000, estimatedLux));
      }
    }
    
    // Fallback to time-based simulation if camera not available
    const baseLight = 200 + Math.random() * 600;
    const timeOfDay = new Date().getHours();
    
    let timeAdjustment = 1.0;
    if (timeOfDay >= 6 && timeOfDay <= 10) timeAdjustment = 0.8; // Morning
    else if (timeOfDay >= 11 && timeOfDay <= 15) timeAdjustment = 1.2; // Midday
    else if (timeOfDay >= 16 && timeOfDay <= 19) timeAdjustment = 0.9; // Afternoon
    else timeAdjustment = 0.4; // Evening/Night
    
    return Math.round(baseLight * timeAdjustment);
  };

  const calculateLightingQuality = (lux: number): number => {
    // Updated based on Forecura's rPPG signal quality ranges
    if (lux >= 500 && lux <= 800) return 100; // Very Good
    else if (lux >= 800 && lux <= 1000) return 95; // Excellent
    else if (lux >= 300 && lux < 500) return 85; // Good
    else if (lux >= 200 && lux < 300) return 60; // Moderate
    else if (lux >= 100 && lux < 200) return 40; // Low
    else if (lux < 100) return 20; // Poor
    else return Math.max(30, 100 - (lux - 1000) * 0.1); // > 1000 (artifacts risk)
  };

  const getLightingStatus = () => {
    if (lightingQuality >= 90) return { status: 'excellent', icon: CheckCircle, color: 'text-green-600' };
    else if (lightingQuality >= 70) return { status: 'good', icon: CheckCircle, color: 'text-blue-600' };
    else if (lightingQuality >= 50) return { status: 'fair', icon: AlertTriangle, color: 'text-yellow-600' };
    else return { status: 'poor', icon: XCircle, color: 'text-red-600' };
  };

  const getRecommendation = () => {
    if (currentLux < 100) return "Signal too weak - add more lighting immediately";
    else if (currentLux < 200) return "Low quality - increase lighting for better SpectraSense accuracy";
    else if (currentLux < 300) return "Moderate - minimum acceptable, may affect Hb/HbA1c accuracy";
    else if (currentLux < 500) return "Good - standard indoor lighting, suitable for most scans";
    else if (currentLux <= 800) return "Very good - optimal for high SNR and darker skin tones";
    else if (currentLux <= 1000) return "Excellent - ideal for high-accuracy measurements";
    else return "Too bright - risk of reflections and signal distortion";
  };

  const { status, icon: StatusIcon, color } = getLightingStatus();

  return (
    <Card className="w-full">
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center gap-2 text-sm">
          <Sun className="w-4 h-4" />
          Lighting Monitor
          <Badge variant={isMonitoring ? "default" : "secondary"}>
            {isMonitoring ? "Active" : "Inactive"}
          </Badge>
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <StatusIcon className={`w-4 h-4 ${color}`} />
            <span className="text-sm font-medium capitalize">{status}</span>
          </div>
          <button
            onClick={() => setIsMonitoring(!isMonitoring)}
            className="px-3 py-1 text-xs bg-blue-100 text-blue-700 rounded-md hover:bg-blue-200"
          >
            {isMonitoring ? "Stop" : "Start"} Monitoring
          </button>
        </div>

        <div className="space-y-2">
          <div className="flex justify-between text-sm">
            <span>Current: {currentLux} lux</span>
            <span>Quality: {Math.round(lightingQuality)}%</span>
          </div>
          <Progress value={lightingQuality} className="h-2" />
        </div>

        <div className="text-xs text-gray-600 bg-gray-50 p-2 rounded">
          {getRecommendation()}
        </div>

        {showAdvancedMetrics && lightingHistory.length > 0 && (
          <div className="border-t pt-3 space-y-2">
            <div className="text-xs font-medium">Lighting Stability</div>
            <div className="grid grid-cols-2 gap-4 text-xs">
              <div>
                <span className="text-gray-500">Avg: </span>
                {Math.round(lightingHistory.reduce((a, b) => a + b, 0) / lightingHistory.length)} lux
              </div>
              <div>
                <span className="text-gray-500">Range: </span>
                {Math.min(...lightingHistory)}-{Math.max(...lightingHistory)} lux
              </div>
            </div>
          </div>
        )}

        <div className="text-xs text-gray-500">
          Optimal range: 500-800 lux for accurate SpectraSense biomarker detection
        </div>
        
        {/* Hidden canvas for camera frame processing */}
        <canvas ref={canvasRef} style={{ display: 'none' }} />
      </CardContent>
    </Card>
  );
};

export default LightingMonitor;
