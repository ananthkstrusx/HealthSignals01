/**
 * Enhanced Scan Interface Hook
 * Seamlessly integrates enhanced rPPG pipeline with existing scan interface
 */

import { useCallback, useEffect, useRef } from 'react';
import { useStreamPersistentScanLogic } from './useStreamPersistentScanLogic';
import { useEnhancedRPPGProcessing } from './useEnhancedRPPGProcessing';
import { useAuth } from '@/contexts/AuthContext';

interface UseEnhancedScanInterfaceProps {
  userId?: string;
  onScanComplete?: (results: any) => void;
  ensureVideoPlaying: () => Promise<boolean>;
  videoElement?: HTMLVideoElement;
  getVideoElement?: () => HTMLVideoElement | undefined;
  isAcuVitalOne?: boolean; // HOT FIX: Explicit flag to bypass legacy paths
  lightingConditions?: {
    lux: number;
    quality: string;
    signal_quality: string;
    recommendation: string;
  };
}

export const useEnhancedScanInterface = ({
  userId,
  onScanComplete,
  ensureVideoPlaying,
  videoElement,
  getVideoElement,
  isAcuVitalOne = false,
  lightingConditions
}: UseEnhancedScanInterfaceProps) => {
  const { user } = useAuth();
  
  // Initialize enhanced rPPG processing
  const rppgProcessing = useEnhancedRPPGProcessing({
    enabled: true,
    samplingFrequency: 30,
    processingInterval: 2000 // Process every 2 seconds during scan
  });

  // Enhanced scan completion handler
  const enhancedScanComplete = useCallback(async (results: any) => {
    
    // Get the accumulated OD values from the scan results
    if (results.odValues && rppgProcessing.processODSignals) {
      try {
        
        const enhancedResults = await rppgProcessing.processODSignals(
          results.odValues,
          {
            demographicMetadata: {
              age: 30, // Could come from user profile
              bmi: 23,
              sex: 'male' // Could come from user profile
            },
            calibrationValues: undefined // Could include reference values if available
          }
        );

        if (enhancedResults?.enhanced) {
          
          // Merge enhanced results with existing results
          // IMPORTANT: Preserve biomarkerReadingId from original results for multi-scan linking
          const finalResults = {
            ...results,
            biomarkerReadingId: results.biomarkerReadingId, // Explicitly preserve this critical field
            enhancedRPPG: {
              vitals: {
                heartRate: enhancedResults.enhanced.HeartRate_bpm,
                respirationRate: enhancedResults.enhanced.RespirationRate_bpm,
                hrv: enhancedResults.enhanced.HRV_ms,
                bloodPressure: enhancedResults.enhanced.BloodPressure_mmHg,
                spO2: enhancedResults.enhanced.SpO2_pct
              },
              biomarkers: {
                hemoglobin: enhancedResults.enhanced.Hemoglobin_gdl,
                hbA1c: enhancedResults.enhanced.HbA1c_pct,
                glucose: enhancedResults.enhanced.Glucose_mgdl,
                cholesterol: enhancedResults.enhanced.Cholesterol_mgdl,
                bilirubin: enhancedResults.enhanced.Bilirubin_mgdl
              },
              signalQuality: enhancedResults.enhanced.SignalQuality,
              processingMetadata: enhancedResults.enhanced.ProcessingMetadata,
              biasCorrection: enhancedResults.biasCorrection
            },
            // Update main vitals/biomarkers with enhanced results if confidence is high
            vitals: enhancedResults.enhanced.ProcessingMetadata?.calibrationStatus === 'proprietary' ? {
              ...results.vitals,
              heartRate: enhancedResults.enhanced.HeartRate_bpm.value,
              systolicBP: enhancedResults.enhanced.BloodPressure_mmHg.systolic,
              diastolicBP: enhancedResults.enhanced.BloodPressure_mmHg.diastolic,
              respirationRate: enhancedResults.enhanced.RespirationRate_bpm.value,
              oxygenSaturation: enhancedResults.enhanced.SpO2_pct.value,
              hrv: enhancedResults.enhanced.HRV_ms.RMSSD
            } : results.vitals,
            biomarkers: enhancedResults.enhanced.ProcessingMetadata?.calibrationStatus === 'proprietary' ? {
              ...results.biomarkers,
              hemoglobin: enhancedResults.enhanced.Hemoglobin_gdl.value,
              bloodGlucose: enhancedResults.enhanced.Glucose_mgdl.value,
              totalCholesterol: enhancedResults.enhanced.Cholesterol_mgdl.value,
              hbA1c: enhancedResults.enhanced.HbA1c_pct.value || 6.0, // anchor to ~6% if provided
              bilirubin: enhancedResults.enhanced.Bilirubin_mgdl.value
            } : results.biomarkers
          };

          
          
          if (onScanComplete) {
            onScanComplete(finalResults);
          }
          
          return;
        }
      } catch (error) {
        console.error('Enhanced rPPG processing failed:', error);
      }
    }
    if (onScanComplete) {
      onScanComplete(results);
    }
  }, [onScanComplete, rppgProcessing.processODSignals]);

  // Initialize the original scan logic with enhanced completion handler
  const scanLogic = useStreamPersistentScanLogic({
    userId,
    onComplete: enhancedScanComplete,
    ensureVideoPlaying,
    videoElement,
    getVideoElement,
    isAcuVitalOne,
    lightingConditions
  });

  // Monitor scan status and provide live enhanced processing during scan
  const odValuesRef = useRef<{ R: number[]; G: number[]; B: number[]; Y: number[] }>({ R: [], G: [], B: [], Y: [] });

  useEffect(() => {
    if (scanLogic.scanStatus === 'scanning' && scanLogic.liveOds) {
      // Update accumulated OD values
      odValuesRef.current = {
        R: [...(scanLogic.liveOds.R || [])],
        G: [...(scanLogic.liveOds.G || [])],
        B: [...(scanLogic.liveOds.B || [])],
        Y: [...(scanLogic.liveOds.Y || [])]
      };

      // Calculate and emit real-time signal quality metrics
      const calculateSignalQuality = () => {
        const rSignal = odValuesRef.current.R;
        if (rSignal.length < 30) return;

        // Calculate SNR (Signal-to-Noise Ratio)
        const mean = rSignal.reduce((a, b) => a + b, 0) / rSignal.length;
        const variance = rSignal.reduce((sum, val) => sum + Math.pow(val - mean, 2), 0) / rSignal.length;
        const std = Math.sqrt(variance);
        const peakToPeak = Math.max(...rSignal) - Math.min(...rSignal);
        const snr = Math.min(40, Math.max(15, (peakToPeak / (2 * std)) * 10)); // SNR in dB range 15-40

        // Motion metric (lower variance = better)
        const motion = Math.min(50, Math.max(5, 50 - (std * 100))); // 5-50 range, lower is better

        // Light quality from lighting conditions or estimate from signal strength
        const light = lightingConditions?.lux 
          ? Math.min(100, Math.max(30, lightingConditions.lux / 10))
          : Math.min(100, Math.max(50, mean * 100));

        // Overall quality assessment
        let overall: 'excellent' | 'good' | 'fair' | 'poor' = 'poor';
        if (snr > 30 && motion < 15 && light > 70) overall = 'excellent';
        else if (snr > 25 && motion < 25 && light > 60) overall = 'good';
        else if (snr > 20 && motion < 35 && light > 50) overall = 'fair';

        // Dispatch signal quality event
        window.dispatchEvent(new CustomEvent('vitalfusion-signal-quality', {
          detail: {
            snr: Math.round(snr * 10) / 10,
            motion: Math.round(motion),
            light: Math.round(light),
            overall,
            timestamp: new Date().toISOString()
          }
        }));
      };

      // Calculate signal quality every second during scan
      const qualityTimer = setInterval(calculateSignalQuality, 1000);

      // Start continuous enhanced processing during scan
      if (!rppgProcessing.isProcessing && odValuesRef.current.R.length > 60) {
        rppgProcessing.startContinuousProcessing(
          () => odValuesRef.current,
          {
            demographicMetadata: { age: 30, bmi: 23 },
            calibrationValues: undefined
          }
        );
      }

      return () => {
        clearInterval(qualityTimer);
      };
    } else if (scanLogic.scanStatus !== 'scanning') {
      // Stop continuous processing when not scanning
      rppgProcessing.stopContinuousProcessing();
    }
  }, [scanLogic.scanStatus, scanLogic.liveOds, rppgProcessing, lightingConditions]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      rppgProcessing.stopContinuousProcessing();
    };
  }, [rppgProcessing]);

  return {
    // Expose all original scan logic
    ...scanLogic,
    
    // Enhanced rPPG processing state
    enhancedProcessing: {
      isProcessing: rppgProcessing.isProcessing,
      lastResults: rppgProcessing.lastResults,
      lastLegacyResults: rppgProcessing.lastLegacyResults,
      signalQuality: rppgProcessing.signalQuality,
      biasCorrection: rppgProcessing.biasCorrection,
      hasProprietaryAccess: rppgProcessing.hasProprietaryAccess,
      processingStats: rppgProcessing.processingStats
    },
    
    // Manual enhanced processing functions
    processCurrentFrame: rppgProcessing.processVideoFrame,
    processODSignals: rppgProcessing.processODSignals,
    resetEnhancedProcessing: rppgProcessing.resetProcessing
  };
};