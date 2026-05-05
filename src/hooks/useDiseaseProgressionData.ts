
import { useState, useEffect } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { DiseaseProgressionSettings } from '@/models/aiDiseaseProgressionTypes';
import { useCVDData } from './disease-progression/useCVDData';
import { useLiverData } from './disease-progression/useLiverData';
import { usePrediabetesData } from './disease-progression/usePrediabetesData';
import { useCOPDData } from './disease-progression/useCOPDData';
import { useCKDData } from './disease-progression/useCKDData';

/**
 * Main hook that combines all disease progression data hooks
 */
export function useDiseaseProgressionData(
  settings: DiseaseProgressionSettings | null,
  timeframe: string
) {
  const { user } = useAuth();
  const userId = user?.id;
  
  // Use individual specialized hooks
  const { data: cvdData, isLoading: cvdLoading } = useCVDData(
    userId, 
    timeframe, 
    settings?.cvd && typeof settings.cvd === 'object' ? settings.cvd.enabled : false
  );
  
  const { data: liverData, isLoading: liverLoading } = useLiverData(
    userId, 
    timeframe, 
    settings?.liver && typeof settings.liver === 'object' ? settings.liver.enabled : false
  );
  
  const { data: prediabetesData, isLoading: prediabetesLoading } = usePrediabetesData(
    userId, 
    timeframe, 
    settings?.prediabetes && typeof settings.prediabetes === 'object' ? settings.prediabetes.enabled : false
  );
  
  const { data: copdData, isLoading: copdLoading } = useCOPDData(
    userId, 
    timeframe, 
    settings?.copd && typeof settings.copd === 'object' ? settings.copd.enabled : false
  );
  
  const { data: ckdData, isLoading: ckdLoading } = useCKDData(
    userId, 
    timeframe, 
    settings?.ckd && typeof settings.ckd === 'object' ? settings.ckd.enabled : false
  );
  
  // Combine loading states
  const isLoading = cvdLoading || liverLoading || prediabetesLoading || copdLoading || ckdLoading;

  return {
    isLoading,
    cvdData,
    liverData,
    prediabetesData,
    copdData,
    ckdData
  };
}
