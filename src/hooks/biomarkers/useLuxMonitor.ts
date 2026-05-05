import { useState, useEffect, useCallback, useRef } from 'react';
import { measureLux, evaluateLuxQuality, LuxQuality } from '@/utils/luxEstimation';

interface UseLuxMonitorProps {
  videoRef: React.RefObject<HTMLVideoElement>;
  canvasRef: React.RefObject<HTMLCanvasElement>;
  isActive: boolean;
  updateInterval?: number; // ms between lux measurements
}

export const useLuxMonitor = ({
  videoRef,
  canvasRef,
  isActive,
  updateInterval = 2000 // Default: measure every 2 seconds
}: UseLuxMonitorProps) => {
  const [luxQuality, setLuxQuality] = useState<LuxQuality | null>(null);
  const [isMonitoring, setIsMonitoring] = useState(false);
  const intervalRef = useRef<NodeJS.Timeout | null>(null);

  const measureCurrentLux = useCallback(async () => {
    if (!videoRef.current || !canvasRef.current) return null;
    
    // Check if video is ready
    if (videoRef.current.readyState < 2) return null;

    try {
      const quality = await measureLux(videoRef.current, canvasRef.current, 5);
      setLuxQuality(quality);
      return quality;
    } catch (error) {
      console.error('Error measuring lux:', error);
      return null;
    }
  }, [videoRef, canvasRef]);

  useEffect(() => {
    if (isActive && videoRef.current && canvasRef.current) {
      setIsMonitoring(true);
      
      // Initial measurement
      measureCurrentLux();
      
      // Set up interval for continuous monitoring
      intervalRef.current = setInterval(measureCurrentLux, updateInterval);
    } else {
      setIsMonitoring(false);
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
        intervalRef.current = null;
      }
    }

    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
        intervalRef.current = null;
      }
    };
  }, [isActive, videoRef, canvasRef, measureCurrentLux, updateInterval]);

  return {
    luxQuality,
    isMonitoring,
    measureCurrentLux
  };
};
