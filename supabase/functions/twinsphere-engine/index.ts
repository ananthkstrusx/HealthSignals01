import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

interface OrganSystem {
  name: string;
  score: number;
  parameters: Record<string, number | null>;
  status: 'healthy' | 'warning' | 'critical';
  dataSource: string;
  lastUpdated: string | null;
}

interface TwinSphereModel {
  cardiovascular: OrganSystem;
  respiratory: OrganSystem;
  metabolic: OrganSystem;
  neurological: OrganSystem;
  renal: OrganSystem;
  hepatic: OrganSystem;
}

interface HealthDataSources {
  vitalSigns: Record<string, any> | null;
  bloodWork: Record<string, any> | null;
  laboratoryResults: Map<string, { value: number; unit: string; date: string }>;
  clinicalLabBaseline: Map<string, { value: number; unit: string; date: string }>;
  bodyMeasurements: Record<string, any> | null;
  acuvital: Record<string, any> | null; // AcuVital One scan data (replaces vitalfusion)
  acuvitalOutputs: Array<{ metric_type: string; value: number | null; domain: string }> | null; // AcuVital outputs
  healthPrescreening: Record<string, any> | null;
  profile: { age: number; gender: string } | null;
}

// ============ CLINICAL SCORING ALGORITHMS ============

/**
 * Calculate eGFR using CKD-EPI 2021 formula (race-free)
 */
function calculateEGFR(creatinine: number, age: number, isFemale: boolean): number {
  if (!creatinine || creatinine <= 0 || !age || age <= 0) return 90; // Default normal
  
  const kappa = isFemale ? 0.7 : 0.9;
  const alpha = isFemale ? -0.241 : -0.302;
  const scr_kappa = creatinine / kappa;
  
  let egfr = 142 * 
    Math.pow(Math.min(scr_kappa, 1), alpha) * 
    Math.pow(Math.max(scr_kappa, 1), -1.200) * 
    Math.pow(0.9938, age);
  
  if (isFemale) egfr *= 1.012;
  
  return Math.round(egfr);
}

/**
 * Calculate Renal Health Score based on real clinical parameters
 * - eGFR: CKD staging is primary driver
 * - Creatinine: Secondary adjustment
 * - BUN: Tertiary adjustment
 */
function calculateRenalScore(creatinine: number | null, egfr: number | null, bun: number | null): { score: number; status: 'healthy' | 'warning' | 'critical' } {
  let score = 100;
  let status: 'healthy' | 'warning' | 'critical' = 'healthy';
  
  // eGFR-based scoring (CKD staging) - Primary driver
  if (egfr !== null) {
    if (egfr < 15) { score -= 50; status = 'critical'; }        // Stage 5
    else if (egfr < 30) { score -= 40; status = 'critical'; }   // Stage 4
    else if (egfr < 45) { score -= 30; status = 'warning'; }    // Stage 3b
    else if (egfr < 60) { score -= 20; status = 'warning'; }    // Stage 3a
    else if (egfr < 90) { score -= 8; }                          // Stage 2
    // Stage 1 (≥90): No deduction
  }
  
  // Creatinine adjustment (normal: M 0.7-1.3, F 0.6-1.1)
  if (creatinine !== null) {
    if (creatinine > 2.0) { score -= 15; if (status === 'healthy') status = 'warning'; }
    else if (creatinine > 1.5) { score -= 8; }
    else if (creatinine > 1.3) { score -= 3; }
  }
  
  // BUN adjustment (normal: 7-20 mg/dL)
  if (bun !== null) {
    if (bun > 40) { score -= 10; if (status === 'healthy') status = 'warning'; }
    else if (bun > 25) { score -= 5; }
  }
  
  return { score: Math.max(0, Math.min(100, score)), status };
}

/**
 * Calculate Hepatic Health Score based on real liver function tests
 * - ALT/AST: Primary enzymes for hepatocyte injury
 * - Bilirubin: Indicator of biliary/hepatic function
 * - Albumin: Synthetic function marker
 */
function calculateHepaticScore(alt: number | null, ast: number | null, bilirubin: number | null, albumin: number | null): { score: number; status: 'healthy' | 'warning' | 'critical' } {
  let score = 100;
  let status: 'healthy' | 'warning' | 'critical' = 'healthy';
  
  // ALT scoring (normal: ≤56 U/L, >3x = significant)
  if (alt !== null) {
    if (alt > 168) { score -= 25; status = 'critical'; }       // >3x ULN
    else if (alt > 112) { score -= 18; status = 'warning'; }   // >2x ULN
    else if (alt > 56) { score -= 10; }                         // >ULN
  }
  
  // AST scoring (normal: ≤40 U/L, >3x = significant)
  if (ast !== null) {
    if (ast > 120) { score -= 25; status = 'critical'; }       // >3x ULN
    else if (ast > 80) { score -= 18; status = 'warning'; }    // >2x ULN
    else if (ast > 40) { score -= 10; }                         // >ULN
  }
  
  // Bilirubin scoring (normal: 0.1-1.2 mg/dL)
  if (bilirubin !== null) {
    if (bilirubin > 3.0) { score -= 20; status = 'critical'; }
    else if (bilirubin > 2.0) { score -= 12; status = 'warning'; }
    else if (bilirubin > 1.2) { score -= 5; }
  }
  
  // Albumin scoring (normal: 3.5-5.0 g/dL, low = poor synthesis)
  if (albumin !== null) {
    if (albumin < 2.5) { score -= 20; status = 'critical'; }
    else if (albumin < 3.0) { score -= 12; status = 'warning'; }
    else if (albumin < 3.5) { score -= 5; }
  }
  
  return { score: Math.max(0, Math.min(100, score)), status };
}

/**
 * Calculate Metabolic Health Score based on glucose/lipid parameters
 * - HbA1c: Primary glycemic control marker
 * - Fasting Glucose: Secondary glycemic marker
 * - Cholesterol/Triglycerides: Lipid profile markers
 */
function calculateMetabolicScore(
  glucose: number | null, 
  hba1c: number | null, 
  cholesterol: number | null, 
  triglycerides: number | null,
  hdl: number | null,
  ldl: number | null
): { score: number; status: 'healthy' | 'warning' | 'critical' } {
  let score = 100;
  let status: 'healthy' | 'warning' | 'critical' = 'healthy';
  
  // HbA1c scoring (normal: <5.7%, prediabetic: 5.7-6.4%, diabetic: ≥6.5%)
  if (hba1c !== null) {
    if (hba1c >= 9.0) { score -= 30; status = 'critical'; }
    else if (hba1c >= 7.0) { score -= 20; status = 'warning'; }
    else if (hba1c >= 6.5) { score -= 15; status = 'warning'; }
    else if (hba1c >= 5.7) { score -= 8; }
  }
  
  // Fasting Glucose scoring (normal: <100, prediabetic: 100-125, diabetic: ≥126)
  if (glucose !== null) {
    if (glucose >= 200) { score -= 25; status = 'critical'; }
    else if (glucose >= 126) { score -= 15; status = 'warning'; }
    else if (glucose >= 100) { score -= 5; }
    else if (glucose < 70) { score -= 10; status = 'warning'; } // Hypoglycemia
  }
  
  // Total Cholesterol scoring (desirable: <200, borderline: 200-239, high: ≥240)
  if (cholesterol !== null) {
    if (cholesterol >= 280) { score -= 15; status = 'warning'; }
    else if (cholesterol >= 240) { score -= 10; }
    else if (cholesterol >= 200) { score -= 5; }
  }
  
  // Triglycerides scoring (normal: <150, borderline: 150-199, high: 200-499, very high: ≥500)
  if (triglycerides !== null) {
    if (triglycerides >= 500) { score -= 20; status = 'critical'; }
    else if (triglycerides >= 200) { score -= 12; status = 'warning'; }
    else if (triglycerides >= 150) { score -= 5; }
  }
  
  // HDL scoring (low: M<40/F<50, optimal: ≥60)
  if (hdl !== null) {
    if (hdl < 35) { score -= 10; status = 'warning'; }
    else if (hdl < 40) { score -= 5; }
    else if (hdl >= 60) { score += 3; } // Bonus for high HDL
  }
  
  // LDL scoring (optimal: <100, near optimal: 100-129, borderline: 130-159, high: ≥160)
  if (ldl !== null) {
    if (ldl >= 190) { score -= 15; status = 'warning'; }
    else if (ldl >= 160) { score -= 10; }
    else if (ldl >= 130) { score -= 5; }
  }
  
  return { score: Math.max(0, Math.min(100, score)), status };
}

/**
 * Calculate Cardiovascular Health Score based on vitals and HRV
 */
function calculateCardiovascularScore(
  heartRate: number | null,
  systolicBP: number | null,
  diastolicBP: number | null,
  hrv: number | null
): { score: number; status: 'healthy' | 'warning' | 'critical' } {
  let score = 100;
  let status: 'healthy' | 'warning' | 'critical' = 'healthy';
  
  // Heart Rate scoring (normal: 60-100 bpm)
  if (heartRate !== null) {
    if (heartRate > 120 || heartRate < 50) { score -= 15; status = 'warning'; }
    else if (heartRate > 100 || heartRate < 60) { score -= 5; }
  }
  
  // Blood Pressure scoring (JNC8 guidelines)
  if (systolicBP !== null && diastolicBP !== null) {
    // Stage 2 Hypertension: ≥140/≥90
    if (systolicBP >= 180 || diastolicBP >= 120) { 
      score -= 30; status = 'critical'; 
    } else if (systolicBP >= 140 || diastolicBP >= 90) { 
      score -= 18; status = 'warning'; 
    } else if (systolicBP >= 130 || diastolicBP >= 80) { 
      score -= 8; // Elevated
    }
    // Hypotension
    if (systolicBP < 90 || diastolicBP < 60) {
      score -= 10; status = 'warning';
    }
  }
  
  // HRV scoring (higher is generally better for adults)
  if (hrv !== null) {
    if (hrv < 20) { score -= 10; status = 'warning'; }
    else if (hrv < 30) { score -= 5; }
    else if (hrv > 60) { score += 3; } // Bonus for good HRV
  }
  
  return { score: Math.max(0, Math.min(100, score)), status };
}

/**
 * Calculate Respiratory Health Score based on SpO2 and respiratory rate
 */
function calculateRespiratoryScore(
  spo2: number | null,
  respiratoryRate: number | null,
  peakFlow: number | null
): { score: number; status: 'healthy' | 'warning' | 'critical' } {
  let score = 100;
  let status: 'healthy' | 'warning' | 'critical' = 'healthy';
  
  // SpO2 scoring (normal: ≥95%)
  if (spo2 !== null) {
    if (spo2 < 90) { score -= 35; status = 'critical'; }
    else if (spo2 < 92) { score -= 20; status = 'warning'; }
    else if (spo2 < 95) { score -= 10; }
  }
  
  // Respiratory Rate scoring (normal: 12-20 breaths/min)
  if (respiratoryRate !== null) {
    if (respiratoryRate > 30 || respiratoryRate < 8) { 
      score -= 20; status = 'critical'; 
    } else if (respiratoryRate > 24 || respiratoryRate < 10) { 
      score -= 10; status = 'warning'; 
    } else if (respiratoryRate > 20 || respiratoryRate < 12) { 
      score -= 5; 
    }
  }
  
  // Peak Flow scoring (% of predicted)
  if (peakFlow !== null) {
    const predictedPeakFlow = 500; // Approximate for adult
    const percentPredicted = (peakFlow / predictedPeakFlow) * 100;
    if (percentPredicted < 50) { score -= 20; status = 'critical'; }
    else if (percentPredicted < 80) { score -= 10; status = 'warning'; }
  }
  
  return { score: Math.max(0, Math.min(100, score)), status };
}

/**
 * Calculate Neurological Health Score based on stress, sleep, cognitive metrics
 */
function calculateNeurologicalScore(
  stressIndex: number | null,
  sleepQuality: number | null,
  cognitiveScore: number | null
): { score: number; status: 'healthy' | 'warning' | 'critical' } {
  let score = 100;
  let status: 'healthy' | 'warning' | 'critical' = 'healthy';
  
  // Stress Index scoring (0-100 scale, lower is better)
  if (stressIndex !== null) {
    if (stressIndex > 80) { score -= 20; status = 'warning'; }
    else if (stressIndex > 60) { score -= 10; }
    else if (stressIndex > 40) { score -= 5; }
  }
  
  // Sleep Quality scoring (0-100 scale, higher is better)
  if (sleepQuality !== null) {
    if (sleepQuality < 30) { score -= 20; status = 'warning'; }
    else if (sleepQuality < 50) { score -= 10; }
    else if (sleepQuality < 70) { score -= 5; }
  }
  
  // Cognitive Score scoring (0-100 scale, higher is better)
  if (cognitiveScore !== null) {
    if (cognitiveScore < 50) { score -= 20; status = 'warning'; }
    else if (cognitiveScore < 70) { score -= 10; }
    else if (cognitiveScore < 80) { score -= 5; }
  }
  
  return { score: Math.max(0, Math.min(100, score)), status };
}

// ============ DATA FETCHING FUNCTIONS ============

async function fetchAllHealthData(supabase: any, patientId: string): Promise<HealthDataSources> {
  console.log(`[TwinSphere] Fetching all health data for patient: ${patientId}`);
  
  // Parallel fetch all data sources including health_prescreening
  const [
    vitalSignsResult,
    bloodWorkResult,
    labResultsResult,
    clinicalBaselineResult,
    bodyMeasurementsResult,
    acuvitalResult,
    acuvitalOutputsResult,
    healthPrescreeningResult,
    profileResult
  ] = await Promise.all([
    // Latest vital signs from Health Data Management
    supabase
      .from("vital_signs")
      .select("*")
      .eq("user_id", patientId)
      .order("date", { ascending: false })
      .limit(1)
      .maybeSingle(),
    
    // Latest blood work from Health Data Management
    supabase
      .from("blood_work")
      .select("*")
      .eq("user_id", patientId)
      .order("date", { ascending: false })
      .limit(1)
      .maybeSingle(),
    
    // Laboratory results (EAV pattern) with test names
    supabase
      .from("laboratory_results")
      .select(`
        id,
        numeric_value,
        unit,
        test_date,
        laboratory_tests!inner (
          name
        )
      `)
      .eq("user_id", patientId)
      .not("numeric_value", "is", null)
      .order("test_date", { ascending: false })
      .limit(50),
    
    // Clinical lab baseline (EMR-verified values)
    supabase
      .from("clinical_lab_baseline")
      .select("*")
      .eq("user_id", patientId)
      .eq("is_valid", true)
      .order("test_date", { ascending: false }),
    
    // Latest body measurements
    supabase
      .from("body_measurements")
      .select("*")
      .eq("user_id", patientId)
      .order("date", { ascending: false })
      .limit(1)
      .maybeSingle(),
    
    // Latest AcuVital One scan results
    supabase
      .from("acuvital_scans")
      .select("*")
      .eq("user_id", patientId)
      .order("scan_timestamp", { ascending: false })
      .limit(1)
      .maybeSingle(),
    
    // AcuVital outputs for the latest scan
    supabase
      .from("acuvital_outputs")
      .select("metric_type, value, domain, confidence_score")
      .eq("user_id", patientId)
      .eq("is_suppressed", false)
      .order("created_at", { ascending: false })
      .limit(50),
    
    // NEW: Latest health prescreening data
    supabase
      .from("health_prescreening")
      .select("*")
      .eq("user_id", patientId)
      .order("screening_date", { ascending: false })
      .limit(1)
      .maybeSingle(),
    
    // Patient profile for age/gender
    supabase
      .from("profiles")
      .select("date_of_birth, gender")
      .eq("id", patientId)
      .maybeSingle()
  ]);
  
  // Process laboratory results into a map (test name -> value)
  const laboratoryResults = new Map<string, { value: number; unit: string; date: string }>();
  if (labResultsResult.data) {
    const seenTests = new Set<string>();
    for (const row of labResultsResult.data) {
      const testName = (row.laboratory_tests as any)?.name;
      if (!testName || seenTests.has(testName)) continue;
      seenTests.add(testName);
      laboratoryResults.set(testName, {
        value: Number(row.numeric_value),
        unit: row.unit || '',
        date: row.test_date
      });
    }
  }
  
  // Process clinical lab baseline into a map (parameter -> value)
  const clinicalLabBaseline = new Map<string, { value: number; unit: string; date: string }>();
  if (clinicalBaselineResult.data) {
    const seenParams = new Set<string>();
    for (const row of clinicalBaselineResult.data) {
      if (!row.parameter || seenParams.has(row.parameter)) continue;
      seenParams.add(row.parameter);
      clinicalLabBaseline.set(row.parameter, {
        value: Number(row.value),
        unit: row.unit || '',
        date: row.test_date
      });
    }
  }
  
  // Calculate age from date of birth
  let profile: { age: number; gender: string } | null = null;
  if (profileResult.data?.date_of_birth) {
    const dob = new Date(profileResult.data.date_of_birth);
    const today = new Date();
    let age = today.getFullYear() - dob.getFullYear();
    const monthDiff = today.getMonth() - dob.getMonth();
    if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < dob.getDate())) {
      age--;
    }
    profile = { age, gender: profileResult.data.gender || 'unknown' };
  }
  
  console.log(`[TwinSphere] Data fetched:`, {
    vitalSigns: !!vitalSignsResult.data,
    bloodWork: !!bloodWorkResult.data,
    labResults: laboratoryResults.size,
    clinicalBaseline: clinicalLabBaseline.size,
    bodyMeasurements: !!bodyMeasurementsResult.data,
    acuvital: !!acuvitalResult.data,
    acuvitalOutputs: acuvitalOutputsResult.data?.length || 0,
    healthPrescreening: !!healthPrescreeningResult.data,
    profile
  });
  
  return {
    vitalSigns: vitalSignsResult.data,
    bloodWork: bloodWorkResult.data,
    laboratoryResults,
    clinicalLabBaseline,
    bodyMeasurements: bodyMeasurementsResult.data,
    acuvital: acuvitalResult.data,
    acuvitalOutputs: acuvitalOutputsResult.data || null,
    healthPrescreening: healthPrescreeningResult.data,
    profile
  };
}

/**
 * Get a lab value, checking multiple sources in priority order:
 * 1. clinical_lab_baseline (EMR-verified)
 * 2. laboratory_results (individual tests)
 * 3. blood_work (common panel)
 * 4. acuvital_outputs (AI-derived from AcuVital One)
 */
function getLabValue(
  data: HealthDataSources,
  parameterNames: string[],
  bloodWorkField?: string,
  acuvitalMetricType?: string
): { value: number | null; source: string; date: string | null } {
  // Priority 1: Clinical Lab Baseline
  for (const param of parameterNames) {
    const baseline = data.clinicalLabBaseline.get(param);
    if (baseline) {
      return { value: baseline.value, source: 'clinical_lab_baseline', date: baseline.date };
    }
  }
  
  // Priority 2: Laboratory Results
  for (const param of parameterNames) {
    const labResult = data.laboratoryResults.get(param);
    if (labResult) {
      return { value: labResult.value, source: 'laboratory_results', date: labResult.date };
    }
  }
  
  // Priority 3: Blood Work
  if (bloodWorkField && data.bloodWork?.[bloodWorkField] != null) {
    return { 
      value: Number(data.bloodWork[bloodWorkField]), 
      source: 'blood_work', 
      date: data.bloodWork.date 
    };
  }
  
  // Priority 4: AcuVital One Outputs (replaces legacy vitalfusion_results)
  if (acuvitalMetricType && data.acuvitalOutputs) {
    const output = data.acuvitalOutputs.find(
      o => o.metric_type?.toLowerCase() === acuvitalMetricType.toLowerCase() && o.value != null
    );
    if (output) {
      return { 
        value: Number(output.value), 
        source: 'acuvital_outputs', 
        date: data.acuvital?.scan_timestamp || null 
      };
    }
  }
  
  return { value: null, source: 'none', date: null };
}

function buildOrganSystemsFromRealData(data: HealthDataSources): TwinSphereModel {
  const now = new Date().toISOString();
  const isFemale = data.profile?.gender?.toLowerCase() === 'female';
  const age = data.profile?.age || 45;
  
  // === RENAL SYSTEM ===
  const creatinine = getLabValue(data, ['Creatinine', 'creatinine', 'CREATININE', 'Serum Creatinine'], undefined, undefined);
  const bun = getLabValue(data, ['BUN', 'Blood Urea Nitrogen', 'Urea Nitrogen', 'Urea'], undefined, undefined);
  const egfrLab = getLabValue(data, ['eGFR', 'GFR', 'Estimated GFR', 'EGFR'], undefined, undefined);
  
  // Calculate eGFR if not directly available
  const egfrValue = egfrLab.value ?? (creatinine.value ? calculateEGFR(creatinine.value, age, isFemale) : 90);
  const renalResult = calculateRenalScore(creatinine.value, egfrValue, bun.value);
  
  // === HEPATIC SYSTEM ===
  const alt = getLabValue(data, ['ALT', 'ALT (SGPT)', 'Alanine Aminotransferase', 'SGPT'], undefined, undefined);
  const ast = getLabValue(data, ['AST', 'AST (SGOT)', 'Aspartate Aminotransferase', 'SGOT'], undefined, undefined);
  const bilirubin = getLabValue(data, ['Bilirubin', 'Bilirubin - Total', 'Total Bilirubin', 'BILIRUBIN'], undefined, 'bilirubin');
  const albumin = getLabValue(data, ['Albumin', 'ALBUMIN'], undefined, undefined);
  const hepaticResult = calculateHepaticScore(alt.value, ast.value, bilirubin.value, albumin.value);
  
  // === METABOLIC SYSTEM ===
  const glucose = getLabValue(data, ['Glucose', 'Blood Glucose', 'Fasting Glucose'], 'glucose_level', 'glucose');
  const hba1c = getLabValue(data, ['HbA1c', 'A1C', 'Hemoglobin A1c', 'Glycated Hemoglobin'], 'a1c', 'hba1c');
  const cholesterol = getLabValue(data, ['Cholesterol', 'Total Cholesterol'], 'total_cholesterol', 'cholesterol');
  const triglycerides = getLabValue(data, ['Triglycerides', 'TG'], 'triglycerides', undefined);
  const hdl = getLabValue(data, ['HDL', 'HDL Cholesterol', 'HDL-C'], 'hdl', undefined);
  const ldl = getLabValue(data, ['LDL', 'LDL Cholesterol', 'LDL-C'], 'ldl', undefined);
  const metabolicResult = calculateMetabolicScore(glucose.value, hba1c.value, cholesterol.value, triglycerides.value, hdl.value, ldl.value);
  
  // === CARDIOVASCULAR SYSTEM ===
  // Helper to get AcuVital output value by metric type
  const getAcuvitalValue = (metricType: string): number | null => {
    if (!data.acuvitalOutputs) return null;
    const output = data.acuvitalOutputs.find(o => o.metric_type?.toLowerCase() === metricType.toLowerCase());
    return output?.value ?? null;
  };
  
  // Priority: vital_signs > health_prescreening > acuvital_outputs
  const heartRate = data.vitalSigns?.heart_rate ?? data.healthPrescreening?.heart_rate ?? getAcuvitalValue('heart_rate') ?? null;
  const systolicBP = data.vitalSigns?.blood_pressure_systolic ?? data.healthPrescreening?.blood_pressure_systolic ?? getAcuvitalValue('systolic_bp') ?? null;
  const diastolicBP = data.vitalSigns?.blood_pressure_diastolic ?? data.healthPrescreening?.blood_pressure_diastolic ?? getAcuvitalValue('diastolic_bp') ?? null;
  const hrv = getAcuvitalValue('hrv') ?? null;
  const cardiovascularResult = calculateCardiovascularScore(heartRate, systolicBP, diastolicBP, hrv);
  
  // Determine cardiovascular data source
  let cardiovascularSource = 'default';
  let cardiovascularDate: string | null = null;
  if (data.vitalSigns?.heart_rate || data.vitalSigns?.blood_pressure_systolic) {
    cardiovascularSource = 'vital_signs';
    cardiovascularDate = data.vitalSigns.date;
  } else if (data.healthPrescreening?.heart_rate || data.healthPrescreening?.blood_pressure_systolic) {
    cardiovascularSource = 'health_prescreening';
    cardiovascularDate = data.healthPrescreening.screening_date;
  } else if (getAcuvitalValue('heart_rate') !== null) {
    cardiovascularSource = 'acuvital_outputs';
    cardiovascularDate = data.acuvital?.scan_timestamp || null;
  }
  
  // === RESPIRATORY SYSTEM ===
  // Priority: vital_signs > health_prescreening > acuvital_outputs
  const spo2 = data.vitalSigns?.oxygen_saturation ?? data.healthPrescreening?.o2_saturation ?? getAcuvitalValue('spo2') ?? null;
  const respiratoryRate = data.vitalSigns?.respiratory_rate ?? data.healthPrescreening?.respiratory_rate ?? getAcuvitalValue('respiratory_rate') ?? null;
  const peakFlow = null; // Not available from AcuVital outputs
  const respiratoryResult = calculateRespiratoryScore(spo2, respiratoryRate, peakFlow);
  
  // Determine respiratory data source
  let respiratorySource = 'default';
  let respiratoryDate: string | null = null;
  if (data.vitalSigns?.oxygen_saturation || data.vitalSigns?.respiratory_rate) {
    respiratorySource = 'vital_signs';
    respiratoryDate = data.vitalSigns.date;
  } else if (data.healthPrescreening?.o2_saturation || data.healthPrescreening?.respiratory_rate) {
    respiratorySource = 'health_prescreening';
    respiratoryDate = data.healthPrescreening.screening_date;
  } else if (getAcuvitalValue('spo2') !== null) {
    respiratorySource = 'acuvital_outputs';
    respiratoryDate = data.acuvital?.scan_timestamp || null;
  }
  
  // === NEUROLOGICAL SYSTEM ===
  // Use AcuVital outputs for neuro-related metrics if available
  const stressIndex = getAcuvitalValue('stress_index') ?? null;
  const sleepQuality = null; // Not available from single scan
  const cognitiveScore = getAcuvitalValue('cognitive_score') ?? null;
  const neurologicalResult = calculateNeurologicalScore(stressIndex, sleepQuality, cognitiveScore);
  
  // Determine data sources used
  const getDataSource = (...sources: string[]) => {
    const unique = [...new Set(sources.filter(s => s !== 'none'))];
    return unique.length > 0 ? unique.join(', ') : 'default';
  };
  
  return {
    cardiovascular: {
      name: "Cardiovascular",
      score: cardiovascularResult.score,
      parameters: {
        heart_rate: heartRate,
        blood_pressure_systolic: systolicBP,
        blood_pressure_diastolic: diastolicBP,
        hrv: hrv,
      },
      status: cardiovascularResult.status,
      dataSource: cardiovascularSource,
      lastUpdated: cardiovascularDate,
    },
    respiratory: {
      name: "Respiratory",
      score: respiratoryResult.score,
      parameters: {
        respiratory_rate: respiratoryRate,
        spo2: spo2,
        peak_flow: peakFlow,
      },
      status: respiratoryResult.status,
      dataSource: respiratorySource,
      lastUpdated: respiratoryDate,
    },
    metabolic: {
      name: "Metabolic",
      score: metabolicResult.score,
      parameters: {
        glucose: glucose.value,
        hba1c: hba1c.value,
        cholesterol: cholesterol.value,
        triglycerides: triglycerides.value,
        hdl: hdl.value,
        ldl: ldl.value,
      },
      status: metabolicResult.status,
      dataSource: getDataSource(glucose.source, hba1c.source, cholesterol.source),
      lastUpdated: glucose.date || hba1c.date || cholesterol.date || null,
    },
    neurological: {
      name: "Neurological",
      score: neurologicalResult.score,
      parameters: {
        cognitive_score: cognitiveScore,
        stress_index: stressIndex,
        sleep_quality: sleepQuality,
      },
      status: neurologicalResult.status,
      dataSource: data.vitalfusion ? 'vitalfusion' : 'default',
      lastUpdated: data.vitalfusion?.created_at || null,
    },
    renal: {
      name: "Renal",
      score: renalResult.score,
      parameters: {
        creatinine: creatinine.value,
        egfr: egfrValue,
        bun: bun.value,
      },
      status: renalResult.status,
      dataSource: getDataSource(creatinine.source, bun.source, egfrLab.source),
      lastUpdated: creatinine.date || bun.date || egfrLab.date || null,
    },
    hepatic: {
      name: "Hepatic",
      score: hepaticResult.score,
      parameters: {
        alt: alt.value,
        ast: ast.value,
        bilirubin: bilirubin.value,
        albumin: albumin.value,
      },
      status: hepaticResult.status,
      dataSource: getDataSource(alt.source, ast.source, bilirubin.source, albumin.source),
      lastUpdated: alt.date || ast.date || bilirubin.date || albumin.date || null,
    },
  };
}

// ============ UTILITY FUNCTIONS ============

function calculateStabilityIndex(organSystems: TwinSphereModel): number {
  const scores = Object.values(organSystems).map((o) => o.score);
  const avg = scores.reduce((a, b) => a + b, 0) / scores.length;
  const variance = scores.reduce((sum, s) => sum + Math.pow(s - avg, 2), 0) / scores.length;
  return Math.max(0, Math.min(100, avg - Math.sqrt(variance) * 0.5));
}

function calculateCoupling(organSystems: TwinSphereModel): Record<string, number> {
  // These coupling values are based on physiological relationships
  // In a real implementation, these would be dynamically calculated
  return {
    cardio_respiratory: 0.85,
    cardio_metabolic: 0.72,
    metabolic_hepatic: 0.68,
    neuro_cardio: 0.55,
    renal_metabolic: 0.62,
  };
}

function extractOrganScores(organSystems: TwinSphereModel): Record<string, number> {
  return Object.fromEntries(
    Object.entries(organSystems).map(([key, value]) => [key, value.score])
  );
}

function calculateModelConfidence(data: HealthDataSources): number {
  let confidence = 0.5; // Base confidence
  
  // Real clinical data sources increase confidence significantly
  if (data.clinicalLabBaseline.size > 0) {
    confidence += 0.15 * Math.min(1, data.clinicalLabBaseline.size / 12);
  }
  
  if (data.laboratoryResults.size > 0) {
    confidence += 0.12 * Math.min(1, data.laboratoryResults.size / 20);
  }
  
  if (data.bloodWork) confidence += 0.08;
  if (data.vitalSigns) confidence += 0.08;
  if (data.vitalfusion) confidence += 0.05;
  if (data.bodyMeasurements) confidence += 0.02;
  if (data.profile?.age) confidence += 0.03;
  
  return Math.min(0.95, confidence);
}

// ============ MAIN HANDLER ============

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(supabaseUrl, supabaseKey);

    const { action, patient_id, data } = await req.json();
    console.log(`[TwinSphere] Action: ${action}, Patient: ${patient_id}`);

    switch (action) {
      case "initialize_model": {
        // Check for existing model
        const { data: existingModel } = await supabase
          .from("twinsphere_patient_models")
          .select("*")
          .eq("patient_id", patient_id)
          .single();

        if (existingModel) {
          return new Response(JSON.stringify({ model: existingModel }), {
            headers: { ...corsHeaders, "Content-Type": "application/json" },
          });
        }

        // Fetch ALL real health data from Health Data Management
        const healthData = await fetchAllHealthData(supabase, patient_id);
        
        // Build organ systems using REAL clinical data and scoring algorithms
        const organSystems = buildOrganSystemsFromRealData(healthData);
        
        console.log(`[TwinSphere] Built organ systems from real data:`, 
          Object.entries(organSystems).map(([k, v]) => `${k}: ${v.score} (${v.dataSource})`).join(', ')
        );

        // Create new model with real data
        const { data: newModel, error } = await supabase
          .from("twinsphere_patient_models")
          .insert({
            patient_id,
            model_version: "2.0", // Version 2 = real data integration
            organ_systems: organSystems,
            baseline_parameters: {
              age: healthData.profile?.age || data?.age || 45,
              gender: healthData.profile?.gender || data?.gender || 'unknown',
              weight: healthData.bodyMeasurements?.weight || data?.weight || null,
              height: healthData.bodyMeasurements?.height || data?.height || null,
            },
            personalized_coefficients: {
              cardiovascular_weight: 1.0,
              respiratory_weight: 1.0,
              metabolic_weight: 1.0,
              neurological_weight: 1.0,
              renal_weight: 1.0,
              hepatic_weight: 1.0,
            },
            model_confidence: calculateModelConfidence(healthData),
            calibration_source: "health_data_management",
            last_calibrated_at: new Date().toISOString(),
          })
          .select()
          .single();

        if (error) throw error;

        // Create initial state snapshot
        await supabase.from("twinsphere_state_snapshots").insert({
          patient_id,
          model_id: newModel.id,
          state_vector: organSystems,
          organ_scores: extractOrganScores(organSystems),
          stability_index: calculateStabilityIndex(organSystems),
          inter_system_coupling: calculateCoupling(organSystems),
          snapshot_source: "initialization_v2",
        });

        return new Response(JSON.stringify({ model: newModel }), {
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      case "calibrate": {
        // Fetch ALL real health data
        const healthData = await fetchAllHealthData(supabase, patient_id);

        // Fetch existing model
        const { data: model } = await supabase
          .from("twinsphere_patient_models")
          .select("*")
          .eq("patient_id", patient_id)
          .single();

        if (!model) {
          throw new Error("Model not found. Initialize first.");
        }

        // Recalibrate organ systems with latest REAL data
        const updatedOrganSystems = buildOrganSystemsFromRealData(healthData);
        
        console.log(`[TwinSphere] Recalibrated with real data:`, 
          Object.entries(updatedOrganSystems).map(([k, v]) => `${k}: ${v.score} (${v.dataSource})`).join(', ')
        );

        // Update model
        const { data: updatedModel, error } = await supabase
          .from("twinsphere_patient_models")
          .update({
            organ_systems: updatedOrganSystems,
            model_version: "2.0",
            model_confidence: calculateModelConfidence(healthData),
            calibration_source: "health_data_management",
            last_calibrated_at: new Date().toISOString(),
          })
          .eq("id", model.id)
          .select()
          .single();

        if (error) throw error;

        // Create new state snapshot
        await supabase.from("twinsphere_state_snapshots").insert({
          patient_id,
          model_id: model.id,
          state_vector: updatedOrganSystems,
          organ_scores: extractOrganScores(updatedOrganSystems),
          stability_index: calculateStabilityIndex(updatedOrganSystems),
          inter_system_coupling: calculateCoupling(updatedOrganSystems),
          snapshot_source: "calibration_v2",
        });

        return new Response(JSON.stringify({ model: updatedModel }), {
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      case "get_state": {
        const { data: snapshot } = await supabase
          .from("twinsphere_state_snapshots")
          .select("*")
          .eq("patient_id", patient_id)
          .order("created_at", { ascending: false })
          .limit(1)
          .single();

        return new Response(JSON.stringify({ state: snapshot }), {
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      default:
        throw new Error(`Unknown action: ${action}`);
    }
  } catch (error) {
    console.error("TwinSphere Engine Error:", error);
    return new Response(JSON.stringify({ error: error.message }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
