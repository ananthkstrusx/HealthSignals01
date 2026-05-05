/**
 * AcuVital One - Scan-Based Biomarkers Hook
 * Uses AcuVital schema for proprietary biomarker estimation
 * PURGED: All vitalfusion_v2_* references removed
 * 
 * Parameters covered (longitudinal only):
 * - Metabolic: Hemoglobin, HbA1c, Glucose, Cholesterol
 * - Electrolytes: Sodium, Potassium, Calcium, Magnesium, Chloride (research mode)
 * - Renal: Creatinine proxy, renal stress index
 */

import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';

export type BiomarkerCategory = 'metabolic' | 'electrolyte' | 'renal';

export interface ScanBiomarkerValue {
  parameter: string;
  currentValue: number;
  baselineValue?: number;
  unit: string;
  confidence: number;
  scanTimestamp: string;
  source: 'scan' | 'baseline_only';
  mlEnhanced: boolean;
  displayEligibility: 'hide' | 'trend_only' | 'numeric';
}

export interface ScanCalibrationStatus {
  scanCount: number;
  requiredScans: number;
  isCalibrated: boolean;
  calibrationProgress: number;
  lastScanDate?: string;
}

export interface ScanBasedBiomarkersResult {
  biomarkers: Map<string, ScanBiomarkerValue>;
  calibration: ScanCalibrationStatus;
  isLoading: boolean;
  error: Error | null;
  refetch: () => void;
}

// Default required scans for calibration
const DEFAULT_REQUIRED_SCANS = 10;

// Default units for parameters
const DEFAULT_UNITS: Record<string, string> = {
  'HB': 'g/dL',
  'GLUCOSE': 'mg/dL',
  'HBA1C': '%',
  'CHOLESTEROL': 'mg/dL',
  'NA': 'mEq/L',
  'K': 'mEq/L',
  'CA': 'mg/dL',
  'MG': 'mg/dL',
  'CL': 'mEq/L',
  'CREATININE': 'mg/dL',
  'BUN': 'mg/dL',
  'EGFR': 'mL/min/1.73m²',
};

// Map domain to category
const DOMAIN_TO_CATEGORY: Record<BiomarkerCategory, string> = {
  'metabolic': 'metabolic',
  'electrolyte': 'electrolytes',
  'renal': 'renal',
};

// Map metric types to category
const CATEGORY_PARAMS: Record<BiomarkerCategory, string[]> = {
  'metabolic': ['HB', 'GLUCOSE', 'HBA1C', 'CHOLESTEROL', 'hemoglobin', 'glucose', 'hba1c', 'cholesterol'],
  'electrolyte': ['NA', 'K', 'CA', 'MG', 'CL', 'sodium', 'potassium', 'calcium', 'magnesium', 'chloride'],
  'renal': ['CREATININE', 'BUN', 'EGFR', 'creatinine', 'bun', 'egfr'],
};

export function useScanBasedBiomarkers(
  userId: string | undefined, 
  category: BiomarkerCategory
): ScanBasedBiomarkersResult {
  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ['scan-based-biomarkers-acuvital', userId, category],
    queryFn: async () => {
      if (!userId) {
        return {
          biomarkers: new Map<string, ScanBiomarkerValue>(),
          calibration: {
            scanCount: 0,
            requiredScans: DEFAULT_REQUIRED_SCANS,
            isCalibrated: false,
            calibrationProgress: 0,
          },
        };
      }

      const biomarkers = new Map<string, ScanBiomarkerValue>();
      
      // 1. Fetch scan count from AcuVital schema
      const { count: scanCount } = await supabase
        .from('acuvital_scans')
        .select('*', { count: 'exact', head: true })
        .eq('user_id', userId)
        .eq('sqi_threshold_passed', true);
      
      const totalScans = scanCount || 0;
      const requiredScans = DEFAULT_REQUIRED_SCANS;
      const isCalibrated = totalScans >= requiredScans;
      const calibrationProgress = Math.min(100, (totalScans / requiredScans) * 100);
      
      // 2. Fetch latest scan with outputs
      const { data: latestScan } = await supabase
        .from('acuvital_scans')
        .select('id, scan_timestamp')
        .eq('user_id', userId)
        .eq('sqi_threshold_passed', true)
        .order('scan_timestamp', { ascending: false })
        .limit(1)
        .maybeSingle();
      
      if (latestScan) {
        // 3. Fetch outputs for this scan by domain
        const targetDomain = DOMAIN_TO_CATEGORY[category];
        
        const { data: outputs } = await supabase
          .from('acuvital_outputs')
          .select('metric_type, value, confidence_score, display_eligibility')
          .eq('scan_id', latestScan.id)
          .eq('domain', targetDomain);
        
        if (outputs) {
          const paramsForCategory = CATEGORY_PARAMS[category];
          
          for (const output of outputs) {
            const param = output.metric_type.toUpperCase();
            const paramLower = output.metric_type.toLowerCase();
            
            // Check if this param belongs to the requested category
            if ((paramsForCategory.includes(param) || paramsForCategory.includes(paramLower)) && output.value !== null) {
              const normalizedParam = param.replace('_', '');
              biomarkers.set(normalizedParam, {
                parameter: normalizedParam,
                currentValue: output.value,
                unit: DEFAULT_UNITS[normalizedParam] || DEFAULT_UNITS[param] || '',
                confidence: output.confidence_score || 0.5,
                scanTimestamp: latestScan.scan_timestamp,
                source: 'scan',
                mlEnhanced: true,
                displayEligibility: output.display_eligibility as 'hide' | 'trend_only' | 'numeric'
              });
            }
          }
        }
      }
      
      return {
        biomarkers,
        calibration: {
          scanCount: totalScans,
          requiredScans,
          isCalibrated,
          calibrationProgress,
          lastScanDate: latestScan?.scan_timestamp,
        },
      };
    },
    enabled: !!userId,
    staleTime: 2 * 60 * 1000,
    gcTime: 5 * 60 * 1000,
  });
  
  return {
    biomarkers: data?.biomarkers || new Map(),
    calibration: data?.calibration || {
      scanCount: 0,
      requiredScans: DEFAULT_REQUIRED_SCANS,
      isCalibrated: false,
      calibrationProgress: 0,
    },
    isLoading,
    error: error as Error | null,
    refetch,
  };
}

/**
 * Get confidence level label
 */
export function getScanConfidenceLevel(confidence: number): 'low' | 'fair' | 'good' | 'high' {
  if (confidence >= 0.85) return 'high';
  if (confidence >= 0.70) return 'good';
  if (confidence >= 0.55) return 'fair';
  return 'low';
}
