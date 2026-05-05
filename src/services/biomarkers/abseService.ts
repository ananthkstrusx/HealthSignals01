/**
 * ABSE (Adaptive Biomarker Stabilization Engine) Service
 * Updated for v2 schema - legacy tables removed
 * Provides stub implementations for backwards compatibility
 */

import { supabase } from '@/integrations/supabase/client';

// Types
export interface ABSEReading {
  userId: string;
  heartRate: number | null;
  hrv: number | null;
  spo2: number | null;
  respiratoryRate: number | null;
  systolicBP: number | null;
  diastolicBP: number | null;
  hemoglobin: number | null;
  glucose: number | null;
  confidence: number;
}

export interface ABSEBaseline {
  heartRate: number | null;
  hrv: number | null;
  spo2: number | null;
  respiratoryRate: number | null;
  systolicBP: number | null;
  diastolicBP: number | null;
  hemoglobin: number | null;
  glucose: number | null;
}

export interface StabilizedReading {
  id: string;
  scanDate: string;
  stabilityScore: number;
  vitals: ABSEReading;
}

// Extended ABSE result with scores structure expected by scan logic
// Validation ranges for physiologically valid values
const VALIDATION_RANGES: Record<string, { min: number; max: number }> = {
  heart_rate: { min: 40, max: 200 },
  hrv: { min: 5, max: 300 },
  spo2: { min: 70, max: 100 },
  respiratory_rate: { min: 8, max: 40 },
  systolic_bp: { min: 70, max: 220 },
  diastolic_bp: { min: 40, max: 140 },
  hemoglobin: { min: 5, max: 20 },
  glucose: { min: 40, max: 400 },
};

// v8.5.0: Only reject zeros (suppression signals), not valid physiological values
function isValidValue(type: string, value: number | null | undefined): boolean {
  if (value === null || value === undefined || isNaN(value)) return false;
  
  // v8.5.0: Only reject zeros as suppression signals
  if (value === 0 && type !== 'spo2') return false;
  
  const range = VALIDATION_RANGES[type];
  if (!range) return value > 0;
  return value >= range.min && value <= range.max;
}

export interface ABSEStabilizationResult {
  id: string;
  scanDate: string;
  scores: {
    overall_quality_score: number;
    stability_score: number;
    coherence_score: number;
    confidence_score: number;
    environment_score: number;
  };
  stabilized_values: {
    hemoglobin: number | null;
    hba1c: number | null;
    cholesterol: number | null;
    blood_glucose: number | null;
    vitals: {
      heart_rate: number;
      systolic_bp: number;
      diastolic_bp: number;
      spo2: number;
    };
  };
  coherence_violations: string[];
  corrections_applied: string[];
}

export interface DeviceCalibration {
  deviceId: string;
  deviceModel: string;
  calibrationCoefficients: Record<string, number>;
}

// Generate stable device ID
function generateDeviceId(): string {
  const cached = localStorage.getItem('abse_device_id');
  if (cached) return cached;
  
  const newId = `device_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  localStorage.setItem('abse_device_id', newId);
  return newId;
}

// Detect device info
function detectDeviceInfo(): { model: string; manufacturer: string; os_version: string } {
  const ua = navigator.userAgent;
  let model = 'Unknown';
  let manufacturer = 'Unknown';
  let os_version = 'Unknown';
  
  if (/iPhone/.test(ua)) {
    manufacturer = 'Apple';
    model = 'iPhone';
    const match = ua.match(/iPhone OS (\d+_\d+)/);
    if (match) os_version = match[1].replace('_', '.');
  } else if (/Android/.test(ua)) {
    manufacturer = 'Android';
    const match = ua.match(/Android\s([\d.]+)/);
    if (match) os_version = match[1];
  }
  
  return { model, manufacturer, os_version };
}

/**
 * Calculate stability score for readings
 */
function calculateStabilityScore(reading: ABSEReading, baseline: ABSEBaseline | null): number {
  if (!baseline) return 0.5;
  
  let score = 1.0;
  let comparisons = 0;
  
  // Compare each metric to baseline if both exist
  if (reading.heartRate !== null && baseline.heartRate !== null) {
    const hrDiff = Math.abs(reading.heartRate - baseline.heartRate) / baseline.heartRate;
    score *= Math.max(0, 1 - hrDiff * 2);
    comparisons++;
  }
  
  if (reading.spo2 !== null && baseline.spo2 !== null) {
    const spo2Diff = Math.abs(reading.spo2 - baseline.spo2) / baseline.spo2;
    score *= Math.max(0, 1 - spo2Diff * 5);
    comparisons++;
  }
  
  if (reading.hrv !== null && baseline.hrv !== null) {
    const hrvDiff = Math.abs(reading.hrv - baseline.hrv) / baseline.hrv;
    score *= Math.max(0, 1 - hrvDiff * 2);
    comparisons++;
  }
  
  return comparisons > 0 ? score : 0.5;
}

/**
 * Stabilize biomarker readings using ABSE algorithm
 * Now stores to v2 schema tables
 */
export async function stabilizeBiomarkers(
  userId: string,
  reading: ABSEReading
): Promise<ABSEStabilizationResult | null> {
  try {
    // Get existing baseline from v2 calibration table
    const baseline = await getUserBaseline(userId);
    
    // Calculate stability score
    const stabilityScore = calculateStabilityScore(reading, baseline);
    
    // Store stabilized reading in AcuVital schema (purged from vitalfusion_v2_*)
    // v8.3.0: Clamp signal_quality_score to 0-99.9 to prevent constraint violations at boundary
    const clampedQualityScore = Math.min(99.9, Math.max(0, reading.confidence * 100));
    
    const { data: scan, error: scanError } = await supabase
      .from('acuvital_scans')
      .insert({
        user_id: userId,
        scan_timestamp: new Date().toISOString(),
        signal_quality_score: clampedQualityScore,
        convergence_status: stabilityScore > 0.7 ? 'converged' : 'converging',
        sqi_threshold_passed: true,
      })
      .select('id, created_at')
      .single();
    
    if (scanError || !scan) {
      console.error('[ABSE] Failed to create scan:', scanError);
      return null;
    }
    
    // Store individual metrics as outputs with domain - VALIDATE before saving
    // Use 'domain' field for AcuVital schema: 'vitals' | 'metabolic'
    const outputs: Array<{ scan_id: string; user_id: string; domain: string; metric_type: string; value: number; confidence_score: number; display_eligibility: string }> = [];
    if (isValidValue('heart_rate', reading.heartRate)) outputs.push({ scan_id: scan.id, user_id: userId, domain: 'vitals', metric_type: 'heart_rate', value: reading.heartRate!, confidence_score: reading.confidence, display_eligibility: 'numeric' });
    if (isValidValue('hrv', reading.hrv)) outputs.push({ scan_id: scan.id, user_id: userId, domain: 'vitals', metric_type: 'hrv', value: reading.hrv!, confidence_score: reading.confidence, display_eligibility: 'numeric' });
    if (isValidValue('spo2', reading.spo2)) outputs.push({ scan_id: scan.id, user_id: userId, domain: 'vitals', metric_type: 'spo2', value: reading.spo2!, confidence_score: reading.confidence, display_eligibility: 'numeric' });
    if (isValidValue('respiratory_rate', reading.respiratoryRate)) outputs.push({ scan_id: scan.id, user_id: userId, domain: 'vitals', metric_type: 'respiratory_rate', value: reading.respiratoryRate!, confidence_score: reading.confidence, display_eligibility: 'numeric' });
    if (isValidValue('systolic_bp', reading.systolicBP)) outputs.push({ scan_id: scan.id, user_id: userId, domain: 'vitals', metric_type: 'systolic_bp', value: reading.systolicBP!, confidence_score: reading.confidence, display_eligibility: 'numeric' });
    if (isValidValue('diastolic_bp', reading.diastolicBP)) outputs.push({ scan_id: scan.id, user_id: userId, domain: 'vitals', metric_type: 'diastolic_bp', value: reading.diastolicBP!, confidence_score: reading.confidence, display_eligibility: 'numeric' });
    if (isValidValue('hemoglobin', reading.hemoglobin)) outputs.push({ scan_id: scan.id, user_id: userId, domain: 'metabolic', metric_type: 'hemoglobin', value: reading.hemoglobin!, confidence_score: reading.confidence, display_eligibility: 'trend_only' });
    if (isValidValue('glucose', reading.glucose)) outputs.push({ scan_id: scan.id, user_id: userId, domain: 'metabolic', metric_type: 'glucose', value: reading.glucose!, confidence_score: reading.confidence, display_eligibility: 'trend_only' });
    
    if (outputs.length > 0) {
      await supabase.from('acuvital_outputs').insert(outputs);
      console.log('📊 [ABSE] Stored to acuvital_outputs:', outputs.length, 'metrics');
    }
    
    // Update baseline if stability is high
    if (stabilityScore > 0.8 && reading.confidence > 0.7) {
      await updateBaseline(userId, reading);
    }
    
    // Return extended result with scores structure
    return {
      id: scan.id,
      scanDate: scan.created_at,
      scores: {
        overall_quality_score: stabilityScore,
        stability_score: stabilityScore,
        coherence_score: reading.confidence,
        confidence_score: reading.confidence,
        environment_score: reading.confidence * 0.9,
      },
      stabilized_values: {
        hemoglobin: reading.hemoglobin,
        hba1c: null, // Not directly measured
        cholesterol: null, // Not directly measured
        blood_glucose: reading.glucose,
        vitals: {
          heart_rate: reading.heartRate ?? 0,
          systolic_bp: reading.systolicBP ?? 0,
          diastolic_bp: reading.diastolicBP ?? 0,
          spo2: reading.spo2 ?? 0,
        },
      },
      coherence_violations: [],
      corrections_applied: [],
    };
  } catch (error) {
    console.error('[ABSE] Stabilization failed:', error);
    return null;
  }
}

/**
 * Fetches the user's personal baseline data from v2 calibration
 */
export async function getUserBaseline(userId: string): Promise<ABSEBaseline | null> {
  try {
    // Fetch from acuvital_unified_anchors instead of vitalfusion_v2_calibration
    const { data, error } = await supabase
      .from('acuvital_unified_anchors')
      .select('metric_type, anchor_value')
      .eq('user_id', userId)
      .eq('is_active', true);
    
    if (error || !data || data.length === 0) {
      return null;
    }
    
    const baseline: ABSEBaseline = {
      heartRate: null,
      hrv: null,
      spo2: null,
      respiratoryRate: null,
      systolicBP: null,
      diastolicBP: null,
      hemoglobin: null,
      glucose: null,
    };
    
    // Map anchor values to baseline
    for (const anchor of data) {
      const type = anchor.metric_type?.toLowerCase();
      const value = anchor.anchor_value;
      if (type === 'heart_rate' || type === 'hr') baseline.heartRate = value;
      if (type === 'hrv' || type === 'hrv_sdnn') baseline.hrv = value;
      if (type === 'spo2') baseline.spo2 = value;
      if (type === 'respiratory_rate' || type === 'rr') baseline.respiratoryRate = value;
      if (type === 'systolic_bp' || type === 'systolic') baseline.systolicBP = value;
      if (type === 'diastolic_bp' || type === 'diastolic') baseline.diastolicBP = value;
      if (type === 'hemoglobin' || type === 'hb') baseline.hemoglobin = value;
      if (type === 'glucose') baseline.glucose = value;
    }
    
    return baseline;
  } catch (error) {
    console.error('[ABSE] Failed to fetch baseline:', error);
    return null;
  }
}

/**
 * Update user's baseline in v2 calibration table
 */
async function updateBaseline(userId: string, reading: ABSEReading): Promise<void> {
  try {
    // Insert individual anchors into acuvital_unified_anchors
    const anchors: Array<{
      user_id: string;
      metric_type: string;
      metric_category: string;
      anchor_value: number;
      anchor_unit: string;
      source_type: string;
      source_table: string;
      source_date: string;
    }> = [];
    
    const now = new Date().toISOString();
    const addAnchor = (type: string, category: string, value: number | null, unit: string) => {
      if (value !== null && value > 0) {
        anchors.push({
          user_id: userId,
          metric_type: type,
          metric_category: category,
          anchor_value: value,
          anchor_unit: unit,
          source_type: 'PASSIVE_LEARNING',
          source_table: 'abse_baseline',
          source_date: now,
        });
      }
    };
    
    addAnchor('heart_rate', 'vital', reading.heartRate, 'bpm');
    addAnchor('hrv', 'vital', reading.hrv, 'ms');
    addAnchor('spo2', 'vital', reading.spo2, '%');
    addAnchor('respiratory_rate', 'vital', reading.respiratoryRate, 'brpm');
    addAnchor('systolic_bp', 'vital', reading.systolicBP, 'mmHg');
    addAnchor('diastolic_bp', 'vital', reading.diastolicBP, 'mmHg');
    addAnchor('hemoglobin', 'metabolic', reading.hemoglobin, 'g/dL');
    addAnchor('glucose', 'metabolic', reading.glucose, 'mg/dL');
    
    if (anchors.length > 0) {
      // Upsert each anchor (update if exists, insert if not)
      for (const anchor of anchors) {
        await supabase
          .from('acuvital_unified_anchors')
          .upsert(anchor, { onConflict: 'user_id,metric_type,source_type' });
      }
    }
  } catch (error) {
    console.error('[ABSE] Failed to update baseline:', error);
  }
}

/**
 * Fetches historical stabilized readings for a user from v2 schema
 */
export async function getStabilizedHistory(userId: string, limit = 30): Promise<StabilizedReading[]> {
  try {
    // Query from acuvital_scans instead of vitalfusion_v2_scans
    const { data: scans, error } = await supabase
      .from('acuvital_scans')
      .select('id, created_at, signal_quality_score')
      .eq('user_id', userId)
      .order('created_at', { ascending: false })
      .limit(limit);
    
    if (error || !scans) {
      return [];
    }
    
    // Fetch outputs for these scans from acuvital_outputs
    const scanIds = scans.map(s => s.id);
    const { data: outputs } = await supabase
      .from('acuvital_outputs')
      .select('scan_id, metric_type, value, confidence_score')
      .in('scan_id', scanIds);
    
    // Group outputs by scan
    const outputsByScan = new Map<string, any[]>();
    (outputs || []).forEach((o: any) => {
      const existing = outputsByScan.get(o.scan_id) || [];
      existing.push(o);
      outputsByScan.set(o.scan_id, existing);
    });
    
    return scans.map(scan => {
      const scanOutputs = outputsByScan.get(scan.id) || [];
      const vitals: ABSEReading = {
        userId,
        heartRate: null,
        hrv: null,
        spo2: null,
        respiratoryRate: null,
        systolicBP: null,
        diastolicBP: null,
        hemoglobin: null,
        glucose: null,
        confidence: (scan.signal_quality_score || 50) / 100,
      };
      
      scanOutputs.forEach((o: any) => {
        switch (o.metric_type) {
          case 'heart_rate': vitals.heartRate = o.value; break;
          case 'hrv': vitals.hrv = o.value; break;
          case 'spo2': vitals.spo2 = o.value; break;
          case 'respiratory_rate': vitals.respiratoryRate = o.value; break;
          case 'systolic_bp': vitals.systolicBP = o.value; break;
          case 'diastolic_bp': vitals.diastolicBP = o.value; break;
          case 'hemoglobin': vitals.hemoglobin = o.value; break;
          case 'glucose': vitals.glucose = o.value; break;
        }
      });
      
      return {
        id: scan.id,
        scanDate: scan.created_at,
        stabilityScore: (scan.signal_quality_score || 50) / 100,
        vitals,
      };
    });
  } catch (error) {
    console.error('[ABSE] Failed to fetch history:', error);
    return [];
  }
}

/**
 * Fetches device calibration profile from v2 calibration
 */
export async function getDeviceCalibration(deviceId: string): Promise<DeviceCalibration | null> {
  try {
    // Query from acuvital_calibrations instead of vitalfusion_v2_calibration
    const { data } = await supabase
      .from('acuvital_calibrations')
      .select('*')
      .eq('calibration_type', 'device')
      .order('created_at', { ascending: false })
      .limit(1)
      .maybeSingle();
    
    if (!data) return null;
    
    return {
      deviceId,
      deviceModel: data.source || 'Unknown',
      calibrationCoefficients: {},
    };
  } catch (error) {
    console.error('[ABSE] Failed to fetch calibration:', error);
    return null;
  }
}

/**
 * Gets or creates a device calibration profile
 */
export async function ensureDeviceCalibration(): Promise<{ deviceId: string; profile: DeviceCalibration | null }> {
  const deviceId = generateDeviceId();
  const deviceInfo = detectDeviceInfo();
  
  let profile = await getDeviceCalibration(deviceId);
  
  if (!profile) {
    try {
      const user = await supabase.auth.getUser();
      if (user.data.user) {
        // Insert into acuvital_calibrations instead of vitalfusion_v2_calibration
        await supabase
          .from('acuvital_calibrations')
          .insert({
            user_id: user.data.user.id,
            calibration_type: 'device',
            metric_type: 'device_profile',
            source: `${deviceInfo.model}|${deviceInfo.manufacturer}|${deviceInfo.os_version}`,
          });
        
        profile = {
          deviceId,
          deviceModel: deviceInfo.model,
          calibrationCoefficients: {},
        };
      }
    } catch (error) {
      console.error('[ABSE] Failed to create calibration:', error);
    }
  }
  
  return { deviceId, profile };
}

/**
 * Calculates the stability trend over recent readings
 */
export async function calculateStabilityTrend(userId: string): Promise<{
  trend: 'improving' | 'stable' | 'declining';
  averageStability: number;
  readingsCount: number;
}> {
  const history = await getStabilizedHistory(userId, 10);
  
  if (history.length < 3) {
    return { trend: 'stable', averageStability: 0.5, readingsCount: history.length };
  }
  
  const stabilities = history.map(r => r.stabilityScore);
  const averageStability = stabilities.reduce((a, b) => a + b, 0) / stabilities.length;
  
  // Check trend using recent vs older readings
  const recentAvg = stabilities.slice(0, 3).reduce((a, b) => a + b, 0) / 3;
  const olderAvg = stabilities.slice(-3).reduce((a, b) => a + b, 0) / 3;
  
  const diff = recentAvg - olderAvg;
  let trend: 'improving' | 'stable' | 'declining' = 'stable';
  if (diff > 0.1) trend = 'improving';
  else if (diff < -0.1) trend = 'declining';
  
  return { trend, averageStability, readingsCount: history.length };
}
