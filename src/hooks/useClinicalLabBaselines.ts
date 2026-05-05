/**
 * Hook to fetch clinical lab baseline values from the single source of truth.
 * Pulls from laboratory_results joined with laboratory_tests for metabolic parameters.
 * Falls back to clinical_lab_baseline if available.
 */

import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';

export type MetabolicParameter = 'HB' | 'GLUCOSE' | 'HBA1C' | 'CHOLESTEROL';

export interface ClinicalLabBaseline {
  parameter: MetabolicParameter;
  value: number;
  unit: string;
  testDate: string;
  sourceTable: string;
  isValid: boolean;
}

export interface ClinicalLabBaselinesResult {
  baselines: Map<MetabolicParameter, ClinicalLabBaseline>;
  isLoading: boolean;
  error: Error | null;
  refetch: () => void;
}

// Mapping from laboratory_tests names to our parameter codes
const TEST_NAME_TO_PARAMETER: Record<string, MetabolicParameter> = {
  'Hemoglobin': 'HB',
  'Glucose': 'GLUCOSE',
  'Fasting Glucose': 'GLUCOSE',
  'HbA1c': 'HBA1C',
  'Cholesterol': 'CHOLESTEROL',
  'Total Cholesterol': 'CHOLESTEROL',
};

const METABOLIC_TEST_NAMES = Object.keys(TEST_NAME_TO_PARAMETER);

export function useClinicalLabBaselines(userId: string | undefined): ClinicalLabBaselinesResult {
  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ['clinical-lab-baselines', userId],
    queryFn: async (): Promise<Map<MetabolicParameter, ClinicalLabBaseline>> => {
      if (!userId) {
        return new Map();
      }

      const baselines = new Map<MetabolicParameter, ClinicalLabBaseline>();

      // First try: fetch from laboratory_results joined with laboratory_tests
      const { data: labResults, error: labError } = await supabase
        .from('laboratory_results')
        .select(`
          id,
          numeric_value,
          unit,
          test_date,
          laboratory_tests!inner (
            name
          )
        `)
        .eq('user_id', userId)
        .not('numeric_value', 'is', null)
        .order('test_date', { ascending: false });

      if (!labError && labResults && labResults.length > 0) {
        // Group by parameter, take the most recent for each
        const seenParameters = new Set<MetabolicParameter>();
        
        for (const row of labResults) {
          const testName = (row.laboratory_tests as any)?.name;
          if (!testName) continue;
          
          const parameter = TEST_NAME_TO_PARAMETER[testName];
          if (!parameter || seenParameters.has(parameter)) continue;
          
          seenParameters.add(parameter);
          baselines.set(parameter, {
            parameter,
            value: Number(row.numeric_value),
            unit: row.unit || getDefaultUnit(parameter),
            testDate: row.test_date,
            sourceTable: 'laboratory_results',
            isValid: true,
          });
        }
      }

      // Fallback: check clinical_lab_baseline for any missing parameters
      const missingParams = (['HB', 'GLUCOSE', 'HBA1C', 'CHOLESTEROL'] as MetabolicParameter[])
        .filter(p => !baselines.has(p));
      
      if (missingParams.length > 0) {
        const { data: baselineRows } = await supabase
          .from('clinical_lab_baseline')
          .select('parameter, value, unit, test_date, source_table, is_valid')
          .eq('user_id', userId)
          .eq('is_valid', true)
          .in('parameter', missingParams);

        for (const row of baselineRows || []) {
          if (missingParams.includes(row.parameter as MetabolicParameter)) {
            baselines.set(row.parameter as MetabolicParameter, {
              parameter: row.parameter as MetabolicParameter,
              value: row.value,
              unit: row.unit,
              testDate: row.test_date,
              sourceTable: row.source_table,
              isValid: row.is_valid,
            });
          }
        }
      }

      return baselines;
    },
    enabled: !!userId,
    staleTime: 5 * 60 * 1000, // 5 minutes
    gcTime: 10 * 60 * 1000, // 10 minutes
  });

  return {
    baselines: data || new Map(),
    isLoading,
    error: error as Error | null,
    refetch,
  };
}

function getDefaultUnit(parameter: MetabolicParameter): string {
  switch (parameter) {
    case 'HB': return 'g/dL';
    case 'GLUCOSE': return 'mg/dL';
    case 'HBA1C': return '%';
    case 'CHOLESTEROL': return 'mg/dL';
  }
}

/**
 * Helper to check if a parameter has a valid calibration baseline
 */
export function hasCalibration(
  baselines: Map<MetabolicParameter, ClinicalLabBaseline>,
  parameter: MetabolicParameter
): boolean {
  const baseline = baselines.get(parameter);
  return !!baseline && baseline.isValid;
}

/**
 * Get confidence level based on baseline recency
 * Returns: 'low' | 'fair' | 'good' | 'high'
 */
export function getCalibrationConfidence(
  baseline: ClinicalLabBaseline | undefined
): 'low' | 'fair' | 'good' | 'high' {
  if (!baseline) return 'low';

  const testDate = new Date(baseline.testDate);
  const now = new Date();
  const daysSinceTest = Math.floor((now.getTime() - testDate.getTime()) / (1000 * 60 * 60 * 24));

  // Very recent tests (< 7 days) = high confidence
  if (daysSinceTest < 7) return 'high';
  // Recent tests (7-30 days) = good confidence
  if (daysSinceTest < 30) return 'good';
  // Moderate age (30-90 days) = fair confidence
  if (daysSinceTest < 90) return 'fair';
  // Older tests = low confidence
  return 'low';
}
