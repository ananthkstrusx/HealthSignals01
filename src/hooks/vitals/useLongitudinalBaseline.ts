/**
 * React hook for longitudinal physiological baseline analysis.
 * Wraps LongitudinalBaselineEngine with loading/error states.
 */

import { useState, useEffect, useCallback, useRef } from 'react';
import { useAuth } from '@/hooks/useAuth';
import {
  LongitudinalBaselineEngine,
  LongitudinalBaselineResult,
  BaselineStatus,
} from '@/services/vitals/longitudinalBaselineEngine';

interface UseLongitudinalBaselineReturn {
  result: LongitudinalBaselineResult | null;
  isLoading: boolean;
  error: string | null;
  baselineStatus: BaselineStatus;
  refresh: () => void;
}

export function useLongitudinalBaseline(): UseLongitudinalBaselineReturn {
  const { user } = useAuth();
  const [result, setResult] = useState<LongitudinalBaselineResult | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const engineRef = useRef(new LongitudinalBaselineEngine());

  const runAnalysis = useCallback(async () => {
    if (!user?.id) return;

    setIsLoading(true);
    setError(null);

    try {
      const analysisResult = await engineRef.current.analyze(user.id);
      setResult(analysisResult);
    } catch (err) {
      console.error('[LongitudinalBaseline] Analysis failed:', err);
      setError(err instanceof Error ? err.message : 'Analysis failed');
    } finally {
      setIsLoading(false);
    }
  }, [user?.id]);

  useEffect(() => {
    runAnalysis();
  }, [runAnalysis]);

  return {
    result,
    isLoading,
    error,
    baselineStatus: result?.baselineStatus ?? 'initializing',
    refresh: runAnalysis,
  };
}
