/**
 * Hook to check coefficient deployment status
 * Returns current coefficient version and deployment info
 */

import { useState, useEffect, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { coefficientLoaderService } from '@/services/acuvital/CoefficientLoaderService';
import type { LearnedCoefficientBundle } from '@/services/acuvital/syntheticPipeline/SyntheticToCoefficientsService';

export interface CoefficientDeploymentStatus {
  isLoading: boolean;
  hasDeployed: boolean;
  isDefault: boolean;
  version: string;
  deployedAt: string | null;
  maxSubgroupDelta: number | null;
  fairnessValidated: boolean;
}

export function useCoefficientDeploymentStatus(userId: string | null) {
  const [status, setStatus] = useState<CoefficientDeploymentStatus>({
    isLoading: true,
    hasDeployed: false,
    isDefault: true,
    version: 'AV1-COEF-DEFAULT',
    deployedAt: null,
    maxSubgroupDelta: null,
    fairnessValidated: false,
  });

  const refresh = useCallback(async () => {
    if (!userId) {
      setStatus(prev => ({ ...prev, isLoading: false }));
      return;
    }

    try {
      // Fetch active coefficients from database
      const { data, error } = await supabase
        .from('acuvital_learned_coefficients')
        .select('*')
        .eq('user_id', userId)
        .eq('is_active', true)
        .maybeSingle();

      if (error) {
        console.error('Error fetching coefficient status:', error);
        setStatus(prev => ({ ...prev, isLoading: false }));
        return;
      }

      if (data) {
        setStatus({
          isLoading: false,
          hasDeployed: true,
          isDefault: false,
          version: data.coefficient_version,
          deployedAt: data.deployed_at,
          maxSubgroupDelta: data.max_subgroup_delta,
          fairnessValidated: data.fairness_validated,
        });
        
        // Also refresh the cache in case it's stale
        await coefficientLoaderService.refreshCache(userId);
      } else {
        setStatus({
          isLoading: false,
          hasDeployed: false,
          isDefault: true,
          version: 'AV1-COEF-DEFAULT',
          deployedAt: null,
          maxSubgroupDelta: null,
          fairnessValidated: false,
        });
      }
    } catch (err) {
      console.error('Failed to check coefficient status:', err);
      setStatus(prev => ({ ...prev, isLoading: false }));
    }
  }, [userId]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  return { ...status, refresh };
}
