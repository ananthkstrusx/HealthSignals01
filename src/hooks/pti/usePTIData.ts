/**
 * PhysioTrace™ Data Integration Hook
 * 
 * Aggregates data from AcuVital One (Zustand store + DB fallback)
 * and TwinSphere stability signals to produce PhysioTrace™ analysis.
 */

import { useMemo, useState, useEffect, useCallback } from 'react';
import { useAcuVitalDataStore } from '@/stores/acuVitalDataStore';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { computePTIState, getDefaultPTIState, PTIInput, PTIState } from '@/services/pti/ptiReasoningEngine';
import { computeIDI, IDIResult } from '@/services/pti/intentDriftService';
import { simulateTrajectories, TrajectoryPath } from '@/services/pti/trajectorySimulationService';
import {
  computeTCE, TCEResult,
  computePMD, PMDResult,
  computeACI, ACIResult,
  computeCLT, CLTResult,
  computeRTE, RTEResult,
  computeTrajectoryMode, TrajectoryModeResult,
  computePopulationField, PopulationFieldResult,
} from '@/services/pti/ptiAdvancedServices';
import { ContextualInput } from '@/services/pti/ptiContextualLoad';

export interface PTIDataResult {
  ptiState: PTIState;
  idiResult: IDIResult;
  trajectories: TrajectoryPath[];
  tceResult: TCEResult;
  pmdResult: PMDResult;
  aciResult: ACIResult;
  cltResult: CLTResult;
  rteResult: RTEResult;
  modeResult: TrajectoryModeResult;
  populationResult: PopulationFieldResult;
  contextualInput: ContextualInput;
  setContextualInput: (input: ContextualInput) => void;
  loading: boolean;
  hasData: boolean;
  scanCount: number;
}

export function usePTIData(): PTIDataResult {
  const { user } = useAuth();
  const latestScan = useAcuVitalDataStore((s) => s.latestScan);
  const scanHistory = useAcuVitalDataStore((s) => s.scanHistory);
  const [dbScans, setDbScans] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [stabilityIndex, setStabilityIndex] = useState(65);
  const [twinTrend, setTwinTrend] = useState<'improving' | 'stable' | 'declining'>('stable');
  const [contextualInput, setContextualInput] = useState<ContextualInput>({});

  // Fetch longitudinal scan data from DB
  useEffect(() => {
    if (!user?.id) { setLoading(false); return; }

    const fetchData = async () => {
      try {
        const { data: scans } = await supabase
          .from('acuvital_outputs')
          .select('metric_type, value, created_at, confidence_score, trend_direction')
          .eq('user_id', user.id)
          .not('value', 'is', null)
          .order('created_at', { ascending: false })
          .limit(100);

        if (scans) setDbScans(scans);

        const { data: payload } = await supabase
          .from('acuvital_twinsphere_payloads')
          .select('confidence_bands, sync_status')
          .eq('user_id', user.id)
          .order('created_at', { ascending: false })
          .limit(1)
          .maybeSingle();

        if (payload?.confidence_bands) {
          const bands = payload.confidence_bands as Record<string, any>;
          const bandValues = Object.values(bands).filter((b: any) => typeof b?.confidence === 'number');
          const avgConfidence = bandValues.reduce((sum: number, b: any) => sum + (b.confidence || 0), 0);
          const count = bandValues.length;
          if (count > 0) setStabilityIndex(Math.round((avgConfidence / count) * 100));
        }

        const { data: trends } = await supabase
          .from('acuvital_trend_history')
          .select('trend_direction')
          .eq('user_id', user.id)
          .limit(5);

        if (trends && trends.length > 0) {
          const improvingCount = trends.filter(t => t.trend_direction === 'improving').length;
          const decliningCount = trends.filter(t => t.trend_direction === 'declining' || t.trend_direction === 'worsening').length;
          if (improvingCount > decliningCount) setTwinTrend('improving');
          else if (decliningCount > improvingCount) setTwinTrend('declining');
          else setTwinTrend('stable');
        }
      } catch (err) {
        console.error('PhysioTrace: Error fetching data', err);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [user?.id]);

  // Transform data into PhysioTrace™ inputs
  const ptiInput = useMemo((): PTIInput | null => {
    const extractTrend = (metricType: string): number[] => {
      return dbScans
        .filter(s => s.metric_type === metricType && s.value != null)
        .slice(0, 20)
        .map(s => s.value as number)
        .reverse();
    };

    const hrTrend = extractTrend('heart_rate');
    const hrvTrend = extractTrend('hrv_sdnn');
    const sysTrend = extractTrend('blood_pressure_systolic');
    const diaTrend = extractTrend('blood_pressure_diastolic');
    const rrTrend = extractTrend('respiratory_rate');
    const spo2Trend = extractTrend('spo2');

    if (latestScan?.vitals) {
      const v = latestScan.vitals;
      if (v.heartRate && hrTrend.length === 0) hrTrend.push(v.heartRate);
      if (v.hrv && hrvTrend.length === 0) hrvTrend.push(v.hrv);
      if (v.systolicBp && sysTrend.length === 0) sysTrend.push(v.systolicBp);
      if (v.diastolicBp && diaTrend.length === 0) diaTrend.push(v.diastolicBp);
      if (v.respiratoryRate && rrTrend.length === 0) rrTrend.push(v.respiratoryRate);
      if (v.spo2 && spo2Trend.length === 0) spo2Trend.push(v.spo2);
    }

    const hasAnyData = hrTrend.length > 0 || hrvTrend.length > 0 || sysTrend.length > 0;
    if (!hasAnyData) return null;

    const recoveryLatency = hrvTrend.length > 1
      ? Math.min(1, Math.abs(hrvTrend[hrvTrend.length - 1] - hrvTrend[0]) / 50)
      : 0.3;

    return {
      heartRateTrend: hrTrend,
      hrvTrend: hrvTrend.length > 0 ? hrvTrend : [45],
      systolicBpTrend: sysTrend,
      diastolicBpTrend: diaTrend,
      respiratoryRateTrend: rrTrend,
      spo2Trend,
      stabilityIndex,
      twinTrend,
      recoveryLatency,
      circadianAlignment: 0.7,
    };
  }, [dbScans, latestScan, stabilityIndex, twinTrend]);

  // Compute all PhysioTrace™ outputs
  const result = useMemo(() => {
    const scanCount = dbScans.filter(s => s.metric_type === 'heart_rate').length;

    if (!ptiInput) {
      const defaultState = getDefaultPTIState();
      return {
        ptiState: defaultState,
        idiResult: computeIDI(defaultState),
        trajectories: simulateTrajectories(defaultState),
        tceResult: computeTCE(defaultState, 0),
        pmdResult: computePMD(defaultState),
        aciResult: computeACI(defaultState),
        cltResult: computeCLT(defaultState),
        rteResult: computeRTE(defaultState),
        modeResult: computeTrajectoryMode(defaultState),
        populationResult: computePopulationField(defaultState),
        hasData: false,
        scanCount: 0,
      };
    }

    const ptiState = computePTIState(ptiInput);
    return {
      ptiState,
      idiResult: computeIDI(ptiState),
      trajectories: simulateTrajectories(ptiState),
      tceResult: computeTCE(ptiState, scanCount),
      pmdResult: computePMD(ptiState),
      aciResult: computeACI(ptiState),
      cltResult: computeCLT(ptiState),
      rteResult: computeRTE(ptiState),
      modeResult: computeTrajectoryMode(ptiState),
      populationResult: computePopulationField(ptiState),
      hasData: true,
      scanCount,
    };
  }, [ptiInput, dbScans]);

  const handleSetContextualInput = useCallback((input: ContextualInput) => {
    setContextualInput(input);
  }, []);

  return { ...result, loading, contextualInput, setContextualInput: handleSetContextualInput };
}
