/**
 * Hook for accessing time-aware biomarker intelligence
 * Provides context classification and threshold management
 */

import { useMemo } from 'react';
import { 
  processTimeAwareBiomarkers,
  type TimeContextInput,
  type TimeAwareBiomarkerReading 
} from '@/services/forecura/timeAwareBiomarkerEngine';
import type { BiomarkerReading } from './types';

interface UseTimeAwareBiomarkersOptions {
  lastMealTime?: Date;
  sleepStartTime?: Date;
  wakeTime?: Date;
}

export function useTimeAwareBiomarkers(
  biomarkerReading: BiomarkerReading | null,
  options: UseTimeAwareBiomarkersOptions = {}
) {
  const timeAwareData = useMemo<TimeAwareBiomarkerReading | null>(() => {
    if (!biomarkerReading) return null;

    // Combine vitals and biomarkers
    const allBiomarkers = {
      heart_rate: biomarkerReading.vitals?.heart_rate || biomarkerReading.biomarkers?.heart_rate,
      systolic_bp: biomarkerReading.vitals?.systolic_bp || biomarkerReading.biomarkers?.systolic_bp,
      diastolic_bp: biomarkerReading.vitals?.diastolic_bp || biomarkerReading.biomarkers?.diastolic_bp,
      respiration_rate: biomarkerReading.vitals?.respiration_rate || biomarkerReading.biomarkers?.respiration_rate,
      oxygen_saturation: biomarkerReading.vitals?.oxygen_saturation,
      spO2: biomarkerReading.biomarkers?.spO2,
      blood_glucose: biomarkerReading.biomarkers?.blood_glucose,
      hemoglobin: biomarkerReading.biomarkers?.hemoglobin,
      hbA1c: biomarkerReading.biomarkers?.hbA1c,
      total_cholesterol: biomarkerReading.biomarkers?.total_cholesterol,
      triglycerides: biomarkerReading.research_biomarkers?.triglycerides,
      bilirubin: biomarkerReading.biomarkers?.bilirubin
    };

    // Remove undefined values
    const cleanedBiomarkers = Object.fromEntries(
      Object.entries(allBiomarkers).filter(([_, v]) => v !== undefined)
    ) as Record<string, number>;

    const timeContextInput: TimeContextInput = {
      systemTime: new Date(biomarkerReading.scan_date),
      userTimeZone: Intl.DateTimeFormat().resolvedOptions().timeZone,
      lastMealTime: options.lastMealTime,
      sleepStartTime: options.sleepStartTime,
      wakeTime: options.wakeTime
    };

    return processTimeAwareBiomarkers(cleanedBiomarkers, timeContextInput);
  }, [biomarkerReading, options.lastMealTime, options.sleepStartTime, options.wakeTime]);

  const timeContext = useMemo(() => {
    return timeAwareData?.time_context || null;
  }, [timeAwareData]);

  const biomarkersWithContext = useMemo(() => {
    return timeAwareData?.biomarkers || [];
  }, [timeAwareData]);

  const circadianMetadata = useMemo(() => {
    return timeAwareData?.circadian_metadata || null;
  }, [timeAwareData]);

  // Helper to get specific biomarker with context
  const getBiomarkerWithContext = (name: string) => {
    return biomarkersWithContext.find(b => b.name === name) || null;
  };

  // Helper to get all abnormal biomarkers
  const getAbnormalBiomarkers = () => {
    return biomarkersWithContext.filter(b => 
      b.status !== 'Normal' && b.status !== 'Borderline'
    );
  };

  // Helper to get critical biomarkers
  const getCriticalBiomarkers = () => {
    return biomarkersWithContext.filter(b => b.status === 'Critical');
  };

  return {
    timeAwareData,
    timeContext,
    biomarkersWithContext,
    circadianMetadata,
    getBiomarkerWithContext,
    getAbnormalBiomarkers,
    getCriticalBiomarkers
  };
}
