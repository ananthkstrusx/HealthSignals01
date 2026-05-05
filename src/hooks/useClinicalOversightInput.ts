/**
 * useClinicalOversightInput — Assembles a complete ValidationInput from:
 *   1. acuVitalDataStore (Zustand, sessionStorage) — scan vitals + SQI
 *   2. Supabase — medications, calibration history, trend history
 *
 * Returns { validationInput, dataReady, latestScan } for the page to consume.
 * Never blocks AcuVital One pipeline.
 */

import { useState, useEffect } from 'react';
import { useAcuVitalDataStore } from '@/stores/acuVitalDataStore';
import { supabase } from '@/integrations/supabase/client';
import type {
  ValidationInput,
  MedicationRecord,
  CalibrationRecord,
  TrendHistory,
  PatientProfile,
  PhysioTraceState,
  AcuVitalEstimates,
  PersonalizedEnvelopes,
} from '@/services/clinical-oversight/agent/types';
import { classifyMedications, hasDrugClass } from '@/services/clinical-oversight/agent/drugClassifier';
import { classifyPhysiologicalPhase } from '@/services/clinical-oversight/agent/phaseClassifier';

interface UseClinicalOversightInputReturn {
  validationInput: ValidationInput | null;
  dataReady: boolean;
  latestScan: ReturnType<typeof useAcuVitalDataStore.getState>['latestScan'];
  medications: MedicationRecord[];
  calibrationHistory: CalibrationRecord[];
}

function mean(arr: number[]): number {
  if (!arr.length) return 0;
  return arr.reduce((a, b) => a + b, 0) / arr.length;
}

function stdDev(arr: number[]): number {
  if (arr.length < 2) return 0;
  const m = mean(arr);
  return Math.sqrt(arr.reduce((a, b) => a + (b - m) ** 2, 0) / (arr.length - 1));
}

function derivePatientProfile(history: TrendHistory): PatientProfile {
  const profile: PatientProfile = {};
  if (history.hrHistory?.length) {
    profile.baselineHR = mean(history.hrHistory);
    profile.stdDevHR = stdDev(history.hrHistory);
  }
  if (history.systolicHistory?.length) {
    profile.baselineSystolic = mean(history.systolicHistory);
    profile.stdDevSystolic = stdDev(history.systolicHistory);
  }
  if (history.diastolicHistory?.length) {
    profile.baselineDiastolic = mean(history.diastolicHistory);
    profile.stdDevDiastolic = stdDev(history.diastolicHistory);
  }
  if (history.spO2History?.length) {
    profile.baselineSpO2 = mean(history.spO2History);
    profile.stdDevSpO2 = stdDev(history.spO2History);
  }
  return profile;
}

function derivePhysioTraceState(history: TrendHistory): PhysioTraceState {
  const state: PhysioTraceState = {};
  if (history.hrHistory?.length) {
    const sorted = [...history.hrHistory].sort((a, b) => a - b);
    const mid = Math.floor(sorted.length / 2);
    state.hrMedian = sorted[mid];
    const q1 = sorted[Math.floor(mid / 2)];
    const q3 = sorted[mid + Math.floor((sorted.length - mid) / 2)];
    state.hrIQR = q3 - q1;
    state.hrTrajectoryConfidence = history.hrHistory.length >= 5 ? 0.8 : 0.5;
  }
  if (history.systolicHistory?.length) {
    const sorted = [...history.systolicHistory].sort((a, b) => a - b);
    state.systolicMedian = sorted[Math.floor(sorted.length / 2)];
    state.systolicIQR = sorted[sorted.length - 1] - sorted[0];
  }
  if (history.diastolicHistory?.length) {
    const sorted = [...history.diastolicHistory].sort((a, b) => a - b);
    state.diastolicMedian = sorted[Math.floor(sorted.length / 2)];
    state.diastolicIQR = sorted[sorted.length - 1] - sorted[0];
  }
  if (history.spO2History?.length) {
    state.spO2Trend = history.spO2History;
  }
  return state;
}

export function useClinicalOversightInput(): UseClinicalOversightInputReturn {
  const latestScan = useAcuVitalDataStore((s) => s.latestScan);

  const [medications, setMedications] = useState<MedicationRecord[]>([]);
  const [calibrationHistory, setCalibrationHistory] = useState<CalibrationRecord[]>([]);
  const [trendHistory, setTrendHistory] = useState<TrendHistory>({});
  const [userId, setUserId] = useState<string | null>(null);
  const [medicationsLoaded, setMedicationsLoaded] = useState(false);
  const [supplementalReady, setSupplementalReady] = useState(false);

  // Resolve auth user once
  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      setUserId(data.session?.user.id ?? null);
    });
  }, []);

  // Fetch supplemental data whenever userId is available
  useEffect(() => {
    if (!userId) return;

    let cancelled = false;

    const fetchAll = async () => {
      try {
        // 1. Medications — consolidated view: medications + prescriptions + senior_medications
        const { data: medsData } = await supabase
          .from('active_medications_consolidated' as any)
          .select('id, medication_name, medication_type, start_date, end_date, status, source_table')
          .eq('user_id', userId)
          .limit(100);

        if (!cancelled) {
          // Deduplicate by medication_name (case-insensitive), keep most recent start_date
          const rawMeds: MedicationRecord[] = (medsData ?? []).map((m: any) => ({
            id: m.id,
            name: m.medication_name,
            medication_type: m.medication_type ?? undefined,
            start_date: m.start_date ?? undefined,
            end_date: m.end_date ?? undefined,
            status: m.status,
          }));

          const dedupMap = new Map<string, MedicationRecord>();
          for (const med of rawMeds) {
            const key = (med.name ?? '').toLowerCase().trim();
            const existing = dedupMap.get(key);
            if (!existing) {
              dedupMap.set(key, med);
            } else {
              // Keep the record with the more recent start_date
              const existingDate = existing.start_date ? new Date(existing.start_date).getTime() : 0;
              const newDate = med.start_date ? new Date(med.start_date).getTime() : 0;
              if (newDate > existingDate) dedupMap.set(key, med);
            }
          }

          setMedications(Array.from(dedupMap.values()));
          setMedicationsLoaded(true);
        }

        // 2. Calibration history — last 5 records
        const { data: calData } = await supabase
          .from('acuvital_calibrations')
          .select('id, created_at, metric_type, calibration_type')
          .eq('user_id', userId)
          .order('created_at', { ascending: false })
          .limit(5);

        if (!cancelled) {
          setCalibrationHistory(
            (calData ?? []).map((c) => ({
              id: c.id,
              created_at: c.created_at ?? new Date().toISOString(),
              metric_type: c.metric_type,
              calibration_type: c.calibration_type,
            }))
          );
        }

        // 3. Trend history — last 10 readings per metric from acuvital_outputs
        const METRIC_MAP: Record<string, keyof TrendHistory> = {
          heart_rate: 'hrHistory',
          systolic_bp: 'systolicHistory',
          diastolic_bp: 'diastolicHistory',
          spo2: 'spO2History',
        };

        const { data: trendData } = await supabase
          .from('acuvital_outputs')
          .select('metric_type, value')
          .eq('user_id', userId)
          .in('metric_type', Object.keys(METRIC_MAP))
          .order('created_at', { ascending: false })
          .limit(40); // 4 metrics × 10 readings

        if (!cancelled && trendData) {
          const history: TrendHistory = {};
          const counts: Record<string, number> = {};
          for (const row of trendData) {
            const key = METRIC_MAP[row.metric_type];
            if (!key) continue;
            if (!counts[key]) counts[key] = 0;
            if (counts[key] >= 10) continue;
            if (!history[key]) history[key] = [];
            if (row.value !== null) {
              (history[key] as number[]).push(row.value);
              counts[key]++;
            }
          }
          setTrendHistory(history);
        }

        if (!cancelled) setSupplementalReady(true);
      } catch (err) {
        console.error('[useClinicalOversightInput] Supplemental fetch error:', err);
        if (!cancelled) {
          setMedicationsLoaded(true); // graceful fallback
          setSupplementalReady(true);
        }
      }
    };

    fetchAll();
    return () => { cancelled = true; };
  }, [userId]);

  // Assemble ValidationInput when scan + supplemental data are both ready
  const dataReady = !!latestScan && supplementalReady && medicationsLoaded && !!userId;

  // Compute personalized envelopes from medication + trend context
  const validationInput: ValidationInput | null = (() => {
    if (!dataReady || !latestScan || !userId) return null;

    const profile = derivePatientProfile(trendHistory);
    const physioTrace = derivePhysioTraceState(trendHistory);
    const estimates: AcuVitalEstimates = {
      heartRate: latestScan.vitals.heartRate ?? undefined,
      systolicBP: latestScan.vitals.systolicBp ?? undefined,
      diastolicBP: latestScan.vitals.diastolicBp ?? undefined,
      spO2: latestScan.vitals.spo2 ?? undefined,
      respiratoryRate: latestScan.vitals.respiratoryRate ?? undefined,
    };

    // Compute personalized envelopes
    const envelopes = computePersonalizedEnvelopes(medications, trendHistory, profile, estimates);

    return {
      userId,
      scanId: latestScan.scanId,
      signalQualityScore: latestScan.signalQualityScore,
      acuVitalEstimates: estimates,
      medications,
      medicationsLoaded,
      calibrationHistory,
      trendHistory,
      patientProfile: profile,
      physioTraceState: physioTrace,
      personalizedEnvelopes: envelopes,
    };
  })();

  return { validationInput, dataReady, latestScan, medications, calibrationHistory };
}

// ─── Personalized Envelope Computation ────────────────────────────────────────

function computePersonalizedEnvelopes(
  medications: MedicationRecord[],
  trendHistory: TrendHistory,
  profile: PatientProfile,
  estimates: AcuVitalEstimates
): PersonalizedEnvelopes {
  const activeMeds = medications.filter((m) => {
    if (m.status?.toLowerCase() === 'discontinued') return false;
    if (m.end_date && new Date(m.end_date) < new Date()) return false;
    return true;
  });

  const classified = classifyMedications(activeMeds);

  // Medication-widened envelopes: 2.5 SD when CV-relevant meds present
  const hasBetaBlocker = hasDrugClass(classified, 'beta_blocker');
  const hasCCB = hasDrugClass(classified, 'calcium_channel_blocker');
  const hasAntiHT = hasDrugClass(classified, 'ace_inhibitor') || hasDrugClass(classified, 'arb')
    || hasDrugClass(classified, 'diuretic') || hasDrugClass(classified, 'vasodilator')
    || hasDrugClass(classified, 'alpha_blocker');

  let hrMultiplier = 2;
  let bpMultiplier = 2;

  if (hasBetaBlocker || hasCCB) hrMultiplier = 2.5;
  if (hasAntiHT || hasBetaBlocker) bpMultiplier = 2.5;

  // Adaptation-aware shifts: if Adapting phase, shift center toward trend
  let hrBaselineShift = 0;
  let systolicBaselineShift = 0;

  const phase = classifyPhysiologicalPhase(trendHistory, profile, estimates);
  if (phase.phase === 'Adapting') {
    const hrHist = trendHistory.hrHistory ?? [];
    if (hrHist.length >= 3) {
      const recentDelta = hrHist[hrHist.length - 1] - hrHist[0];
      hrBaselineShift = recentDelta * 0.3; // shift 30% toward trend direction
    }
    const sysHist = trendHistory.systolicHistory ?? [];
    if (sysHist.length >= 3) {
      const recentDelta = sysHist[sysHist.length - 1] - sysHist[0];
      systolicBaselineShift = recentDelta * 0.3;
    }
  }

  return {
    hrMultiplier,
    bpMultiplier,
    spO2Multiplier: 2, // SpO2 not affected by typical CV meds
    hrBaselineShift,
    systolicBaselineShift,
  };
}
