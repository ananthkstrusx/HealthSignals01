/**
 * AcuVital One - Scan Results Hook
 * 
 * Pure AcuVital schema - NO VitalFusion references
 * Queries acuvital_scans and acuvital_outputs only
 */

import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { ACUVITAL_EVENTS } from '@/services/acuvital/rppgPipeline';

export type AcuVitalParameter = 
  | 'HEART_RATE' 
  | 'HRV' 
  | 'RR' 
  | 'SYSTOLIC_BP' 
  | 'DIASTOLIC_BP' 
  | 'SPO2' 
  | 'TEMPERATURE'
  | 'HEMOGLOBIN'
  | 'HBA1C'
  | 'GLUCOSE'
  | 'CHOLESTEROL';

export interface AcuVitalValue {
  parameter: AcuVitalParameter;
  value: number | null;
  riskBand: string;
  valueRange: { min: number; max: number };
  displayRange: string;
  unit: string;
  confidence: number;
  scanTimestamp: string;
  isCalibrated: boolean;
  isSuppressed: boolean;
  displayEligibility: 'hidden' | 'trend_only' | 'numeric_trend';
  domain: 'vitals' | 'metabolic';
}

export interface AcuVitalScanResult {
  outputs: Map<AcuVitalParameter, AcuVitalValue>;
  scanCount: number;
  lastScanTime: string | null;
  signalQuality: number | null;
  convergenceStatus: string | null;
  isCalibrated: boolean;
  calibrationProgress: number;
  requiredScans: number;
  isLoading: boolean;
  error: Error | null;
  refetch: () => void;
}

// Default units for each parameter
const UNITS: Record<AcuVitalParameter, string> = {
  'HEART_RATE': 'bpm',
  'HRV': 'ms',
  'RR': 'brpm',
  'SYSTOLIC_BP': 'mmHg',
  'DIASTOLIC_BP': 'mmHg',
  'SPO2': '%',
  'TEMPERATURE': '°F',
  'HEMOGLOBIN': 'g/dL',
  'HBA1C': '%',
  'GLUCOSE': 'mg/dL',
  'CHOLESTEROL': 'mg/dL',
};

// Map database metric types to parameters
const METRIC_TYPE_MAP: Record<string, AcuVitalParameter> = {
  'heart_rate': 'HEART_RATE',
  'hrv': 'HRV',
  'respiratory_rate': 'RR',
  'systolic_bp': 'SYSTOLIC_BP',
  'diastolic_bp': 'DIASTOLIC_BP',
  'spo2': 'SPO2',
  'temperature': 'TEMPERATURE',
  'hemoglobin': 'HEMOGLOBIN',
  'hba1c': 'HBA1C',
  'glucose': 'GLUCOSE',
  'cholesterol': 'CHOLESTEROL',
};

const DOMAIN_MAP: Record<string, 'vitals' | 'metabolic'> = {
  'vitals': 'vitals',
  'metabolic': 'metabolic',
};

const DEFAULT_REQUIRED_SCANS = 10;

export function useAcuVitalScanResults(userId: string | undefined): AcuVitalScanResult {
  const queryClient = useQueryClient();
  
  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ['acuvital-scan-results', userId],
    queryFn: async () => {
      if (!userId) {
        return { 
          outputs: new Map(), 
          scanCount: 0, 
          lastScanTime: null,
          signalQuality: null,
          convergenceStatus: null,
          isCalibrated: false,
          calibrationProgress: 0,
          requiredScans: DEFAULT_REQUIRED_SCANS
        };
      }

      // Get latest scan from acuvital_scans
      // HOT FIX: Filter out legacy/malformed records by requiring frames_captured > 0
      const { data: latestScan, error: scanError } = await supabase
        .from('acuvital_scans')
        .select('id, scan_timestamp, signal_quality_score, convergence_status')
        .eq('user_id', userId)
        .eq('sqi_threshold_passed', true)
        .gt('frames_captured', 0)
        .order('scan_timestamp', { ascending: false })
        .limit(1)
        .maybeSingle();

      if (scanError) {
        console.error('Error fetching AcuVital scan results:', scanError);
        throw scanError;
      }

      // Count total scans for calibration progress (only real AcuVital scans)
      const { count: scanCount } = await supabase
        .from('acuvital_scans')
        .select('*', { count: 'exact', head: true })
        .eq('user_id', userId)
        .eq('sqi_threshold_passed', true)
        .gt('frames_captured', 0);

      const totalScans = scanCount || 0;
      const calibrationProgress = Math.min(100, (totalScans / DEFAULT_REQUIRED_SCANS) * 100);
      const isCalibrated = totalScans >= DEFAULT_REQUIRED_SCANS;

      const outputs = new Map<AcuVitalParameter, AcuVitalValue>();
      let lastScanTime: string | null = null;
      let signalQuality: number | null = null;
      let convergenceStatus: string | null = null;

      if (latestScan) {
        lastScanTime = latestScan.scan_timestamp;
        signalQuality = latestScan.signal_quality_score;
        convergenceStatus = latestScan.convergence_status;
        
        // Fetch outputs for this scan
        const { data: scanOutputs } = await supabase
          .from('acuvital_outputs')
          .select('domain, metric_type, value, confidence_score, display_eligibility, is_suppressed, suppression_reason')
          .eq('scan_id', latestScan.id);

        if (scanOutputs) {
          for (const output of scanOutputs) {
            const param = METRIC_TYPE_MAP[output.metric_type];
            if (param) {
              const value = output.value;
              const unit = UNITS[param];
              const uncertainty = value ? value * 0.1 : 0;
              
              outputs.set(param, {
                parameter: param,
                value: output.is_suppressed ? null : value,
                riskBand: output.is_suppressed ? 'Indeterminate' : getRiskBand(param, value),
                valueRange: value ? { min: Math.round(value - uncertainty), max: Math.round(value + uncertainty) } : { min: 0, max: 0 },
                displayRange: value ? `${Math.round(value - uncertainty)}-${Math.round(value + uncertainty)} ${unit}` : 'N/A',
                unit,
                confidence: output.confidence_score || 0,
                scanTimestamp: latestScan.scan_timestamp,
                isCalibrated: output.confidence_score >= 0.5,
                isSuppressed: output.is_suppressed || false,
                displayEligibility: output.display_eligibility as 'hidden' | 'trend_only' | 'numeric_trend',
                domain: DOMAIN_MAP[output.domain] || 'vitals',
              });
            }
          }
        }
      }

      return { 
        outputs, 
        scanCount: totalScans, 
        lastScanTime,
        signalQuality,
        convergenceStatus,
        isCalibrated,
        calibrationProgress,
        requiredScans: DEFAULT_REQUIRED_SCANS
      };
    },
    enabled: !!userId,
    staleTime: 30 * 1000,
    gcTime: 5 * 60 * 1000,
  });

  // Refetch when AcuVital scan completes
  useEffect(() => {
    const handleScanComplete = () => {
      console.log('🔄 AcuVital scan results: refetching after scan complete');
      setTimeout(() => {
        queryClient.invalidateQueries({ queryKey: ['acuvital-scan-results', userId] });
      }, 500);
    };
    
    window.addEventListener(ACUVITAL_EVENTS.SCAN_COMPLETE, handleScanComplete);
    
    return () => {
      window.removeEventListener(ACUVITAL_EVENTS.SCAN_COMPLETE, handleScanComplete);
    };
  }, [queryClient, userId]);

  return {
    outputs: data?.outputs || new Map(),
    scanCount: data?.scanCount || 0,
    lastScanTime: data?.lastScanTime || null,
    signalQuality: data?.signalQuality || null,
    convergenceStatus: data?.convergenceStatus || null,
    isCalibrated: data?.isCalibrated || false,
    calibrationProgress: data?.calibrationProgress || 0,
    requiredScans: data?.requiredScans || DEFAULT_REQUIRED_SCANS,
    isLoading,
    error: error as Error | null,
    refetch,
  };
}

/**
 * Get risk band based on parameter and value
 */
function getRiskBand(param: AcuVitalParameter, value: number | null): string {
  if (value === null) return 'Indeterminate';
  
  switch (param) {
    case 'HEART_RATE':
      if (value < 50) return 'Low';
      if (value >= 60 && value <= 100) return 'Normal';
      if (value > 100 && value <= 120) return 'Elevated';
      return 'High';
      
    case 'SYSTOLIC_BP':
      if (value < 90) return 'Low';
      if (value >= 100 && value <= 130) return 'Normal';
      if (value > 130 && value <= 140) return 'Elevated';
      return 'High';
      
    case 'DIASTOLIC_BP':
      if (value < 50) return 'Low';
      if (value >= 60 && value <= 85) return 'Normal';
      if (value > 85 && value <= 90) return 'Elevated';
      return 'High';
      
    case 'SPO2':
      // SpO2 >= 95 is Normal, < 95 is Low (low oxygen saturation)
      if (value >= 95) return 'Normal';
      return 'Low';
      
    case 'RR':
      // Respiratory Rate: 12-20 is Normal
      if (value < 12) return 'Low';
      if (value >= 12 && value <= 20) return 'Normal';
      return 'High';
      
    case 'HEMOGLOBIN':
      if (value < 11) return 'Low';
      if (value >= 12 && value <= 16) return 'Normal';
      return 'Elevated';
      
    case 'GLUCOSE':
      if (value < 70) return 'Low';
      if (value >= 70 && value <= 100) return 'Normal';
      if (value > 100 && value <= 126) return 'Elevated';
      return 'High';
      
    default:
      return 'Moderate';
  }
}

/**
 * Get confidence level label
 */
export function getAcuVitalConfidenceLevel(confidence: number): 'low' | 'fair' | 'good' | 'high' {
  if (confidence >= 0.85) return 'high';
  if (confidence >= 0.7) return 'good';
  if (confidence >= 0.5) return 'fair';
  return 'low';
}

/**
 * Get display label for parameter
 */
export function getAcuVitalLabel(parameter: AcuVitalParameter): string {
  const labels: Record<AcuVitalParameter, string> = {
    'HEART_RATE': 'Heart Rate',
    'HRV': 'HRV',
    'RR': 'Respiratory Rate',
    'SYSTOLIC_BP': 'Systolic BP',
    'DIASTOLIC_BP': 'Diastolic BP',
    'SPO2': 'SpO₂',
    'TEMPERATURE': 'Temperature',
    'HEMOGLOBIN': 'Hemoglobin',
    'HBA1C': 'HbA1c',
    'GLUCOSE': 'Glucose',
    'CHOLESTEROL': 'Cholesterol',
  };
  return labels[parameter];
}
