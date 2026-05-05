/**
 * Enhanced rPPG Processing Hook
 * Seamlessly integrates the enhanced rPPG pipeline with existing scan logic
 */

import { useState, useEffect, useCallback, useRef } from 'react';
import { RPPGIntegrationAdapter } from '@/components/biomarkers/rppg/integrationAdapter';
import { useAuth } from '@/contexts/AuthContext';
import type { EnhancedRPPGOutput } from '@/components/biomarkers/rppg/types';

interface UseEnhancedRPPGProcessingProps {
  enabled?: boolean;
  samplingFrequency?: number;
  processingInterval?: number;
}

interface ProcessingState {
  isProcessing: boolean;
  lastResults: EnhancedRPPGOutput | null;
  lastLegacyResults: any;
  processingCount: number;
  averageProcessingTime: number;
  signalQuality: 'good' | 'medium' | 'poor';
  biasCorrection: { applied: boolean; factors: any };
}

export const useEnhancedRPPGProcessing = ({
  enabled = true,
  samplingFrequency = 30,
  processingInterval = 1000
}: UseEnhancedRPPGProcessingProps = {}) => {
  const { user } = useAuth();
  const [processingState, setProcessingState] = useState<ProcessingState>({
    isProcessing: false,
    lastResults: null,
    lastLegacyResults: null,
    processingCount: 0,
    averageProcessingTime: 0,
    signalQuality: 'poor',
    biasCorrection: { applied: false, factors: {} }
  });

  const adapterRef = useRef<RPPGIntegrationAdapter | null>(null);
  const processingIntervalRef = useRef<NodeJS.Timeout | null>(null);
  const processingTimesRef = useRef<number[]>([]);

  // Initialize adapter with user email for proprietary access
  useEffect(() => {
    adapterRef.current = new RPPGIntegrationAdapter(user?.email);
  }, [user?.email]);

  /**
   * Process OD signals through enhanced rPPG pipeline
   */
  const processODSignals = useCallback(async (
    odSignals: { R: number[]; G: number[]; B: number[]; Y: number[] },
    metadata?: any
  ) => {
    if (!enabled || !adapterRef.current || !odSignals.R.length) {
      return null;
    }

    const startTime = performance.now();
    setProcessingState(prev => ({ ...prev, isProcessing: true }));

    try {
      const result = await adapterRef.current.processWithBiasCorrection(
        odSignals,
        samplingFrequency,
        metadata
      );

      const processingTime = performance.now() - startTime;
      
      // Track processing times for performance monitoring
      processingTimesRef.current.push(processingTime);
      if (processingTimesRef.current.length > 10) {
        processingTimesRef.current.shift();
      }
      
      const averageTime = processingTimesRef.current.reduce((sum, time) => sum + time, 0) / processingTimesRef.current.length;

      if (result.enhanced) {
        setProcessingState(prev => ({
          ...prev,
          isProcessing: false,
          lastResults: result.enhanced,
          lastLegacyResults: result.legacy,
          processingCount: prev.processingCount + 1,
          averageProcessingTime: averageTime,
          signalQuality: result.enhanced?.SignalQuality || 'poor',
          biasCorrection: result.biasCorrection
        }));


        return result;
      }
    } catch (error) {
      console.error('❌ Enhanced rPPG Processing Error:', error);
    }

    setProcessingState(prev => ({ ...prev, isProcessing: false }));
    return null;
  }, [enabled, samplingFrequency]);

  /**
   * Process video frame through enhanced rPPG pipeline
   */
  const processVideoFrame = useCallback(async (
    videoElement: HTMLVideoElement,
    canvasElement: HTMLCanvasElement,
    metadata?: any
  ) => {
    if (!enabled || !adapterRef.current || !videoElement || !canvasElement) {
      return null;
    }

    const startTime = performance.now();
    setProcessingState(prev => ({ ...prev, isProcessing: true }));

    try {
      const results = await adapterRef.current.processVideoFrame(
        videoElement,
        canvasElement,
        samplingFrequency,
        metadata
      );

      const processingTime = performance.now() - startTime;

      if (results) {
        const legacyResults = adapterRef.current.convertToLegacyFormat(results);
        
        setProcessingState(prev => ({
          ...prev,
          isProcessing: false,
          lastResults: results,
          lastLegacyResults: legacyResults,
          processingCount: prev.processingCount + 1,
          averageProcessingTime: processingTime,
          signalQuality: results.SignalQuality || 'poor',
          biasCorrection: { applied: true, factors: { heartRate: 0.85, bloodPressure: { systolic: -3, diastolic: -2 } } }
        }));


        return { enhanced: results, legacy: legacyResults };
      }
    } catch (error) {
      console.error('❌ Video Frame Processing Error:', error);
    }

    setProcessingState(prev => ({ ...prev, isProcessing: false }));
    return null;
  }, [enabled, samplingFrequency]);

  /**
   * Start continuous processing of OD signals
   */
  const startContinuousProcessing = useCallback((
    odSignalsSource: () => { R: number[]; G: number[]; B: number[]; Y: number[] },
    metadata?: any
  ) => {
    if (!enabled || processingIntervalRef.current) {
      return;
    }

    

    processingIntervalRef.current = setInterval(async () => {
      const odSignals = odSignalsSource();
      if (odSignals.R.length > 30) { // Ensure sufficient data
        await processODSignals(odSignals, metadata);
      }
    }, processingInterval);
  }, [enabled, processingInterval, processODSignals]);

  /**
   * Stop continuous processing
   */
  const stopContinuousProcessing = useCallback(() => {
    if (processingIntervalRef.current) {
      clearInterval(processingIntervalRef.current);
      processingIntervalRef.current = null;
      
    }
  }, []);

  /**
   * Reset processing state
   */
  const resetProcessing = useCallback(() => {
    setProcessingState({
      isProcessing: false,
      lastResults: null,
      lastLegacyResults: null,
      processingCount: 0,
      averageProcessingTime: 0,
      signalQuality: 'poor',
      biasCorrection: { applied: false, factors: {} }
    });
    processingTimesRef.current = [];
    
  }, []);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      stopContinuousProcessing();
    };
  }, [stopContinuousProcessing]);

  return {
    // Processing functions
    processODSignals,
    processVideoFrame,
    startContinuousProcessing,
    stopContinuousProcessing,
    resetProcessing,
    
    // State
    ...processingState,
    
    // Status indicators
    hasProprietaryAccess: adapterRef.current !== null,
    isEnabled: enabled,
    
    // Performance metrics
    processingStats: {
      totalProcessed: processingState.processingCount,
      averageTime: processingState.averageProcessingTime,
      signalQuality: processingState.signalQuality
    }
  };
};