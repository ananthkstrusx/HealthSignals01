
import { useState, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { getParameterRange, isParameterOutOfRange } from '@/utils/biomarkerRanges';

interface RedFlag {
  id: string;
  user_id: string;
  reading_id: string;
  parameter_name: string;
  parameter_value: number;
  parameter_type: 'vital' | 'biomarker';
  flag_reason: string;
  normal_range_min?: number;
  normal_range_max?: number;
  flagged_at: string;
}

export const useRedFlags = (userId?: string) => {
  const [redFlags, setRedFlags] = useState<RedFlag[]>([]);
  const [isLoading, setIsLoading] = useState(false);

  const checkAndFlagParameter = useCallback(async (
    readingId: string,
    parameterName: string,
    parameterValue: number,
    parameterType: 'vital' | 'biomarker'
  ) => {
    if (!userId) return false;

    // Get the range from our updated biomarker ranges
    const range = getParameterRange(parameterName, parameterType);
    if (!range) return false;

    const isOutOfRange = isParameterOutOfRange(parameterValue, parameterName, parameterType);
    
    if (!isOutOfRange) return false;

    // Determine severity for BP specifically
    let flagReason = '';
    let severity = 'elevated';
    
    const normalizedParam = parameterName.toLowerCase();
    
    // Check for hypertensive crisis in BP readings
    if (normalizedParam.includes('systolic') || normalizedParam === 'systolicbp' || normalizedParam === 'blood_pressure_systolic') {
      if (parameterValue > 220) {
        severity = 'hypertensive_emergency';
        flagReason = `HYPERTENSIVE EMERGENCY: ${parameterValue} mmHg (>220) - CALL 911 IMMEDIATELY`;
      } else if (parameterValue > 180) {
        severity = 'hypertensive_urgency';
        flagReason = `HYPERTENSIVE CRISIS: ${parameterValue} mmHg (>180) - Seek emergency care within 1-2 hours`;
      } else if (parameterValue >= 140) {
        severity = 'stage2_hypertension';
        flagReason = `Stage 2 Hypertension: ${parameterValue} mmHg (≥140) - Consult physician`;
      } else if (parameterValue >= 130) {
        severity = 'stage1_hypertension';
        flagReason = `Stage 1 Hypertension: ${parameterValue} mmHg (≥130) - Monitor regularly`;
      }
    } else if (normalizedParam.includes('diastolic') || normalizedParam === 'diastolicbp' || normalizedParam === 'blood_pressure_diastolic') {
      if (parameterValue > 140) {
        severity = 'hypertensive_emergency';
        flagReason = `HYPERTENSIVE EMERGENCY: ${parameterValue} mmHg (>140) - CALL 911 IMMEDIATELY`;
      } else if (parameterValue > 120) {
        severity = 'hypertensive_urgency';
        flagReason = `HYPERTENSIVE CRISIS: ${parameterValue} mmHg (>120) - Seek emergency care within 1-2 hours`;
      } else if (parameterValue >= 90) {
        severity = 'stage2_hypertension';
        flagReason = `Stage 2 Hypertension: ${parameterValue} mmHg (≥90) - Consult physician`;
      } else if (parameterValue >= 80) {
        severity = 'stage1_hypertension';
        flagReason = `Stage 1 Hypertension: ${parameterValue} mmHg (≥80) - Monitor regularly`;
      }
    }
    
    // Default flag reason for non-BP parameters
    if (!flagReason) {
      flagReason = parameterValue < range.min 
        ? `Below normal range (< ${range.min} ${range.unit})`
        : `Above normal range (> ${range.max} ${range.unit}) - RED FLAG`;
    }

    try {
      const { error } = await supabase
        .from('biomarker_red_flags')
        .insert({
          user_id: userId,
          reading_id: readingId,
          parameter_name: parameterName,
          parameter_value: parameterValue,
          parameter_type: parameterType,
          flag_reason: flagReason,
          normal_range_min: range.min,
          normal_range_max: range.max
        });

      if (error) {
        console.error('Error creating red flag:', error);
        return false;
      }

      const logSymbol = severity === 'hypertensive_emergency' ? '🚨🚨🚨' : 
                        severity === 'hypertensive_urgency' ? '🚨🚨' : '🚩';
      console.log(`${logSymbol} ${flagReason}`);
      return true;
    } catch (error) {
      console.error('Error in checkAndFlagParameter:', error);
      return false;
    }
  }, [userId]);

  const getRedFlags = useCallback(async (readingId?: string) => {
    if (!userId) return;

    setIsLoading(true);
    try {
      let query = supabase
        .from('biomarker_red_flags')
        .select('*')
        .eq('user_id', userId)
        .order('flagged_at', { ascending: false });

      if (readingId) {
        query = query.eq('reading_id', readingId);
      }

      const { data, error } = await query;

      if (error) {
        console.error('Error fetching red flags:', error);
        return;
      }

      const typedData: RedFlag[] = (data || []).map(item => ({
        ...item,
        parameter_type: item.parameter_type as 'vital' | 'biomarker'
      }));

      setRedFlags(typedData);
    } catch (error) {
      console.error('Error in getRedFlags:', error);
    } finally {
      setIsLoading(false);
    }
  }, [userId]);

  const isParameterFlagged = useCallback((parameterName: string, readingId?: string) => {
    if (!readingId) return false;
    return redFlags.some(flag => 
      flag.parameter_name === parameterName && flag.reading_id === readingId
    );
  }, [redFlags]);

  const getParameterFlag = useCallback((parameterName: string, readingId?: string) => {
    if (!readingId) return null;
    return redFlags.find(flag => 
      flag.parameter_name === parameterName && flag.reading_id === readingId
    ) || null;
  }, [redFlags]);

  return {
    redFlags,
    isLoading,
    checkAndFlagParameter,
    getRedFlags,
    isParameterFlagged,
    getParameterFlag
  };
};
