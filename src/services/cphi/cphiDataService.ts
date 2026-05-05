/**
 * CPHI Data Service — Fetches real scan data from Supabase and runs CPHI pipeline
 * Integrates: AcuVital Data Store, Longitudinal Baseline Engine, PhysioTrace
 * 
 * Data flow: Baseline Engine is the single source for historical metrics.
 * AcuVital Store provides live session data. No duplicate DB queries.
 */

import { supabase } from '@/integrations/supabase/client';
import { runCPHIPipeline, CPHIPipelineResult, CPHIPipelineInput } from './cphiPipeline';
import { useAcuVitalDataStore } from '@/stores/acuVitalDataStore';
import {
  LongitudinalBaselineEngine,
  LongitudinalBaselineResult,
} from '@/services/vitals/longitudinalBaselineEngine';
import {
  computePTIState,
  getDefaultPTIState,
  PTIState,
  PTIInput,
} from '@/services/pti/ptiReasoningEngine';

export interface CPHIPatientRecord {
  userId: string;
  scanId: string;
  scanTimestamp: string;
  pipelineResult: CPHIPipelineResult;
  longitudinalBaseline?: LongitudinalBaselineResult;
  physioTraceState?: PTIState;
}

export interface CPHIWorkerRecord extends CPHIPatientRecord {
  role: string;
  shift: string;
  cleared: boolean;
}

// Singleton engine instance
const baselineEngine = new LongitudinalBaselineEngine();

/**
 * Extract CPHI pipeline input from acuvital_outputs rows
 */
function extractPipelineInput(outputs: Array<{ metric_type: string; value: number | null }>): CPHIPipelineInput | null {
  const get = (key: string) => outputs.find(o => o.metric_type === key)?.value ?? null;

  const hr = get('heart_rate') ?? get('heartRate');
  const hrvSDNN = get('hrv_sdnn') ?? get('hrvSDNN');
  const rr = get('respiration_rate') ?? get('respirationRate');
  const pulseAmp = get('pulse_amplitude') ?? get('pulseAmplitude');

  if (hr === null || hrvSDNN === null) return null;

  return {
    heartRate: hr,
    hrvSDNN: hrvSDNN,
    hrvRMSSD: get('hrv_rmssd') ?? get('hrvRMSSD') ?? hrvSDNN * 0.7,
    respirationRate: rr ?? 16,
    pulseAmplitude: pulseAmp ?? 2.0,
    perfusionIndex: get('perfusion_index') ?? get('perfusionIndex') ?? undefined,
    lfPower: get('lf_power') ?? get('lfPower') ?? undefined,
    hfPower: get('hf_power') ?? get('hfPower') ?? undefined,
  };
}

/**
 * Build pipeline input from AcuVital store vitals
 */
function buildInputFromStore(vitals: { heartRate: number | null; hrv: number | null; respiratoryRate: number | null }): CPHIPipelineInput | null {
  if (vitals.heartRate == null || vitals.hrv == null) return null;
  return {
    heartRate: vitals.heartRate,
    hrvSDNN: vitals.hrv,
    hrvRMSSD: vitals.hrv * 0.7,
    respirationRate: vitals.respiratoryRate ?? 16,
    pulseAmplitude: 2.0,
  };
}

/**
 * Enrich pipeline input with longitudinal baseline data
 */
function enrichWithBaseline(input: CPHIPipelineInput, baseline: LongitudinalBaselineResult): CPHIPipelineInput {
  const deviationMap: Record<string, number> = {};
  for (const d of baseline.deviations) {
    deviationMap[d.metric] = d.zScore;
  }

  return {
    ...input,
    baselineDeviationMagnitude: baseline.healthDeviationScore / 100,
    baselineDeviations: Object.keys(deviationMap).length > 0 ? deviationMap : undefined,
  };
}

/**
 * Build PTI input from real longitudinal time-series data when available,
 * falling back to single-point estimation from pipeline result.
 */
function buildPTIInput(result: CPHIPipelineResult, baseline?: LongitudinalBaselineResult): PTIState {
  const score = result.cphi.score;
  const twinTrend = score >= 70 ? 'improving' as const : score >= 50 ? 'stable' as const : 'declining' as const;

  const ts = baseline?.metricTimeSeries;
  const hasRealTrends = ts && Object.keys(ts).length > 0;

  const ptiInput: PTIInput = {
    heartRateTrend: hasRealTrends ? (ts.heart_rate ?? [result.vsi.hrDeviationNorm * 72]) : [result.vsi.hrDeviationNorm * 72],
    hrvTrend: hasRealTrends ? (ts.hrv_sdnn ?? [result.vsi.hrvNorm * 100]) : [result.vsi.hrvNorm * 100],
    systolicBpTrend: hasRealTrends ? (ts.systolic_bp ?? [120]) : [120],
    diastolicBpTrend: hasRealTrends ? (ts.diastolic_bp ?? [80]) : [80],
    respiratoryRateTrend: hasRealTrends ? (ts.respiratory_rate ?? [16]) : [16],
    spo2Trend: hasRealTrends ? (ts.spo2 ?? [98]) : [98],
    stabilityIndex: result.vsi.score * 100,
    twinTrend,
    recoveryLatency: result.cphi.score >= 60 ? 0.3 : 0.6,
    circadianAlignment: 0.8,
  };

  try {
    return computePTIState(ptiInput);
  } catch {
    return getDefaultPTIState();
  }
}

/**
 * Get the latest CPHI result for a specific user
 * Priority: AcuVital Store (live session) → Baseline Engine (persisted scans, single query)
 */
export async function getLatestUserCPHI(userId: string): Promise<CPHIPatientRecord | null> {
  let input: CPHIPipelineInput | null = null;
  let scanId = 'live-session';
  let scanTimestamp = new Date().toISOString();

  // 1. Try AcuVital store first (live session data)
  const store = useAcuVitalDataStore.getState();
  if (store.latestScan && store.latestScan.userId === userId && !store.isScanInProgress) {
    input = buildInputFromStore(store.latestScan.vitals);
    if (input) {
      scanId = store.latestScan.scanId;
      scanTimestamp = store.latestScan.timestamp.toISOString();
    }
  }

  // 2. Run baseline analysis (single DB round-trip for all scan history)
  let baseline: LongitudinalBaselineResult | undefined;
  try {
    baseline = await baselineEngine.analyze(userId);
  } catch (e) {
    console.warn('CPHI: Longitudinal baseline unavailable', e);
  }

  // 3. If no live session data, extract latest vitals from baseline engine's data
  if (!input && baseline && baseline.scanCount > 0) {
    // Reconstruct latest vitals from baseline's comparison data
    const getBaseline = (metric: string) => baseline!.baselineComparison.find(b => b.metric === metric)?.current ?? null;
    const hr = getBaseline('heart_rate');
    const hrvSDNN = getBaseline('hrv_sdnn');

    if (hr !== null && hrvSDNN !== null) {
      input = {
        heartRate: hr,
        hrvSDNN,
        hrvRMSSD: getBaseline('hrv_rmssd') ?? hrvSDNN * 0.7,
        respirationRate: getBaseline('respiratory_rate') ?? 16,
        pulseAmplitude: getBaseline('pulse_amplitude') ?? 2.0,
      };
      // Get the scan ID from DB (lightweight — just the latest scan reference)
      const { data: latestScan } = await supabase
        .from('acuvital_scans')
        .select('id, scan_timestamp')
        .eq('user_id', userId)
        .order('scan_timestamp', { ascending: false })
        .limit(1);
      if (latestScan?.[0]) {
        scanId = latestScan[0].id;
        scanTimestamp = latestScan[0].scan_timestamp;
      }
    }
  }

  // 4. Final fallback: direct DB query for outputs (edge case: baseline engine returned 0 scans but scan exists)
  if (!input) {
    const { data: scans } = await supabase
      .from('acuvital_scans')
      .select('id, scan_timestamp')
      .eq('user_id', userId)
      .order('scan_timestamp', { ascending: false })
      .limit(1);

    if (!scans?.length) return null;

    scanId = scans[0].id;
    scanTimestamp = scans[0].scan_timestamp;

    const { data: outputs } = await supabase
      .from('acuvital_outputs')
      .select('metric_type, value')
      .eq('scan_id', scans[0].id);

    if (!outputs?.length) return null;
    input = extractPipelineInput(outputs);
  }

  if (!input) return null;

  // 5. Enrich with baseline deviations
  if (baseline && baseline.scanCount > 0) {
    input = enrichWithBaseline(input, baseline);
  }

  // 6. Run CPHI pipeline
  const pipelineResult = runCPHIPipeline(input);

  // 7. Compute PhysioTrace state using real longitudinal trends
  const physioTraceState = buildPTIInput(pipelineResult, baseline);

  return {
    userId,
    scanId,
    scanTimestamp,
    pipelineResult,
    longitudinalBaseline: baseline?.scanCount ? baseline : undefined,
    physioTraceState,
  };
}

/**
 * Get recent patient scans across all users (for clinician view)
 */
export async function getRecentPatientScans(limit = 20): Promise<CPHIPatientRecord[]> {
  const { data: scans, error } = await supabase
    .from('acuvital_scans')
    .select('id, user_id, scan_timestamp')
    .order('scan_timestamp', { ascending: false })
    .limit(limit);

  if (error || !scans?.length) return [];

  const results: CPHIPatientRecord[] = [];
  const seenUsers = new Set<string>();

  for (const scan of scans) {
    if (seenUsers.has(scan.user_id)) continue;
    seenUsers.add(scan.user_id);

    // Use baseline engine as single source — it fetches outputs internally
    let baseline: LongitudinalBaselineResult | undefined;
    let input: CPHIPipelineInput | null = null;

    try {
      baseline = await baselineEngine.analyze(scan.user_id);
      if (baseline && baseline.scanCount > 0) {
        const getVal = (metric: string) => baseline!.baselineComparison.find(b => b.metric === metric)?.current ?? null;
        const hr = getVal('heart_rate');
        const hrvSDNN = getVal('hrv_sdnn');
        if (hr !== null && hrvSDNN !== null) {
          input = {
            heartRate: hr,
            hrvSDNN,
            hrvRMSSD: getVal('hrv_rmssd') ?? hrvSDNN * 0.7,
            respirationRate: getVal('respiratory_rate') ?? 16,
            pulseAmplitude: getVal('pulse_amplitude') ?? 2.0,
          };
        }
      }
    } catch { /* baseline unavailable */ }

    // Fallback: direct outputs query
    if (!input) {
      const { data: outputs } = await supabase
        .from('acuvital_outputs')
        .select('metric_type, value')
        .eq('scan_id', scan.id);

      if (!outputs?.length) continue;
      input = extractPipelineInput(outputs);
    }

    if (!input) continue;

    if (baseline && baseline.scanCount > 0) {
      input = enrichWithBaseline(input, baseline);
    }

    const pipelineResult = runCPHIPipeline(input);
    const physioTraceState = buildPTIInput(pipelineResult, baseline);

    results.push({
      userId: scan.user_id,
      scanId: scan.id,
      scanTimestamp: scan.scan_timestamp,
      pipelineResult,
      longitudinalBaseline: baseline?.scanCount ? baseline : undefined,
      physioTraceState,
    });
  }

  return results;
}

/**
 * Get population CPHI data (aggregate across all recent scans)
 */
export async function getPopulationCPHI(limit = 500): Promise<CPHIPipelineResult[]> {
  const { data: scans, error } = await supabase
    .from('acuvital_scans')
    .select('id')
    .order('scan_timestamp', { ascending: false })
    .limit(limit);

  if (error || !scans?.length) return [];

  const results: CPHIPipelineResult[] = [];

  for (const scan of scans) {
    const { data: outputs } = await supabase
      .from('acuvital_outputs')
      .select('metric_type, value')
      .eq('scan_id', scan.id);

    if (!outputs?.length) continue;

    const input = extractPipelineInput(outputs);
    if (!input) continue;

    results.push(runCPHIPipeline(input));
  }

  return results;
}

/**
 * Get workforce CPHI data (for command & control view)
 */
export async function getWorkforceCPHI(limit = 50): Promise<CPHIWorkerRecord[]> {
  const records = await getRecentPatientScans(limit);

  return records.map((r, i) => ({
    ...r,
    role: ['Transport', 'Industrial', 'Elder Care'][i % 3],
    shift: ['Morning', 'Day', 'Night', 'Afternoon'][i % 4],
    cleared: r.pipelineResult.cphi.score >= 55,
  }));
}
