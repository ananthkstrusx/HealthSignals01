/**
 * AcuVital One - Calibration State Hook
 * 
 * Manages per-metric calibration state:
 * - Population Baseline mode (no user data)
 * - Early Calibration mode (<10 stable scans)
 * - Calibrated mode (≥10 stable scans with convergence)
 */

import { useState, useEffect, useCallback, useMemo } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import {
  CalibrationMode,
  CalibrationState,
  MetricType,
  createInitialCalibrationState,
  updateCalibrationState,
  determineCalibrationMode,
  calculateConvergenceScore,
  shouldExitFallback,
  calculatePopulationBaselineFallback,
  shouldUseFallback,
  PopulationBaselineOutput,
} from '@/services/acuvital/populationBaselineFallback';
import { resolveDemographicBaselines, type DemographicAdjustedBaselines } from '@/services/acuvital/demographicBaselineResolver';

// ============================================================================
// TYPES
// ============================================================================

interface MetricCalibrationData {
  metricType: MetricType;
  state: CalibrationState;
  lastUpdated: Date | null;
}

interface UseCalibrationStateReturn {
  /** Get calibration state for a specific metric */
  getMetricState: (metricType: MetricType) => CalibrationState;
  
  /** Check if fallback should be used for a metric */
  shouldUseFallbackForMetric: (metricType: MetricType, hasCalibrationData: boolean) => boolean;
  
  /** Get fallback output for a metric */
  getFallbackOutput: (metricType: MetricType, estimatedValue: number | null) => PopulationBaselineOutput;
  
  /** Record a new scan result (updates calibration progress) */
  recordScan: (metricType: MetricType, variance: number, isStable: boolean) => void;
  
  /** Reset calibration state for a metric */
  resetMetric: (metricType: MetricType) => void;
  
  /** Overall calibration progress (0-100%) */
  overallProgress: number;
  
  /** Count of calibrated metrics */
  calibratedCount: number;
  
  /** Total metrics being tracked */
  totalMetrics: number;
  
  /** Is any metric still in fallback mode */
  hasUncalibratedMetrics: boolean;
  
  /** Loading state */
  isLoading: boolean;
}

// ============================================================================
// LOCAL STORAGE KEY
// ============================================================================

const STORAGE_KEY = 'acuvital_calibration_states';

// ============================================================================
// HOOK IMPLEMENTATION
// ============================================================================

export function useCalibrationState(profileData?: any, comorbidities?: any[]): UseCalibrationStateReturn {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  
  // Resolve demographic baselines (memoized, only changes when profile changes)
  const demographicBaselines = useMemo<DemographicAdjustedBaselines | null>(() => {
    if (!profileData) return null;
    
    return resolveDemographicBaselines({
      gender: profileData.gender,
      nationality: profileData.nationality,
      dateOfBirth: profileData.date_of_birth,
      bmi: profileData.clinical?.bmi || profileData.bmi,
      heightCm: profileData.height_value,
      weightKg: profileData.weight_value,
      comorbidities: comorbidities || [],
    });
  }, [
    profileData?.gender,
    profileData?.nationality,
    profileData?.date_of_birth,
    profileData?.clinical?.bmi,
    profileData?.bmi,
    profileData?.height_value,
    profileData?.weight_value,
    comorbidities,
  ]);
  
  // Load states from localStorage (persisted across sessions)
  const loadStoredStates = useCallback((): Record<MetricType, CalibrationState> => {
    if (typeof window === 'undefined') return {} as Record<MetricType, CalibrationState>;
    
    try {
      const stored = localStorage.getItem(`${STORAGE_KEY}_${user?.id || 'anon'}`);
      if (stored) {
        const parsed = JSON.parse(stored);
        // Convert dates
        for (const key of Object.keys(parsed)) {
          if (parsed[key].lastCalibrationAt) {
            parsed[key].lastCalibrationAt = new Date(parsed[key].lastCalibrationAt);
          }
        }
        return parsed;
      }
    } catch (e) {
      console.error('[CalibrationState] Failed to load stored states:', e);
    }
    return {} as Record<MetricType, CalibrationState>;
  }, [user?.id]);
  
  const [states, setStates] = useState<Record<MetricType, CalibrationState>>(loadStoredStates);
  const [isLoading, setIsLoading] = useState(true);
  
  // Persist states to localStorage
  useEffect(() => {
    if (typeof window !== 'undefined' && user?.id) {
      localStorage.setItem(`${STORAGE_KEY}_${user.id}`, JSON.stringify(states));
    }
  }, [states, user?.id]);
  
  // Load scan history from database to determine calibration state
  useEffect(() => {
    if (!user?.id) {
      setIsLoading(false);
      return;
    }
    
    const loadFromDatabase = async () => {
      try {
        // Count stable scans per metric type from acuvital_outputs
        const { data, error } = await supabase
          .from('acuvital_outputs')
          .select('metric_type, confidence_score, created_at')
          .eq('user_id', user.id)
          .eq('is_suppressed', false)
          .order('created_at', { ascending: false });
        
        if (error) throw error;
        
        // Group by metric type and count stable scans
        const metricCounts: Record<string, { stableCount: number; totalCount: number }> = {};
        
        for (const row of data || []) {
          const metricType = row.metric_type as MetricType;
          if (!metricCounts[metricType]) {
            metricCounts[metricType] = { stableCount: 0, totalCount: 0 };
          }
          metricCounts[metricType].totalCount++;
          if ((row.confidence_score ?? 0) >= 0.5) {
            metricCounts[metricType].stableCount++;
          }
        }
        
        // Update states based on database
        const newStates: Record<MetricType, CalibrationState> = { ...states };
        
        for (const [metricType, counts] of Object.entries(metricCounts)) {
          const stableCount = counts.stableCount;
          const convergenceScore = stableCount >= 10 ? 0.95 : stableCount / 10 * 0.8;
          const mode = determineCalibrationMode(stableCount, convergenceScore);
          
          newStates[metricType as MetricType] = {
            mode,
            stableScanCount: stableCount,
            convergenceScore,
            temporalVariance: mode === 'calibrated' ? 0.08 : 0.2,
            biasUncertainty: mode === 'calibrated' ? 0.05 : 0.2,
            lastCalibrationAt: data?.[0]?.created_at ? new Date(data[0].created_at) : null,
          };
        }
        
        setStates(newStates);
      } catch (error) {
        console.error('[CalibrationState] Failed to load from database:', error);
      } finally {
        setIsLoading(false);
      }
    };
    
    loadFromDatabase();
  }, [user?.id]);
  
  // Get calibration state for a metric
  const getMetricState = useCallback((metricType: MetricType): CalibrationState => {
    return states[metricType] || createInitialCalibrationState();
  }, [states]);
  
  // Check if fallback should be used
  const shouldUseFallbackForMetric = useCallback((
    metricType: MetricType, 
    hasCalibrationData: boolean
  ): boolean => {
    const state = getMetricState(metricType);
    return shouldUseFallback(hasCalibrationData, state);
  }, [getMetricState]);
  
  // Get fallback output (now uses demographic-adjusted baselines when available)
  const getFallbackOutput = useCallback((
    metricType: MetricType, 
    estimatedValue: number | null
  ): PopulationBaselineOutput => {
    const state = getMetricState(metricType);
    
    // Look up adjusted baseline for this metric from demographic resolver
    const adjustedBaseline = demographicBaselines 
      ? (demographicBaselines as any)[metricType] ?? null
      : null;
    
    return calculatePopulationBaselineFallback(metricType, estimatedValue, state, adjustedBaseline);
  }, [getMetricState, demographicBaselines]);
  
  // Record a new scan
  const recordScan = useCallback((
    metricType: MetricType, 
    variance: number, 
    isStable: boolean
  ) => {
    setStates(prev => {
      const currentState = prev[metricType] || createInitialCalibrationState();
      const newState = updateCalibrationState(currentState, variance, isStable);
      
      // Dispatch event for other components
      window.dispatchEvent(new CustomEvent('acuvital-calibration-updated', {
        detail: { metricType, state: newState }
      }));
      
      return {
        ...prev,
        [metricType]: newState,
      };
    });
  }, []);
  
  // Reset a metric
  const resetMetric = useCallback((metricType: MetricType) => {
    setStates(prev => ({
      ...prev,
      [metricType]: createInitialCalibrationState(),
    }));
  }, []);
  
  // Calculate overall statistics
  const { overallProgress, calibratedCount, totalMetrics, hasUncalibratedMetrics } = useMemo(() => {
    const metrics = Object.values(states);
    const total = metrics.length || 1;
    const calibrated = metrics.filter(s => s.mode === 'calibrated').length;
    const avgProgress = metrics.reduce((sum, s) => sum + s.stableScanCount, 0) / (total * 10) * 100;
    
    return {
      overallProgress: Math.min(100, avgProgress),
      calibratedCount: calibrated,
      totalMetrics: total,
      hasUncalibratedMetrics: calibrated < total,
    };
  }, [states]);
  
  return {
    getMetricState,
    shouldUseFallbackForMetric,
    getFallbackOutput,
    recordScan,
    resetMetric,
    overallProgress,
    calibratedCount,
    totalMetrics,
    hasUncalibratedMetrics,
    isLoading,
  };
}

export default useCalibrationState;
