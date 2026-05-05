
import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';

interface ReferenceRange {
  id: string;
  biomarker_name: string;
  min_value: number | null;
  max_value: number | null;
  unit: string | null;
  gender: string | null;
  age_range_min: number | null;
  age_range_max: number | null;
  interpretation_normal: string;
  interpretation_low: string;
  interpretation_high: string;
}

interface RangeStatus {
  status: 'normal' | 'low' | 'high' | 'unknown';
  message: string;
  isRedFlag: boolean;
  range?: ReferenceRange;
}

export const useReferenceRanges = () => {
  const [referenceRanges, setReferenceRanges] = useState<ReferenceRange[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    fetchReferenceRanges();
  }, []);

  const fetchReferenceRanges = async () => {
    try {
      const { data, error } = await supabase
        .from('biomarker_reference_ranges')
        .select('*')
        .order('biomarker_name');

      if (error) {
        console.error('Error fetching reference ranges:', error);
        return;
      }

      setReferenceRanges(data || []);
    } catch (error) {
      console.error('Error:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const checkValueAgainstRange = (biomarkerName: string, value: number): RangeStatus => {
    // Map common biomarker keys to database names
    const biomarkerMapping: Record<string, string> = {
      pulse: 'heart_rate',
      heart_rate: 'heart_rate',
      spO2: 'oxygen_saturation',
      oxygen_saturation: 'oxygen_saturation',
      respirationRate: 'respiration_rate',
      respiration_rate: 'respiration_rate',
      systolicBP: 'systolic_bp',
      systolic_bp: 'systolic_bp',
      diastolicBP: 'diastolic_bp',
      diastolic_bp: 'diastolic_bp',
      hemoglobin: 'hemoglobin',
      hbA1c: 'hba1c',
      totalCholesterol: 'total_cholesterol',
      total_cholesterol: 'total_cholesterol',
      bloodGlucose: 'blood_glucose',
      blood_glucose: 'blood_glucose',
      bilirubin: 'bilirubin'
    };

    const mappedName = biomarkerMapping[biomarkerName] || biomarkerName;
    const range = referenceRanges.find(r => r.biomarker_name === mappedName);

    if (!range) {
      return {
        status: 'unknown',
        message: 'Reference range not available',
        isRedFlag: false
      };
    }

    if (range.min_value !== null && value < range.min_value) {
      return {
        status: 'low',
        message: range.interpretation_low,
        isRedFlag: true,
        range
      };
    }

    if (range.max_value !== null && value > range.max_value) {
      return {
        status: 'high',
        message: range.interpretation_high,
        isRedFlag: true,
        range
      };
    }

    return {
      status: 'normal',
      message: range.interpretation_normal,
      isRedFlag: false,
      range
    };
  };

  return {
    referenceRanges,
    isLoading,
    checkValueAgainstRange
  };
};
