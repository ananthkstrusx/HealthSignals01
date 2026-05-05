/**
 * VitalFusion Stability Engine (VFSE) React Hook
 * Provides React integration for signal stabilization
 */

import { useState, useCallback } from 'react';
import { 
  vfseService, 
  VFSERawSignals, 
  VFSEEnvironment, 
  VFSEResult 
} from '@/services/vitalfusion/vfseService';
import { secureLog } from '@/utils/secureLogger';

interface UseVFSEOptions {
  autoStabilize?: boolean;
}

interface UseVFSEReturn {
  stabilize: (
    userId: string,
    rawSignals: VFSERawSignals,
    environment: VFSEEnvironment,
    scanId?: string
  ) => Promise<VFSEResult | null>;
  lastResult: VFSEResult | null;
  isStabilizing: boolean;
  error: string | null;
  baseline: any | null;
  fetchBaseline: (userId: string) => Promise<void>;
  checkCalibration: () => Promise<{
    needsCalibration: boolean;
    lastCalibration?: string;
    qualityScore?: number;
  }>;
}

export function useVFSE(options: UseVFSEOptions = {}): UseVFSEReturn {
  const [lastResult, setLastResult] = useState<VFSEResult | null>(null);
  const [isStabilizing, setIsStabilizing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [baseline, setBaseline] = useState<any | null>(null);

  const stabilize = useCallback(async (
    userId: string,
    rawSignals: VFSERawSignals,
    environment: VFSEEnvironment,
    scanId?: string
  ): Promise<VFSEResult | null> => {
    setIsStabilizing(true);
    setError(null);

    try {
      secureLog.log('🔧 useVFSE: Starting stabilization...');
      
      const result = await vfseService.stabilizeSignals(
        userId,
        rawSignals,
        environment,
        scanId
      );

      if (result) {
        setLastResult(result);
        secureLog.log('✅ useVFSE: Stabilization complete', {
          confidence: result.qualityScores.overallConfidence,
        });
      } else {
        setError('Stabilization returned no result');
      }

      return result;
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Stabilization failed';
      setError(message);
      secureLog.error('useVFSE error:', err);
      return null;
    } finally {
      setIsStabilizing(false);
    }
  }, []);

  const fetchBaseline = useCallback(async (userId: string) => {
    try {
      const data = await vfseService.getPersonalBaseline(userId);
      setBaseline(data);
    } catch (err) {
      secureLog.error('Failed to fetch baseline:', err);
    }
  }, []);

  const checkCalibration = useCallback(async () => {
    return vfseService.checkDeviceCalibration();
  }, []);

  return {
    stabilize,
    lastResult,
    isStabilizing,
    error,
    baseline,
    fetchBaseline,
    checkCalibration,
  };
}

export default useVFSE;
