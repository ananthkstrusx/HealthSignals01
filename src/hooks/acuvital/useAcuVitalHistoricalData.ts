/**
 * Hook for fetching AcuVital historical data
 * 
 * Fetches from acuvital_outputs and acuvital_scans tables
 * with category grouping and period filtering
 */

import { useState, useEffect, useCallback, useMemo } from 'react';
import { supabase } from '@/integrations/supabase/client';

export type TimePeriod = '7d' | '30d' | '90d' | '1y' | 'custom';

export interface CustomDateRange {
  start: Date;
  end: Date;
}

export interface HistoricalDataPoint {
  date: string;
  timestamp: string;
  value: number | null;
  confidence: number | null;
  scanId: string;
}

export interface CategoryData {
  vitals: Record<string, HistoricalDataPoint[]>;
  metabolic: Record<string, HistoricalDataPoint[]>;
  electrolytes: Record<string, HistoricalDataPoint[]>;
  renal: Record<string, HistoricalDataPoint[]>;
  neuro: Record<string, HistoricalDataPoint[]>;
  respiratory: Record<string, HistoricalDataPoint[]>;
}

// Metric to category mapping
const METRIC_CATEGORIES: Record<string, keyof CategoryData> = {
  // Vitals - use exact DB metric_type values
  heart_rate: 'vitals',
  systolic_bp: 'vitals',
  diastolic_bp: 'vitals',
  spo2: 'vitals',
  temperature: 'vitals',
  respiratory_rate: 'vitals', // Added - matches DB metric_type
  hrv: 'vitals', // Added - matches DB metric_type (not hrv_rmssd)
  hrv_rmssd: 'vitals',
  hrv_sdnn: 'vitals',
  lf_hf_ratio: 'vitals',
  // Metabolic (Core 4 only - no hematocrit)
  hemoglobin: 'metabolic',
  hba1c: 'metabolic',
  glucose: 'metabolic',
  blood_glucose: 'metabolic',
  cholesterol: 'metabolic',
  total_cholesterol: 'metabolic',
  // Electrolytes
  sodium: 'electrolytes',
  potassium: 'electrolytes',
  chloride: 'electrolytes',
  calcium: 'electrolytes',
  magnesium: 'electrolytes',
  // Renal
  creatinine: 'renal',
  bun: 'renal',
  urea: 'renal',
  renal_stress_index: 'renal',
  // Neuro & Circadian
  circadian_rai: 'neuro',
  stress_level: 'neuro',
  fatigue: 'neuro',
  fall_risk: 'neuro',
  parkinsonian_cue: 'neuro',
  // Respiratory
  respiration_rate: 'respiratory',
  breathing_pattern: 'respiratory',
  respiratory_strain: 'respiratory',
};

function getDateRange(period: TimePeriod, customRange?: CustomDateRange): { start: Date; end: Date } {
  const end = new Date();
  let start: Date;

  switch (period) {
    case '7d':
      start = new Date(end.getTime() - 7 * 24 * 60 * 60 * 1000);
      break;
    case '30d':
      start = new Date(end.getTime() - 30 * 24 * 60 * 60 * 1000);
      break;
    case '90d':
      start = new Date(end.getTime() - 90 * 24 * 60 * 60 * 1000);
      break;
    case '1y':
      start = new Date(end.getTime() - 365 * 24 * 60 * 60 * 1000);
      break;
    case 'custom':
      if (customRange) {
        return { start: customRange.start, end: customRange.end };
      }
      start = new Date(end.getTime() - 30 * 24 * 60 * 60 * 1000);
      break;
    default:
      start = new Date(end.getTime() - 30 * 24 * 60 * 60 * 1000);
  }

  return { start, end };
}

export function useAcuVitalHistoricalData(
  userId: string | undefined,
  period: TimePeriod = '30d',
  customRange?: CustomDateRange
) {
  const [data, setData] = useState<CategoryData | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);

  const fetchData = useCallback(async () => {
    if (!userId) {
      setData(null);
      setIsLoading(false);
      return;
    }

    setIsLoading(true);
    setError(null);

    try {
      const { start, end } = getDateRange(period, customRange);

      // Fetch from acuvital_outputs joined with acuvital_scans
      const { data: outputs, error: outputsError } = await supabase
        .from('acuvital_outputs')
        .select(`
          id,
          metric_type,
          value,
          confidence_score,
          created_at,
          scan_id,
          acuvital_scans!inner (
            scan_timestamp,
            signal_quality_score
          )
        `)
        .eq('user_id', userId)
        .gte('created_at', start.toISOString())
        .lte('created_at', end.toISOString())
        .eq('is_suppressed', false)
        .order('created_at', { ascending: true });

      if (outputsError) throw outputsError;

      // Initialize category data structure
      const categoryData: CategoryData = {
        vitals: {},
        metabolic: {},
        electrolytes: {},
        renal: {},
        neuro: {},
        respiratory: {},
      };

      // Process outputs into categories
      outputs?.forEach((output) => {
        const category = METRIC_CATEGORIES[output.metric_type] || 'vitals';
        const scanData = output.acuvital_scans as { scan_timestamp: string; signal_quality_score: number | null } | null;
        
        if (!categoryData[category][output.metric_type]) {
          categoryData[category][output.metric_type] = [];
        }

        categoryData[category][output.metric_type].push({
          date: new Date(output.created_at || '').toLocaleDateString(),
          timestamp: output.created_at || '',
          value: output.value,
          confidence: output.confidence_score,
          scanId: output.scan_id || '',
        });
      });

      setData(categoryData);
    } catch (err) {
      console.error('Error fetching historical data:', err);
      setError(err as Error);
    } finally {
      setIsLoading(false);
    }
  }, [userId, period, customRange]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  // Get available metrics for a category
  const getAvailableMetrics = useCallback(
    (category: keyof CategoryData): string[] => {
      if (!data) return [];
      return Object.keys(data[category]).filter(
        (metric) => data[category][metric].length > 0
      );
    },
    [data]
  );

  // Get chart data for a specific metric
  const getMetricChartData = useCallback(
    (category: keyof CategoryData, metric: string): HistoricalDataPoint[] => {
      if (!data || !data[category][metric]) return [];
      return data[category][metric];
    },
    [data]
  );

  return {
    data,
    isLoading,
    error,
    refetch: fetchData,
    getAvailableMetrics,
    getMetricChartData,
  };
}
