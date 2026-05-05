/**
 * useEBRAComputation Hook
 * 
 * Fetches vital signs, calculates baselines, and computes EBRA score
 * Integrates neuro and electrolyte data for amplification
 * 
 * PURGED: All vitalfusion_v2_* references removed
 * Uses acuvital_scans, acuvital_outputs, acuvital_unified_anchors exclusively
 */

import { useState, useEffect, useMemo, useCallback } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import { 
  computeEBRA, 
  calculateEBRATrend,
  type EBRAInput, 
  type EBRAResult, 
  type EBRAGatingContext,
  type EBRABand 
} from '@/services/acuvital/ebraService';
import { ACUVITAL_EVENTS } from '@/services/acuvital/rppgPipeline';

interface UseEBRAComputationResult {
  ebraResult: EBRAResult | null;
  isLoading: boolean;
  error: string | null;
  lastUpdated: Date | null;
  refetch: () => void;
}

interface VitalBaseline {
  hr: number;
  map: number; // Mean Arterial Pressure
  hrv: number;
  rr: number;
}

interface CurrentVitals {
  hr: number;
  systolic: number;
  diastolic: number;
  hrv: number;
  rr: number;
}

interface ElectrolyteValues {
  sodium: number | null;
  potassium: number | null;
  calcium: number | null;
  magnesium: number | null;
}

/**
 * Calculate Mean Arterial Pressure
 * MAP = DBP + 1/3(SBP - DBP)
 */
function calculateMAP(systolic: number, diastolic: number): number {
  return diastolic + (1/3) * (systolic - diastolic);
}

/**
 * Determine if a vital is deviated beyond threshold
 */
function isDeviated(current: number, baseline: number, threshold: number): boolean {
  if (baseline === 0) return false;
  const deviation = Math.abs((current - baseline) / baseline);
  return deviation > threshold;
}

export function useEBRAComputation(): UseEBRAComputationResult {
  const { user } = useAuth();
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);
  
  // Data states
  const [baseline, setBaseline] = useState<VitalBaseline | null>(null);
  const [currentVitals, setCurrentVitals] = useState<CurrentVitals | null>(null);
  const [electrolytes, setElectrolytes] = useState<ElectrolyteValues>({
    sodium: null,
    potassium: null,
    calcium: null,
    magnesium: null,
  });
  const [gatingContext, setGatingContext] = useState<EBRAGatingContext>({
    consecutiveScans: 0,
    confidenceLevel: 'Insufficient',
    isPopulationBaseline: true,
    totalScans: 0,
    hasMotionArtifacts: false,
  });
  const [previousBands, setPreviousBands] = useState<EBRABand[]>([]);

  // Memoized fetch function for use in event listener
  const fetchEBRAData = useCallback(async (userId: string) => {
    setIsLoading(true);
    setError(null);

    try {
      // Fetch recent scans for baseline calculation from AcuVital schema
      const { data: scans, error: scansError } = await supabase
        .from('acuvital_scans')
        .select('*')
        .eq('user_id', userId)
        .order('scan_timestamp', { ascending: false })
        .limit(20);

      if (scansError) throw scansError;

      // Fetch recent outputs for vitals from AcuVital schema
      const { data: outputs, error: outputsError } = await supabase
        .from('acuvital_outputs')
        .select('*')
        .eq('user_id', userId)
        .order('created_at', { ascending: false })
        .limit(50);

      if (outputsError) throw outputsError;

      // Fetch unified anchors for calibration status
      const { data: anchors, error: anchorsError } = await supabase
        .from('acuvital_unified_anchors')
        .select('*')
        .eq('user_id', userId)
        .eq('is_active', true);

      if (anchorsError) throw anchorsError;

      // Calculate baseline from historical data
      const calculatedBaseline = calculateBaseline(outputs);
      setBaseline(calculatedBaseline);

      // Get current vitals from most recent outputs
      const currentVitalsData = extractCurrentVitals(outputs);
      setCurrentVitals(currentVitalsData);

      // Extract electrolyte values from anchors
      const electrolyteData = extractElectrolytes(anchors);
      setElectrolytes(electrolyteData);

      // Build gating context
      const context: EBRAGatingContext = {
        consecutiveScans: countConsecutiveScans(scans),
        confidenceLevel: determineConfidenceLevel(scans, outputs),
        isPopulationBaseline: anchors.length === 0,
        totalScans: scans?.length || 0,
        hasMotionArtifacts: checkMotionArtifacts(scans),
      };
      setGatingContext(context);

      setLastUpdated(new Date());
      console.log('[EBRA] Data fetched:', { scans: scans?.length, outputs: outputs?.length, anchors: anchors?.length });
    } catch (err) {
      console.error('Error fetching EBRA data:', err);
      setError(err instanceof Error ? err.message : 'Failed to fetch EBRA data');
    } finally {
      setIsLoading(false);
    }
  }, []);

  // Fetch data on mount and user change
  useEffect(() => {
    if (!user?.id) {
      setIsLoading(false);
      return;
    }

    fetchEBRAData(user.id);
  }, [user?.id, fetchEBRAData]);

  // Real-time event listener for scan completion
  useEffect(() => {
    if (!user?.id) return;

    const handleScanComplete = () => {
      console.log('[EBRA] Scan complete event received, refetching data...');
      fetchEBRAData(user.id);
    };

    // Listen for AcuVital scan complete events
    window.addEventListener(ACUVITAL_EVENTS.SCAN_COMPLETE, handleScanComplete);

    return () => {
      window.removeEventListener(ACUVITAL_EVENTS.SCAN_COMPLETE, handleScanComplete);
    };
  }, [user?.id, fetchEBRAData]);

  // Compute EBRA result
  const ebraResult = useMemo<EBRAResult | null>(() => {
    if (!baseline || !currentVitals) {
      return {
        band: 'Indeterminate',
        trend: null,
        confidence: 'Insufficient',
        components: { magnitude: 0, persistence: 0, coupling: 0, recovery: 0 },
        amplifiers: { neuroApplied: false, electrolyteApplied: false, neuroFactor: 1, electrolyteFactor: 1, essScore: 0 },
        gatingReason: 'Insufficient data for EBRA calculation',
      };
    }

    const currentMAP = calculateMAP(currentVitals.systolic, currentVitals.diastolic);

    const input: EBRAInput = {
      hr_current: currentVitals.hr,
      hr_baseline: baseline.hr,
      map_current: currentMAP,
      map_baseline: baseline.map,
      
      instability_duration_minutes: 0, // Would need real-time tracking
      
      hr_deviated: isDeviated(currentVitals.hr, baseline.hr, 0.15),
      bp_deviated: isDeviated(currentMAP, baseline.map, 0.12),
      hrv_deviated: isDeviated(currentVitals.hrv, baseline.hrv, 0.25),
      resp_deviated: isDeviated(currentVitals.rr, baseline.rr, 0.20),
      
      minutes_since_onset: 0,
      has_normalized: true,
      
      neuro_instability_index: 0, // Would come from neuro analysis
      
      electrolyte_values: electrolytes,
    };

    const result = computeEBRA(input, gatingContext);
    
    // Calculate trend
    if (result.band !== 'Indeterminate' && previousBands.length > 0) {
      result.trend = calculateEBRATrend(result.band, previousBands);
    }

    return result;
  }, [baseline, currentVitals, electrolytes, gatingContext, previousBands]);

  // Refetch helper
  const refetch = useCallback(() => {
    if (user?.id) {
      fetchEBRAData(user.id);
    }
  }, [user?.id, fetchEBRAData]);

  return {
    ebraResult,
    isLoading,
    error,
    lastUpdated,
    refetch,
  };
}

// ============= Helper Functions =============

function calculateBaseline(outputs: any[] | null): VitalBaseline | null {
  if (!outputs || outputs.length < 3) return null;

  const hrValues: number[] = [];
  const mapValues: number[] = [];
  const hrvValues: number[] = [];
  const rrValues: number[] = [];

  outputs.forEach(output => {
    if (output.metric_type === 'heart_rate' && output.value) {
      hrValues.push(output.value);
    }
    if (output.metric_type === 'blood_pressure_systolic' && output.value) {
      // Estimate MAP from systolic (assume ~70 diastolic for baseline)
      mapValues.push(70 + (1/3) * (output.value - 70));
    }
    if (output.metric_type === 'hrv_sdnn' && output.value) {
      hrvValues.push(output.value);
    }
    if (output.metric_type === 'respiratory_rate' && output.value) {
      rrValues.push(output.value);
    }
  });

  if (hrValues.length === 0) return null;

  return {
    hr: hrValues.reduce((a, b) => a + b, 0) / hrValues.length,
    map: mapValues.length > 0 ? mapValues.reduce((a, b) => a + b, 0) / mapValues.length : 93,
    hrv: hrvValues.length > 0 ? hrvValues.reduce((a, b) => a + b, 0) / hrvValues.length : 50,
    rr: rrValues.length > 0 ? rrValues.reduce((a, b) => a + b, 0) / rrValues.length : 16,
  };
}

function extractCurrentVitals(outputs: any[] | null): CurrentVitals | null {
  if (!outputs || outputs.length === 0) return null;

  // Get most recent values for each metric
  let hr = 72, systolic = 120, diastolic = 80, hrv = 50, rr = 16;

  for (const output of outputs) {
    if (output.metric_type === 'heart_rate' && output.value) {
      hr = output.value;
      break;
    }
  }

  for (const output of outputs) {
    if (output.metric_type === 'blood_pressure_systolic' && output.value) {
      systolic = output.value;
      break;
    }
  }

  for (const output of outputs) {
    if (output.metric_type === 'blood_pressure_diastolic' && output.value) {
      diastolic = output.value;
      break;
    }
  }

  for (const output of outputs) {
    if (output.metric_type === 'hrv_sdnn' && output.value) {
      hrv = output.value;
      break;
    }
  }

  for (const output of outputs) {
    if (output.metric_type === 'respiratory_rate' && output.value) {
      rr = output.value;
      break;
    }
  }

  return { hr, systolic, diastolic, hrv, rr };
}

function extractElectrolytes(anchors: any[] | null): ElectrolyteValues {
  const result: ElectrolyteValues = {
    sodium: null,
    potassium: null,
    calcium: null,
    magnesium: null,
  };

  if (!anchors) return result;

  for (const anchor of anchors) {
    if (anchor.metric_type === 'sodium') result.sodium = anchor.anchor_value;
    if (anchor.metric_type === 'potassium') result.potassium = anchor.anchor_value;
    if (anchor.metric_type === 'calcium') result.calcium = anchor.anchor_value;
    if (anchor.metric_type === 'magnesium') result.magnesium = anchor.anchor_value;
  }

  return result;
}

function countConsecutiveScans(scans: any[] | null): number {
  if (!scans || scans.length === 0) return 0;
  
  let count = 0;
  const now = new Date();
  
  for (const scan of scans) {
    const scanTime = new Date(scan.scan_timestamp);
    const hoursDiff = (now.getTime() - scanTime.getTime()) / (1000 * 60 * 60);
    
    // Consider scans within last 72 hours as "consecutive"
    if (hoursDiff <= 72) {
      count++;
    } else {
      break;
    }
  }
  
  return count;
}

function determineConfidenceLevel(scans: any[] | null, outputs: any[] | null): 'High' | 'Medium' | 'Low' | 'Insufficient' {
  if (!scans || scans.length < 3) return 'Insufficient';
  if (!outputs || outputs.length < 5) return 'Low';
  
  // Check signal quality scores
  const recentScans = scans.slice(0, 5);
  const avgSQI = recentScans.reduce((sum, s) => sum + (s.signal_quality_score || 0), 0) / recentScans.length;
  
  if (avgSQI >= 0.8) return 'High';
  if (avgSQI >= 0.6) return 'Medium';
  if (avgSQI >= 0.4) return 'Low';
  return 'Insufficient';
}

function checkMotionArtifacts(scans: any[] | null): boolean {
  if (!scans || scans.length === 0) return false;
  
  // Check if most recent scan has motion issues
  const recent = scans[0];
  return recent.roi_stability_passed === false;
}

export default useEBRAComputation;
