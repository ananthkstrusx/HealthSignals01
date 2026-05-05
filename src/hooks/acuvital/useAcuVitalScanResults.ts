/**
 * AcuVital One - Scan Results Hook
 * 
 * Listens for AcuVital pipeline events and provides results to UI components.
 * 
 * RFC-001 Compliant: Uses namespaced events (acuvital:v1:*)
 */

import { useState, useEffect, useCallback, useRef } from 'react';
import { 
  ACUVITAL_EVENTS, 
  type AcuVitalPipelineOutput,
  type PipelineStageProgress,
} from '@/services/acuvital/rppgPipeline';
import type { SQIResult } from '@/services/acuvital/sqi';

export interface AcuVitalScanState {
  // Current results
  latestResults: AcuVitalPipelineOutput | null;
  
  // SQI state (real-time updates)
  currentSQI: SQIResult | null;
  
  // Pipeline progress
  pipelineProgress: PipelineStageProgress | null;
  isPipelineRunning: boolean;
  
  // Status
  lastScanTimestamp: Date | null;
  scanCount: number;
  
  // Error state
  lastError: string | null;
  
  // History (last 5 scans)
  scanHistory: AcuVitalPipelineOutput[];
}

export interface UseAcuVitalScanResultsReturn extends AcuVitalScanState {
  // Actions
  clearResults: () => void;
  clearHistory: () => void;
  
  // Derived state
  hasValidResults: boolean;
  isSuppressed: boolean;
  overallConfidence: number;
  sqiPassed: boolean;
}

const MAX_HISTORY = 5;

/**
 * Hook to consume AcuVital pipeline results
 * 
 * Usage:
 * ```tsx
 * const { latestResults, currentSQI, hasValidResults } = useAcuVitalScanResults();
 * 
 * if (hasValidResults && latestResults?.estimation) {
 *   const hr = latestResults.estimation.vitals.heartRate;
 *   // Display risk band, not point estimate
 * }
 * ```
 */
export function useAcuVitalScanResults(): UseAcuVitalScanResultsReturn {
  const [state, setState] = useState<AcuVitalScanState>({
    latestResults: null,
    currentSQI: null,
    pipelineProgress: null,
    isPipelineRunning: false,
    lastScanTimestamp: null,
    scanCount: 0,
    lastError: null,
    scanHistory: [],
  });
  
  const historyRef = useRef<AcuVitalPipelineOutput[]>([]);
  
  // Handle scan complete event
  const handleScanComplete = useCallback((event: CustomEvent<AcuVitalPipelineOutput>) => {
    const results = event.detail;
    
    // Update history
    historyRef.current = [results, ...historyRef.current].slice(0, MAX_HISTORY);
    
    setState(prev => ({
      ...prev,
      latestResults: results,
      currentSQI: results.sqiResult,
      isPipelineRunning: false,
      pipelineProgress: null,
      lastScanTimestamp: results.timestamp,
      scanCount: prev.scanCount + 1,
      lastError: null,
      scanHistory: historyRef.current,
    }));
  }, []);
  
  // Handle scan failed event
  const handleScanFailed = useCallback((event: CustomEvent<{ reason: string }>) => {
    const { reason } = event.detail;
    
    setState(prev => ({
      ...prev,
      isPipelineRunning: false,
      pipelineProgress: null,
      lastError: reason,
    }));
  }, []);
  
  // Handle SQI update event
  const handleSQIUpdate = useCallback((event: CustomEvent<{ sqiResult: SQIResult }>) => {
    const { sqiResult } = event.detail;
    
    setState(prev => ({
      ...prev,
      currentSQI: sqiResult,
    }));
  }, []);
  
  // Handle pipeline progress event
  const handlePipelineProgress = useCallback((event: CustomEvent<PipelineStageProgress>) => {
    const progress = event.detail;
    
    setState(prev => ({
      ...prev,
      pipelineProgress: progress,
      isPipelineRunning: true,
    }));
  }, []);
  
  // Set up event listeners
  useEffect(() => {
    const scanCompleteHandler = (e: Event) => handleScanComplete(e as CustomEvent<AcuVitalPipelineOutput>);
    const scanFailedHandler = (e: Event) => handleScanFailed(e as CustomEvent<{ reason: string }>);
    const sqiUpdateHandler = (e: Event) => handleSQIUpdate(e as CustomEvent<{ sqiResult: SQIResult }>);
    const progressHandler = (e: Event) => handlePipelineProgress(e as CustomEvent<PipelineStageProgress>);
    
    window.addEventListener(ACUVITAL_EVENTS.SCAN_COMPLETE, scanCompleteHandler);
    window.addEventListener(ACUVITAL_EVENTS.SCAN_FAILED, scanFailedHandler);
    window.addEventListener(ACUVITAL_EVENTS.SQI_UPDATE, sqiUpdateHandler);
    window.addEventListener(ACUVITAL_EVENTS.PIPELINE_PROGRESS, progressHandler);
    
    return () => {
      window.removeEventListener(ACUVITAL_EVENTS.SCAN_COMPLETE, scanCompleteHandler);
      window.removeEventListener(ACUVITAL_EVENTS.SCAN_FAILED, scanFailedHandler);
      window.removeEventListener(ACUVITAL_EVENTS.SQI_UPDATE, sqiUpdateHandler);
      window.removeEventListener(ACUVITAL_EVENTS.PIPELINE_PROGRESS, progressHandler);
    };
  }, [handleScanComplete, handleScanFailed, handleSQIUpdate, handlePipelineProgress]);
  
  // Actions
  const clearResults = useCallback(() => {
    setState(prev => ({
      ...prev,
      latestResults: null,
      currentSQI: null,
      pipelineProgress: null,
      lastError: null,
    }));
  }, []);
  
  const clearHistory = useCallback(() => {
    historyRef.current = [];
    setState(prev => ({
      ...prev,
      scanHistory: [],
      scanCount: 0,
    }));
  }, []);
  
  // Derived state - Accept any positive HR value (lowered threshold from 10 to 0)
  const hasValidResults = !!(
    state.latestResults &&
    !state.latestResults.suppressed &&
    state.latestResults.estimation &&
    state.latestResults.estimation.vitals?.heartRate?.valueRange?.min > 0
  );
  
  // Expose suppression state for panels to use anchor fallback
  const isSuppressed = !!(state.latestResults?.suppressed);
  
  const overallConfidence = state.latestResults?.estimation?.overallConfidence ?? 0;
  
  const sqiPassed = state.latestResults?.sqiPassed ?? false;
  
  return {
    ...state,
    clearResults,
    clearHistory,
    hasValidResults,
    isSuppressed,
    overallConfidence,
    sqiPassed,
  };
}

/**
 * Hook to get just the latest vitals from AcuVital pipeline
 * Convenience wrapper for UI components
 */
export function useAcuVitalVitals() {
  const { latestResults, hasValidResults } = useAcuVitalScanResults();
  
  if (!hasValidResults || !latestResults?.estimation) {
    return null;
  }
  
  return latestResults.estimation.vitals;
}

/**
 * Hook to get just the latest metabolic estimates from AcuVital pipeline
 * Convenience wrapper for UI components
 */
export function useAcuVitalMetabolic() {
  const { latestResults, hasValidResults } = useAcuVitalScanResults();
  
  if (!hasValidResults || !latestResults?.estimation) {
    return null;
  }
  
  return latestResults.estimation.metabolic;
}

/**
 * Hook to get SQI status for real-time UI feedback
 */
export function useAcuVitalSQI() {
  const { currentSQI, isPipelineRunning } = useAcuVitalScanResults();
  
  return {
    sqiScore: currentSQI?.score ?? 0,
    sqiPassed: currentSQI?.passed ?? false,
    confidenceLevel: currentSQI?.confidenceLevel ?? 'Insufficient',
    recommendation: currentSQI?.recommendation ?? '',
    isPipelineRunning,
  };
}
