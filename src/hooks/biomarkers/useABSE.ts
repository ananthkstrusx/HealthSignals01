/**
 * useABSE Hook
 * 
 * React hook for integrating the AI Biomarkers Stability Engine (ABSE)
 * into biomarker scanning and display components.
 * Updated for v2 schema.
 */

import { useState, useCallback, useEffect } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import {
  stabilizeBiomarkers,
  getUserBaseline,
  getStabilizedHistory,
  calculateStabilityTrend,
  ensureDeviceCalibration,
  type ABSEReading,
  type ABSEBaseline,
  type StabilizedReading,
  type ABSEStabilizationResult,
} from '@/services/biomarkers/abseService';

// Re-export types for backwards compatibility
export type RawBiomarkerInput = Partial<ABSEReading> & { user_id?: string; device_id?: string };
// v7.5.0: Updated to extend ABSEStabilizationResult instead of StabilizedReading
export type StabilizedBiomarkerOutput = {
  id: string;
  scanDate: string;
  scores: {
    overall_quality_score: number;
    confidence_score: number;
    stability_score: number;
    coherence_score: number;
    environment_score: number;
  };
  corrections_applied: string[];
  coherence_violations: string[];
  processing_time_ms: number;
  abse_version: string;
  raw_values: Record<string, number>;
  stabilized_values: Record<string, number>;
};
export type ABSEConfig = Record<string, unknown>;

interface UseABSEOptions {
  enabled?: boolean;
  autoLoadBaseline?: boolean;
  autoLoadHistory?: boolean;
  historyLimit?: number;
}

interface ABSEState {
  isStabilizing: boolean;
  lastResult: StabilizedBiomarkerOutput | null;
  baseline: ABSEBaseline | null;
  history: StabilizedReading[];
  stabilityTrend: {
    trend: 'improving' | 'stable' | 'declining';
    averageStability: number;
    readingsCount: number;
  } | null;
  deviceId: string | null;
  error: string | null;
}

export function useABSE(options: UseABSEOptions = {}) {
  const { user } = useAuth();
  const {
    enabled = true,
    autoLoadBaseline = true,
    autoLoadHistory = false,
    historyLimit = 30,
  } = options;

  const [state, setState] = useState<ABSEState>({
    isStabilizing: false,
    lastResult: null,
    baseline: null,
    history: [],
    stabilityTrend: null,
    deviceId: null,
    error: null,
  });

  // Initialize device calibration on mount
  useEffect(() => {
    if (enabled) {
      ensureDeviceCalibration().then(({ deviceId }) => {
        setState(prev => ({ ...prev, deviceId }));
      });
    }
  }, [enabled]);

  // Auto-load baseline data
  useEffect(() => {
    if (enabled && autoLoadBaseline && user?.id) {
      getUserBaseline(user.id).then(baseline => {
        setState(prev => ({ ...prev, baseline }));
      });
    }
  }, [enabled, autoLoadBaseline, user?.id]);

  // Auto-load history data
  useEffect(() => {
    if (enabled && autoLoadHistory && user?.id) {
      getStabilizedHistory(user.id, historyLimit).then(history => {
        setState(prev => ({ ...prev, history }));
      });
    }
  }, [enabled, autoLoadHistory, user?.id, historyLimit]);

  /**
   * Stabilize biomarker readings using ABSE
   */
  const stabilize = useCallback(async (
    rawInput: Partial<RawBiomarkerInput>,
    _config?: Partial<ABSEConfig>
  ): Promise<StabilizedBiomarkerOutput | null> => {
    if (!enabled || !user?.id) {
      console.log('[useABSE] Stabilization skipped - not enabled or no user');
      return null;
    }

    setState(prev => ({ ...prev, isStabilizing: true, error: null }));

    try {
      const reading: ABSEReading = {
        userId: user.id,
        heartRate: rawInput.heartRate ?? null,
        hrv: rawInput.hrv ?? null,
        spo2: rawInput.spo2 ?? null,
        respiratoryRate: rawInput.respiratoryRate ?? null,
        systolicBP: rawInput.systolicBP ?? null,
        diastolicBP: rawInput.diastolicBP ?? null,
        hemoglobin: rawInput.hemoglobin ?? null,
        glucose: rawInput.glucose ?? null,
        confidence: rawInput.confidence ?? 0.7,
      };

      const result = await stabilizeBiomarkers(user.id, reading);

      if (!result) {
        throw new Error('Stabilization returned null');
      }

      // Convert to StabilizedBiomarkerOutput format (v7.5.0: use new ABSEStabilizationResult structure)
      const output: StabilizedBiomarkerOutput = {
        id: result.id,
        scanDate: result.scanDate,
        scores: {
          overall_quality_score: result.scores.overall_quality_score,
          confidence_score: result.scores.confidence_score,
          stability_score: result.scores.stability_score,
          coherence_score: result.scores.coherence_score,
          environment_score: result.scores.environment_score,
        },
        corrections_applied: result.corrections_applied,
        coherence_violations: result.coherence_violations,
        processing_time_ms: 50,
        abse_version: '2.0',
        raw_values: {
          hemoglobin: reading.hemoglobin ?? 0,
          glucose: reading.glucose ?? 0,
        },
        stabilized_values: {
          hemoglobin: result.stabilized_values?.hemoglobin ?? 0,
          glucose: result.stabilized_values?.blood_glucose ?? 0,
        },
      };

      setState(prev => ({
        ...prev,
        isStabilizing: false,
        lastResult: output,
      }));

      return output;

    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Stabilization failed';
      setState(prev => ({
        ...prev,
        isStabilizing: false,
        error: errorMessage,
      }));
      return null;
    }
  }, [enabled, user?.id]);

  /**
   * Refresh baseline data
   */
  const refreshBaseline = useCallback(async () => {
    if (!user?.id) return null;

    const baseline = await getUserBaseline(user.id);
    setState(prev => ({ ...prev, baseline }));
    return baseline;
  }, [user?.id]);

  /**
   * Refresh history data
   */
  const refreshHistory = useCallback(async () => {
    if (!user?.id) return [];

    const history = await getStabilizedHistory(user.id, historyLimit);
    setState(prev => ({ ...prev, history }));
    return history;
  }, [user?.id, historyLimit]);

  /**
   * Refresh stability trend
   */
  const refreshStabilityTrend = useCallback(async () => {
    if (!user?.id) return null;

    const trend = await calculateStabilityTrend(user.id);
    setState(prev => ({ ...prev, stabilityTrend: trend }));
    return trend;
  }, [user?.id]);

  /**
   * Get quality assessment for a result
   */
  const getQualityAssessment = useCallback((result: StabilizedBiomarkerOutput | null) => {
    if (!result) {
      return { level: 'unknown', message: 'No data available', color: 'gray' };
    }

    const score = result.scores.overall_quality_score;

    if (score >= 0.8) {
      return { level: 'excellent', message: 'High quality reading', color: 'green' };
    } else if (score >= 0.6) {
      return { level: 'good', message: 'Good quality reading', color: 'blue' };
    } else if (score >= 0.4) {
      return { level: 'fair', message: 'Fair quality - consider rescanning', color: 'yellow' };
    } else {
      return { level: 'poor', message: 'Poor quality - please rescan', color: 'red' };
    }
  }, []);

  /**
   * Check if there are coherence issues
   */
  const hasCoherenceIssues = useCallback((result: StabilizedBiomarkerOutput | null) => {
    if (!result) return false;
    return result.coherence_violations.length > 0;
  }, []);

  /**
   * Get the difference between raw and stabilized values
   */
  const getStabilizationDelta = useCallback((result: StabilizedBiomarkerOutput | null) => {
    if (!result) return {};

    const delta: Record<string, number> = {};
    const biomarkers = ['hemoglobin', 'glucose'] as const;

    for (const key of biomarkers) {
      const raw = result.raw_values[key];
      const stabilized = result.stabilized_values[key];

      if (raw !== undefined && stabilized !== undefined) {
        delta[key] = Number((stabilized - raw).toFixed(2));
      }
    }

    return delta;
  }, []);

  return {
    // State
    ...state,
    isEnabled: enabled,
    hasBaseline: state.baseline !== null,

    // Actions
    stabilize,
    refreshBaseline,
    refreshHistory,
    refreshStabilityTrend,

    // Utilities
    getQualityAssessment,
    hasCoherenceIssues,
    getStabilizationDelta,
  };
}

export default useABSE;
