/**
 * AcuVital One - Vitals Scan Results Hook
 * 
 * MIGRATED: Now uses acuvital_scans and acuvital_outputs
 * NO VitalFusion v2 table references
 */

import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { ACUVITAL_EVENTS } from '@/services/acuvital/rppgPipeline';

export type ScanVitalsParameter = 
  | 'HEART_RATE' 
  | 'HRV' 
  | 'RR' 
  | 'SYSTOLIC_BP' 
  | 'DIASTOLIC_BP' 
  | 'SPO2' 
  | 'TEMPERATURE';

export interface ScanVitalsValue {
  parameter: ScanVitalsParameter;
  value: number;
  unit: string;
  confidence: number;
  scanTimestamp: string;
  source: 'scan' | 'ml_inferred' | 'calibration_anchored';
  isFromLatestScan: boolean;
  displayEligibility: 'hide' | 'trend_only' | 'numeric';
}

export interface ScanVitalsResult {
  vitals: Map<ScanVitalsParameter, ScanVitalsValue>;
  scanCount: number;
  lastScanTime: string | null;
  isCalibrated: boolean;
  calibrationProgress: number;
  requiredScans: number;
  isLoading: boolean;
  error: Error | null;
  refetch: () => void;
}

// Default units for each vital parameter
const UNITS: Record<ScanVitalsParameter, string> = {
  'HEART_RATE': 'bpm',
  'HRV': 'ms',
  'RR': 'breaths/min',
  'SYSTOLIC_BP': 'mmHg',
  'DIASTOLIC_BP': 'mmHg',
  'SPO2': '%',
  'TEMPERATURE': '°F',
};

// Map database metric types to parameters
const METRIC_TYPE_MAP: Record<string, ScanVitalsParameter> = {
  'heart_rate': 'HEART_RATE',
  'hrv': 'HRV',
  'respiratory_rate': 'RR',
  'systolic_bp': 'SYSTOLIC_BP',
  'diastolic_bp': 'DIASTOLIC_BP',
  'spo2': 'SPO2',
  'temperature': 'TEMPERATURE',
};

const DEFAULT_REQUIRED_SCANS = 10;

export function useVitalsScanResults(userId: string | undefined): ScanVitalsResult {
  const queryClient = useQueryClient();
  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ['vitals-scan-results-acuvital', userId],
    queryFn: async () => {
      if (!userId) {
        return { 
          vitals: new Map(), 
          scanCount: 0, 
          lastScanTime: null,
          isCalibrated: false,
          calibrationProgress: 0,
          requiredScans: DEFAULT_REQUIRED_SCANS
        };
      }

      // Get latest scan from acuvital_scans (NOT vitalfusion_v2_scans)
      const { data: latestScan, error: scanError } = await supabase
        .from('acuvital_scans')
        .select('id, scan_timestamp, signal_quality_score, convergence_status')
        .eq('user_id', userId)
        .eq('sqi_threshold_passed', true)
        .order('scan_timestamp', { ascending: false })
        .limit(1)
        .maybeSingle();

      if (scanError) {
        console.error('Error fetching AcuVital scan results:', scanError);
        throw scanError;
      }

      // Count total scans for calibration progress
      const { count: scanCount } = await supabase
        .from('acuvital_scans')
        .select('*', { count: 'exact', head: true })
        .eq('user_id', userId)
        .eq('sqi_threshold_passed', true);

      const totalScans = scanCount || 0;
      const calibrationProgress = Math.min(100, (totalScans / DEFAULT_REQUIRED_SCANS) * 100);
      const isCalibrated = totalScans >= DEFAULT_REQUIRED_SCANS;

      const vitals = new Map<ScanVitalsParameter, ScanVitalsValue>();
      let lastScanTime: string | null = null;

      if (latestScan) {
        lastScanTime = latestScan.scan_timestamp;
        
        // Fetch outputs from acuvital_outputs (NOT vitalfusion_v2_outputs)
        const { data: outputs } = await supabase
          .from('acuvital_outputs')
          .select('metric_type, value, confidence_score, display_eligibility')
          .eq('scan_id', latestScan.id)
          .eq('domain', 'vitals');

        if (outputs) {
          for (const output of outputs) {
            const param = METRIC_TYPE_MAP[output.metric_type];
            if (param && output.value !== null) {
              vitals.set(param, {
                parameter: param,
                value: output.value,
                unit: UNITS[param],
                confidence: output.confidence_score || 0.5,
                scanTimestamp: latestScan.scan_timestamp,
                source: param === 'HRV' || param === 'RR' ? 'ml_inferred' : 'calibration_anchored',
                isFromLatestScan: true,
                displayEligibility: output.display_eligibility as 'hide' | 'trend_only' | 'numeric'
              });
            }
          }
        }
      }

      return { 
        vitals, 
        scanCount: totalScans, 
        lastScanTime,
        isCalibrated,
        calibrationProgress,
        requiredScans: DEFAULT_REQUIRED_SCANS
      };
    },
    enabled: !!userId,
    staleTime: 30 * 1000,
    gcTime: 5 * 60 * 1000,
  });

  // Listen for AcuVital scan completion events
  useEffect(() => {
    const handleScanComplete = () => {
      console.log('🔄 Vitals scan results: refetching after AcuVital scan complete');
      setTimeout(() => {
        queryClient.invalidateQueries({ queryKey: ['vitals-scan-results-acuvital', userId] });
      }, 500);
    };
    
    window.addEventListener(ACUVITAL_EVENTS.SCAN_COMPLETE, handleScanComplete);
    
    return () => {
      window.removeEventListener(ACUVITAL_EVENTS.SCAN_COMPLETE, handleScanComplete);
    };
  }, [queryClient, userId]);

  return {
    vitals: data?.vitals || new Map(),
    scanCount: data?.scanCount || 0,
    lastScanTime: data?.lastScanTime || null,
    isCalibrated: data?.isCalibrated || false,
    calibrationProgress: data?.calibrationProgress || 0,
    requiredScans: data?.requiredScans || DEFAULT_REQUIRED_SCANS,
    isLoading,
    error: error as Error | null,
    refetch,
  };
}

/**
 * Calculate risk level based on vital value and reference ranges
 */
export function calculateScanVitalsRisk(
  parameter: ScanVitalsParameter,
  value: number
): 'mild' | 'moderate' | 'high' {
  switch (parameter) {
    case 'HEART_RATE':
      if (value >= 60 && value <= 100) return 'mild';
      if ((value >= 50 && value < 60) || (value > 100 && value <= 110)) return 'moderate';
      return 'high';
      
    case 'HRV':
      if (value >= 30 && value <= 70) return 'mild';
      if ((value >= 15 && value < 30) || (value > 70 && value <= 100)) return 'moderate';
      return 'high';
      
    case 'RR':
      if (value >= 12 && value <= 20) return 'mild';
      if ((value >= 8 && value < 12) || (value > 20 && value <= 25)) return 'moderate';
      return 'high';
      
    case 'SYSTOLIC_BP':
      if (value < 120) return 'mild';
      if (value >= 120 && value < 140) return 'moderate';
      return 'high';
      
    case 'DIASTOLIC_BP':
      if (value < 80) return 'mild';
      if (value >= 80 && value < 90) return 'moderate';
      return 'high';
      
    case 'SPO2':
      if (value >= 95) return 'mild';
      if (value >= 90 && value < 95) return 'moderate';
      return 'high';
      
    case 'TEMPERATURE':
      if (value >= 97.0 && value <= 99.0) return 'mild';
      if ((value >= 95.0 && value < 97.0) || (value > 99.0 && value <= 100.4)) return 'moderate';
      return 'high';
      
    default:
      return 'moderate';
  }
}

/**
 * Get confidence level label from confidence score
 */
export function getScanConfidenceLevel(confidence: number): 'low' | 'fair' | 'good' | 'high' {
  if (confidence >= 0.85) return 'high';
  if (confidence >= 0.7) return 'good';
  if (confidence >= 0.5) return 'fair';
  return 'low';
}

/**
 * Get display label for parameter
 */
export function getScanVitalsLabel(parameter: ScanVitalsParameter): string {
  const labels: Record<ScanVitalsParameter, string> = {
    'HEART_RATE': 'Heart Rate',
    'HRV': 'HRV',
    'RR': 'Respiratory Rate',
    'SYSTOLIC_BP': 'Systolic BP',
    'DIASTOLIC_BP': 'Diastolic BP',
    'SPO2': 'SpO₂',
    'TEMPERATURE': 'Temperature',
  };
  return labels[parameter];
}

/**
 * Check if parameter is scan-inferred (HRV, RR)
 */
export function isScanInferredParameter(parameter: ScanVitalsParameter): boolean {
  return parameter === 'HRV' || parameter === 'RR';
}
