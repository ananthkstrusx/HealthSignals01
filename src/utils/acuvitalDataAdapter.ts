/**
 * AcuVital Data Adapter
 * Provides utilities to fetch data from acuvital_scans/acuvital_outputs
 * and transform it to the legacy ai_biomarker_readings format.
 */

import { supabase } from '@/integrations/supabase/client';

export interface LegacyBiomarkerReading {
  id: string;
  user_id: string;
  scan_date: string;
  scan_type?: string;
  scan_duration?: number;
  vitals: Record<string, number | null>;
  biomarkers: Record<string, number | null>;
  risk_scores: Record<string, number | null>;
  confidence_score?: number;
  od_values?: Record<string, any>;
  notes?: string;
}

interface AcuVitalOutput {
  scan_id: string;
  metric_type: string;
  value: number | null;
  confidence_score: number | null;
  domain: string;
}

/**
 * Fetch latest reading for a user from acuvital tables
 */
export async function fetchLatestReading(userId: string): Promise<LegacyBiomarkerReading | null> {
  const { data: scan, error: scanError } = await supabase
    .from('acuvital_scans')
    .select('id, user_id, scan_timestamp, signal_quality_score, context_profile, scan_duration_seconds')
    .eq('user_id', userId)
    .order('scan_timestamp', { ascending: false })
    .limit(1)
    .maybeSingle();

  if (scanError || !scan) return null;

  const { data: outputs } = await supabase
    .from('acuvital_outputs')
    .select('scan_id, metric_type, value, confidence_score, domain')
    .eq('scan_id', scan.id)
    .eq('is_suppressed', false);

  return transformToLegacyFormat(scan, outputs || []);
}

/**
 * Fetch historical readings for a user from acuvital tables
 */
export async function fetchHistoricalReadings(
  userId: string, 
  limit: number = 10,
  fromDate?: Date
): Promise<LegacyBiomarkerReading[]> {
  let query = supabase
    .from('acuvital_scans')
    .select('id, user_id, scan_timestamp, signal_quality_score, context_profile, scan_duration_seconds')
    .eq('user_id', userId)
    .order('scan_timestamp', { ascending: false })
    .limit(limit);

  if (fromDate) {
    query = query.gte('scan_timestamp', fromDate.toISOString());
  }

  const { data: scans, error: scansError } = await query;

  if (scansError || !scans?.length) return [];

  const scanIds = scans.map(s => s.id);
  const { data: outputs } = await supabase
    .from('acuvital_outputs')
    .select('scan_id, metric_type, value, confidence_score, domain')
    .in('scan_id', scanIds)
    .eq('is_suppressed', false);

  // Group outputs by scan_id
  const outputsByScan = (outputs || []).reduce((acc, o) => {
    if (!acc[o.scan_id]) acc[o.scan_id] = [];
    acc[o.scan_id].push(o);
    return acc;
  }, {} as Record<string, AcuVitalOutput[]>);

  return scans.map(scan => transformToLegacyFormat(scan, outputsByScan[scan.id] || []));
}

/**
 * Transform acuvital data to legacy ai_biomarker_readings format
 */
function transformToLegacyFormat(
  scan: any,
  outputs: AcuVitalOutput[]
): LegacyBiomarkerReading {
  const getMetric = (type: string) => {
    const output = outputs.find(o => o.metric_type === type);
    return output?.value ?? null;
  };

  const vitals: Record<string, number | null> = {
    heart_rate: getMetric('heart_rate'),
    respiration_rate: getMetric('respiratory_rate'),
    oxygen_saturation: getMetric('spo2'),
    systolic_bp: getMetric('systolic_bp'),
    diastolic_bp: getMetric('diastolic_bp'),
    blood_pressure_systolic: getMetric('systolic_bp'),
    blood_pressure_diastolic: getMetric('diastolic_bp'),
    hrv: getMetric('hrv'),
    temperature: getMetric('temperature'),
  };

  const biomarkers: Record<string, number | null> = {
    hemoglobin: getMetric('hemoglobin'),
    hbA1c: getMetric('hba1c'),
    hba1c: getMetric('hba1c'),
    blood_glucose: getMetric('glucose'),
    glucose: getMetric('glucose'),
    total_cholesterol: getMetric('cholesterol'),
    cholesterol: getMetric('cholesterol'),
    bilirubin: getMetric('bilirubin'),
    hematocrit: getMetric('hematocrit'),
    stpi: getMetric('stpi'),
  };

  const riskScores: Record<string, number | null> = {
    cardiovascular_risk: getMetric('cardiovascular_risk'),
    cardiac_risk: getMetric('cardiac_risk'),
    diabetes_risk: getMetric('diabetes_risk'),
    metabolic_risk: getMetric('metabolic_risk'),
    overall_health_risk: getMetric('overall_risk'),
  };

  return {
    id: scan.id,
    user_id: scan.user_id,
    scan_date: scan.scan_timestamp,
    scan_type: 'acuvital_rppg',
    scan_duration: scan.scan_duration_seconds,
    vitals,
    biomarkers,
    risk_scores: riskScores,
    confidence_score: scan.signal_quality_score ? Math.round(scan.signal_quality_score * 100) : undefined,
    od_values: scan.context_profile?.od_values || {},
    notes: `AcuVital Scan - SQI: ${scan.signal_quality_score?.toFixed(2) || 'N/A'}`,
  };
}

/**
 * Fetch readings with time range filter
 */
export async function fetchReadingsInRange(
  userId: string,
  startDate: Date,
  endDate: Date = new Date()
): Promise<LegacyBiomarkerReading[]> {
  const { data: scans, error } = await supabase
    .from('acuvital_scans')
    .select('id, user_id, scan_timestamp, signal_quality_score, context_profile, scan_duration_seconds')
    .eq('user_id', userId)
    .gte('scan_timestamp', startDate.toISOString())
    .lte('scan_timestamp', endDate.toISOString())
    .order('scan_timestamp', { ascending: true });

  if (error || !scans?.length) return [];

  const scanIds = scans.map(s => s.id);
  const { data: outputs } = await supabase
    .from('acuvital_outputs')
    .select('scan_id, metric_type, value, confidence_score, domain')
    .in('scan_id', scanIds)
    .eq('is_suppressed', false);

  const outputsByScan = (outputs || []).reduce((acc, o) => {
    if (!acc[o.scan_id]) acc[o.scan_id] = [];
    acc[o.scan_id].push(o);
    return acc;
  }, {} as Record<string, AcuVitalOutput[]>);

  return scans.map(scan => transformToLegacyFormat(scan, outputsByScan[scan.id] || []));
}
