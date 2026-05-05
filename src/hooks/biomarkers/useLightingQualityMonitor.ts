/**
 * Hook for continuous lighting quality monitoring during scan
 */

import { useState, useCallback, useRef, useEffect } from 'react';
import {
  assessLightingQuality,
  estimateSNR,
  determineLightingQuality,
  AdaptiveScanController,
  type LightingQualityResult,
  type LightingMetrics,
  type AdaptiveScanConfig
} from '@/services/forecura/lightingQualityAssessment';

interface UseLightingQualityMonitorProps {
  videoElement: HTMLVideoElement | null;
  canvasElement: HTMLCanvasElement | null;
  isScanning: boolean;
  biomarkerMode?: boolean;
  onDurationChange?: (newDuration: number) => void;
  onQualityChange?: (quality: LightingQualityResult) => void;
  onRestartRequired?: (reason: string) => void;
}

export const useLightingQualityMonitor = ({
  videoElement,
  canvasElement,
  isScanning,
  biomarkerMode = true,
  onDurationChange,
  onQualityChange,
  onRestartRequired
}: UseLightingQualityMonitorProps) => {
  const [currentQuality, setCurrentQuality] = useState<LightingQualityResult | null>(null);
  const [currentMetrics, setCurrentMetrics] = useState<LightingMetrics | null>(null);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  
  const lumaHistory = useRef<number[]>([]);
  const scanController = useRef<AdaptiveScanController | null>(null);
  const monitorInterval = useRef<NodeJS.Timeout | null>(null);
  const startTimeRef = useRef<number>(0);
  
  // Initialize scan controller
  useEffect(() => {
    const config: AdaptiveScanConfig = {
      minDuration: biomarkerMode ? 45 : 30,
      maxDuration: 90,
      biomarkerMode,
      targetSNR: biomarkerMode ? 0.70 : 0.60
    };
    
    scanController.current = new AdaptiveScanController(config);
  }, [biomarkerMode]);
  
  // Monitor lighting quality
  const monitorLighting = useCallback(() => {
    if (!videoElement || !canvasElement || !scanController.current) return;
    
    try {
      // Assess current lighting
      const metrics = assessLightingQuality(
        videoElement,
        canvasElement,
        lumaHistory.current,
        undefined // TODO: Add face region detection
      );
      
      // Update luma history (keep last 60 frames)
      lumaHistory.current.push(metrics.luma);
      if (lumaHistory.current.length > 60) {
        lumaHistory.current.shift();
      }
      
      // Estimate SNR
      const snr = estimateSNR(metrics, 0.75);
      
      // Determine quality class and recommended duration
      const config: AdaptiveScanConfig = {
        minDuration: biomarkerMode ? 45 : 30,
        maxDuration: 90,
        biomarkerMode,
        targetSNR: biomarkerMode ? 0.70 : 0.60
      };
      
      const quality = determineLightingQuality(metrics, snr, config);
      
      setCurrentMetrics(metrics);
      setCurrentQuality(quality);
      
      if (onQualityChange) {
        onQualityChange(quality);
      }
      
      // Update scan controller during scan
      if (isScanning && scanController.current) {
        const elapsed = (Date.now() - startTimeRef.current) / 1000;
        setElapsedSeconds(elapsed);
        
        const result = scanController.current.updateSNR(snr, elapsed);
        
        if (result.shouldRestart && onRestartRequired) {
          onRestartRequired(result.reason || "Signal quality issue");
        }
        
        if (result.currentDuration && onDurationChange) {
          onDurationChange(result.currentDuration);
        }
      }
    } catch (error) {
      console.error('Error monitoring lighting quality:', error);
    }
  }, [videoElement, canvasElement, isScanning, biomarkerMode, onDurationChange, onQualityChange, onRestartRequired]);
  
  // Start/stop monitoring
  useEffect(() => {
    if (isScanning && videoElement && canvasElement) {
      startTimeRef.current = Date.now();
      if (scanController.current) {
        scanController.current.start();
      }
      
      // Monitor every 500ms
      monitorInterval.current = setInterval(monitorLighting, 500);
    } else {
      if (monitorInterval.current) {
        clearInterval(monitorInterval.current);
        monitorInterval.current = null;
      }
      lumaHistory.current = [];
      setElapsedSeconds(0);
    }
    
    return () => {
      if (monitorInterval.current) {
        clearInterval(monitorInterval.current);
      }
    };
  }, [isScanning, videoElement, canvasElement, monitorLighting]);
  
  // Pre-scan lighting check
  const checkLightingBeforeScan = useCallback((): LightingQualityResult | null => {
    if (!videoElement || !canvasElement) return null;
    
    try {
      const metrics = assessLightingQuality(
        videoElement,
        canvasElement,
        [],
        undefined
      );
      
      const snr = estimateSNR(metrics, 0.75);
      
      const config: AdaptiveScanConfig = {
        minDuration: biomarkerMode ? 45 : 30,
        maxDuration: 90,
        biomarkerMode,
        targetSNR: biomarkerMode ? 0.70 : 0.60
      };
      
      return determineLightingQuality(metrics, snr, config);
    } catch (error) {
      console.error('Error checking lighting before scan:', error);
      return null;
    }
  }, [videoElement, canvasElement, biomarkerMode]);
  
  return {
    currentQuality,
    currentMetrics,
    elapsedSeconds,
    recommendedDuration: currentQuality?.recommendedDuration || (biomarkerMode ? 45 : 30),
    checkLightingBeforeScan,
    isLocked: scanController.current?.isLocked() || false
  };
};
