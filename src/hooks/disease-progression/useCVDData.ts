
import { getCVDRiskData } from '@/services/aiDiseaseProgressionService';
import { AICVDRiskModel } from '@/models/aiDiseaseProgressionTypes';
import { useAIDiseaseData } from './useAIDiseaseData';
import { CVDDataHookResult } from './types';

/**
 * Hook to load CVD risk data
 */
export function useCVDData(
  userId: string | undefined, 
  timeframe: string, 
  enabled: boolean
): CVDDataHookResult {
  const result = useAIDiseaseData<AICVDRiskModel>(
    userId,
    timeframe,
    enabled,
    getCVDRiskData,
    'CVD'
  );
  
  // Add error property to satisfy CVDDataHookResult type
  return {
    ...result,
    error: null
  };
}
