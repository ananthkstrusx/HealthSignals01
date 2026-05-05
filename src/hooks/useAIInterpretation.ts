import { useState, useCallback } from 'react';
import { toast } from 'sonner';

export interface InterpretationResult {
  summary: string;
  details: string[];
  recommendations: string[];
}

export const useAIInterpretation = (userId?: string) => {
  const [interpretation, setInterpretation] = useState<InterpretationResult | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [progress, setProgress] = useState({ status: '', percent: 0 });
  const [error, setError] = useState<string | null>(null);

  const generate = useCallback(async (data: any) => {
    // Legacy VitalFusion interpretation removed — use AcuVital AI panel instead
    toast.info('AI interpretation is available through AcuVital One');
  }, [userId]);

  const clearInterpretation = useCallback(() => {
    setInterpretation(null);
    setError(null);
  }, []);

  return { interpretation, isLoading, progress, error, generate, clearInterpretation };
};
