
import { getCKDRiskData } from '@/services/diseaseProgression/ckdService';
import { AICKDRiskModel } from '@/models/aiDiseaseProgressionTypes';
import { useAIDiseaseData } from './useAIDiseaseData';
import { CKDDataHookResult } from './types';

/**
 * Hook to load CKD risk data
 */
export function useCKDData(
  userId: string | undefined, 
  timeframe: string, 
  enabled: boolean
): CKDDataHookResult {
  const result = useAIDiseaseData<AICKDRiskModel>(
    userId,
    timeframe,
    enabled,
    getCKDRiskData,
    'CKD'
  );
  
  // Add error property to satisfy CKDDataHookResult type
  return {
    ...result,
    error: null
  };
}
