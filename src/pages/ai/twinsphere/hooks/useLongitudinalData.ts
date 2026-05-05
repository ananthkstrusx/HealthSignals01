/**
 * TwinSphere - Longitudinal Data Hook
 * Fetches and processes historical data from multiple clinical sources
 * Updated to use AcuVital One schema (RFC-001 Compliant)
 * 
 * Event-Driven: Automatically refreshes when AcuVital scans complete
 */

import { useMemo, useEffect, useCallback } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { ACUVITAL_EVENTS } from '@/services/acuvital/rppgPipeline';

// Types
export type DataSource = 'AI_SCAN' | 'EMR_VITALS' | 'LAB_RESULTS' | 'BLOOD_WORK' | 'LAB_BASELINE';

export interface HistoricalScan {
  id: string;
  timestamp: string;
  source: DataSource;
  vitals: {
    heartRate: number | null;
    systolicBP: number | null;
    diastolicBP: number | null;
    spo2: number | null;
    respiratoryRate: number | null;
    temperature: number | null;
    hrv: number | null;
  };
  metabolic: {
    hemoglobin: number | null;
    glucose: number | null;
    hba1c: number | null;
    cholesterol: number | null;
  };
  qualityMetrics: {
    confidenceScore: number | null;
  } | null;
}

export interface ClinicalVitals {
  id: string;
  date: string;
  source: DataSource;
  heartRate: number | null;
  systolicBP: number | null;
  diastolicBP: number | null;
  spo2: number | null;
  respiratoryRate: number | null;
  temperature: number | null;
  sourceType: string | null;
}

export interface LabResult {
  id: string;
  date: string;
  source: DataSource;
  parameter: string;
  value: number;
  unit: string | null;
  isAbnormal: boolean;
}

export interface Baselines {
  heartRate: number | null;
  heartRateSource?: DataSource | null;
  systolicBP: number | null;
  systolicBPSource?: DataSource | null;
  diastolicBP: number | null;
  diastolicBPSource?: DataSource | null;
  spo2: number | null;
  spo2Source?: DataSource | null;
  respiratoryRate: number | null;
  respiratoryRateSource?: DataSource | null;
  temperature: number | null;
  temperatureSource?: DataSource | null;
  hrv: number | null;
  hrvSource?: DataSource | null;
  hemoglobin: number | null;
  hemoglobinSource?: DataSource | null;
  glucose: number | null;
  glucoseSource?: DataSource | null;
  hba1c: number | null;
  hba1cSource?: DataSource | null;
  cholesterol: number | null;
  cholesterolSource?: DataSource | null;
}

export interface LongitudinalDataResult {
  scans: HistoricalScan[];
  scanCount: number;
  latestScan: HistoricalScan | null;
  previousScan: HistoricalScan | null;
  clinicalVitals: ClinicalVitals[];
  labResults: LabResult[];
  baselines: Baselines;
  rollingAverages: Baselines;
  sourceCounts: {
    aiScans: number;
    emrVitals: number;
    labResults: number;
    labBaselines: number;
  };
  hasEnoughData: boolean;
  hasTrendData: boolean;
  isLoading: boolean;
  error: Error | null;
}

function createEmptyBaselines(): Baselines {
  return {
    heartRate: null,
    heartRateSource: null,
    systolicBP: null,
    systolicBPSource: null,
    diastolicBP: null,
    diastolicBPSource: null,
    spo2: null,
    spo2Source: null,
    respiratoryRate: null,
    respiratoryRateSource: null,
    temperature: null,
    temperatureSource: null,
    hrv: null,
    hrvSource: null,
    hemoglobin: null,
    hemoglobinSource: null,
    glucose: null,
    glucoseSource: null,
    hba1c: null,
    hba1cSource: null,
    cholesterol: null,
    cholesterolSource: null,
  };
}

function parseVitals(vitals: any): HistoricalScan['vitals'] {
  if (!vitals) return {
    heartRate: null, systolicBP: null, diastolicBP: null,
    spo2: null, respiratoryRate: null, temperature: null, hrv: null
  };
  
  return {
    heartRate: vitals.heart_rate ?? vitals.heartRate ?? null,
    systolicBP: vitals.systolic_bp ?? vitals.systolicBP ?? null,
    diastolicBP: vitals.diastolic_bp ?? vitals.diastolicBP ?? null,
    spo2: vitals.spo2 ?? null,
    respiratoryRate: vitals.respiratory_rate ?? vitals.respiratoryRate ?? null,
    temperature: vitals.temperature ?? null,
    hrv: vitals.hrv ?? null,
  };
}

function parseMetabolic(metabolic: any): HistoricalScan['metabolic'] {
  if (!metabolic) return {
    hemoglobin: null, glucose: null, hba1c: null, cholesterol: null
  };
  
  return {
    hemoglobin: metabolic.hemoglobin ?? null,
    glucose: metabolic.glucose ?? null,
    hba1c: metabolic.hba1c ?? null,
    cholesterol: metabolic.cholesterol ?? null,
  };
}

export function useLongitudinalData(userId: string | undefined): LongitudinalDataResult {
  const queryClient = useQueryClient();
  
  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ['twinsphere-longitudinal-acuvital', userId],
    queryFn: async () => {
      if (!userId) return null;
      
      try {
        // Parallel fetch from available clinical data sources
        const [scansRes, vitalsRes, labResultsRes, bloodWorkRes, labBaselineRes] = await Promise.all([
          // AcuVital One scans (RFC-001: Delinked from VitalFusion) - HARDENED: exclude legacy artifacts
          supabase
            .from("acuvital_scans")
            .select("id, scan_timestamp, signal_quality_score, convergence_status, scan_mode")
            .eq("user_id", userId)
            .eq("sqi_threshold_passed", true)
            .gt("frames_captured", 0)
            .neq("convergence_status", "legacy_import")
            .order("scan_timestamp", { ascending: false })
            .limit(30),
          
          // EMR/Nurse vital signs
          supabase
            .from("vital_signs")
            .select("id, date, heart_rate, blood_pressure_systolic, blood_pressure_diastolic, oxygen_saturation, respiratory_rate, temperature, source_type")
            .eq("user_id", userId)
            .order("date", { ascending: false })
            .limit(30),
          
          // Laboratory results
          supabase
            .from("laboratory_results")
            .select("id, test_date, numeric_value, unit, is_abnormal, test_id")
            .eq("user_id", userId)
            .not("numeric_value", "is", null)
            .order("test_date", { ascending: false })
            .limit(50),
          
          // Blood work panels
          supabase
            .from("blood_work")
            .select("id, date, glucose_level, a1c, total_cholesterol, ldl, hdl, triglycerides")
            .eq("user_id", userId)
            .order("date", { ascending: false })
            .limit(20),
          
          // Clinical lab baselines
          supabase
            .from("clinical_lab_baseline")
            .select("id, parameter, value, unit, test_date, source_table, is_valid")
            .eq("user_id", userId)
            .eq("is_valid", true)
            .order("test_date", { ascending: false })
        ]);
        
        // Fetch AcuVital One outputs for the scans
        const scanIds = scansRes.data?.map(s => s.id) || [];
        let scanOutputs: any[] = [];
        
        if (scanIds.length > 0) {
          const { data: outputs } = await supabase
            .from("acuvital_outputs")
            .select("scan_id, metric_type, value, confidence_score")
            .in("scan_id", scanIds);
          scanOutputs = outputs || [];
        }
        
        // Also fetch laboratory_tests for parameter names
        const testIds = labResultsRes.data?.map(r => r.test_id).filter(Boolean) || [];
        let labTestNames: Record<string, string> = {};
        
        if (testIds.length > 0) {
          const { data: tests } = await supabase
            .from("laboratory_tests")
            .select("id, name")
            .in("id", testIds);
          
          if (tests) {
            labTestNames = Object.fromEntries(tests.map(t => [t.id, t.name]));
          }
        }
        
        return {
          scans: scansRes.data || [],
          scanOutputs,
          vitals: vitalsRes.data || [],
          labResults: labResultsRes.data || [],
          bloodWork: bloodWorkRes.data || [],
          labBaselines: labBaselineRes.data || [],
          labTestNames,
        };
      } catch (err) {
        console.warn('[useLongitudinalData] Error fetching data:', err);
        return null;
      }
    },
    enabled: !!userId,
    staleTime: 2 * 60 * 1000, // 2 minutes (reduced for real-time updates)
  });

  // Event-driven refresh when AcuVital scan completes
  useEffect(() => {
    const handleScanComplete = () => {
      console.log('🔄 useLongitudinalData: Refreshing after AcuVital scan complete');
      queryClient.invalidateQueries({ queryKey: ['twinsphere-longitudinal-acuvital', userId] });
      refetch();
    };
    
    window.addEventListener(ACUVITAL_EVENTS.SCAN_COMPLETE, handleScanComplete);
    
    return () => {
      window.removeEventListener(ACUVITAL_EVENTS.SCAN_COMPLETE, handleScanComplete);
    };
  }, [userId, queryClient, refetch]);

  return useMemo(() => {
    if (!data) {
      return {
        scans: [],
        scanCount: 0,
        latestScan: null,
        previousScan: null,
        clinicalVitals: [],
        labResults: [],
        baselines: createEmptyBaselines(),
        rollingAverages: createEmptyBaselines(),
        sourceCounts: { aiScans: 0, emrVitals: 0, labResults: 0, labBaselines: 0 },
        hasEnoughData: false,
        hasTrendData: false,
        isLoading,
        error: error as Error | null,
      };
    }

    // Group outputs by scan
    const outputsByScan = new Map<string, any[]>();
    data.scanOutputs.forEach((output: any) => {
      const existing = outputsByScan.get(output.scan_id) || [];
      existing.push(output);
      outputsByScan.set(output.scan_id, existing);
    });

    // Parse AI scans from AcuVital One schema (RFC-001 Compliant)
    const scans: HistoricalScan[] = data.scans.map((row: any) => {
      const outputs = outputsByScan.get(row.id) || [];
      const vitals: HistoricalScan['vitals'] = {
        heartRate: null, systolicBP: null, diastolicBP: null,
        spo2: null, respiratoryRate: null, temperature: null, hrv: null
      };
      const metabolic: HistoricalScan['metabolic'] = {
        hemoglobin: null, glucose: null, hba1c: null, cholesterol: null
      };
      
      // Map AcuVital One outputs to vitals/metabolic
      outputs.forEach((o: any) => {
        const val = o.value;
        switch (o.metric_type) {
          case 'heart_rate': vitals.heartRate = val; break;
          case 'systolic_bp': vitals.systolicBP = val; break;
          case 'diastolic_bp': vitals.diastolicBP = val; break;
          case 'spo2': vitals.spo2 = val; break;
          case 'respiratory_rate': vitals.respiratoryRate = val; break;
          case 'temperature': vitals.temperature = val; break;
          case 'hrv': vitals.hrv = val; break;
          case 'hemoglobin': metabolic.hemoglobin = val; break;
          case 'glucose': metabolic.glucose = val; break;
          case 'hba1c': metabolic.hba1c = val; break;
          case 'cholesterol': metabolic.cholesterol = val; break;
        }
      });
      
      return {
        id: row.id,
        timestamp: row.scan_timestamp, // AcuVital uses scan_timestamp
        source: 'AI_SCAN' as DataSource,
        vitals,
        metabolic,
        qualityMetrics: {
          confidenceScore: row.signal_quality_score,
        },
      };
    });

    // Parse clinical vitals
    const clinicalVitals: ClinicalVitals[] = data.vitals.map((row: any) => ({
      id: row.id,
      date: row.date,
      source: 'EMR_VITALS' as DataSource,
      heartRate: row.heart_rate,
      systolicBP: row.blood_pressure_systolic,
      diastolicBP: row.blood_pressure_diastolic,
      spo2: row.oxygen_saturation,
      respiratoryRate: row.respiratory_rate,
      temperature: row.temperature,
      sourceType: row.source_type,
    }));

    // Parse lab results
    const labResults: LabResult[] = data.labResults.map((row: any) => ({
      id: row.id,
      date: row.test_date,
      source: 'LAB_RESULTS' as DataSource,
      parameter: data.labTestNames[row.test_id] || 'Unknown',
      value: row.numeric_value,
      unit: row.unit,
      isAbnormal: row.is_abnormal || false,
    }));

    // Calculate baselines from lab baselines table
    const baselines = createEmptyBaselines();
    data.labBaselines.forEach((row: any) => {
      const param = row.parameter?.toLowerCase();
      const value = row.value;
      if (param?.includes('heart') || param?.includes('pulse')) baselines.heartRate = value;
      else if (param?.includes('systolic')) baselines.systolicBP = value;
      else if (param?.includes('diastolic')) baselines.diastolicBP = value;
      else if (param?.includes('oxygen') || param?.includes('spo2')) baselines.spo2 = value;
      else if (param?.includes('respiratory')) baselines.respiratoryRate = value;
      else if (param?.includes('temp')) baselines.temperature = value;
      else if (param?.includes('hemoglobin') || param?.includes('hgb')) baselines.hemoglobin = value;
      else if (param?.includes('glucose')) baselines.glucose = value;
      else if (param?.includes('a1c') || param?.includes('hba1c')) baselines.hba1c = value;
      else if (param?.includes('cholesterol')) baselines.cholesterol = value;
    });

    // Calculate rolling averages from recent scans
    const rollingAverages = createEmptyBaselines();
    if (scans.length > 0) {
      const recentScans = scans.slice(0, 5);
      const hrValues = recentScans.map(s => s.vitals.heartRate).filter((v): v is number => v !== null);
      if (hrValues.length > 0) rollingAverages.heartRate = hrValues.reduce((a, b) => a + b, 0) / hrValues.length;
      
      const sbpValues = recentScans.map(s => s.vitals.systolicBP).filter((v): v is number => v !== null);
      if (sbpValues.length > 0) rollingAverages.systolicBP = sbpValues.reduce((a, b) => a + b, 0) / sbpValues.length;
    }

    return {
      scans,
      scanCount: scans.length,
      latestScan: scans[0] || null,
      previousScan: scans[1] || null,
      clinicalVitals,
      labResults,
      baselines,
      rollingAverages,
      sourceCounts: {
        aiScans: scans.length,
        emrVitals: clinicalVitals.length,
        labResults: labResults.length,
        labBaselines: data.labBaselines.length,
      },
      hasEnoughData: scans.length >= 1 || clinicalVitals.length >= 1,
      hasTrendData: scans.length >= 3 || clinicalVitals.length >= 3,
      isLoading,
      error: error as Error | null,
    };
  }, [data, isLoading, error]);
}
