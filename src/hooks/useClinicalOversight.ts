/**
 * useClinicalOversight — Wires the deterministic validation agent to the UI.
 * Async-safe: never blocks AcuVital One or any parent UI.
 * Fire-and-forget DB logging via behaviorLogger.
 */

import { useState, useCallback } from 'react';
import { runClinicalOversightValidation } from '@/services/clinical-oversight/agent/validator';
import { logValidation } from '@/services/clinical-oversight/audit/behaviorLogger';
import type { ValidationInput, ValidationOutput } from '@/services/clinical-oversight/agent/types';

interface UseClinicalOversightReturn {
  validationOutput: ValidationOutput | null;
  isValidating: boolean;
  error: string | null;
  triggerValidation: (input: ValidationInput) => Promise<void>;
  reset: () => void;
}

export function useClinicalOversight(): UseClinicalOversightReturn {
  const [validationOutput, setValidationOutput] = useState<ValidationOutput | null>(null);
  const [isValidating, setIsValidating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const triggerValidation = useCallback(async (input: ValidationInput) => {
    setIsValidating(true);
    setError(null);

    try {
      // Deterministic pure-TS computation — synchronous, no external calls
      const output = runClinicalOversightValidation(input);
      setValidationOutput(output);

      // Fire-and-forget DB log — never blocks UI
      logValidation(output, input.userId, input.scanId).catch((err) => {
        console.error('[useClinicalOversight] Logging failed silently:', err);
      });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Validation failed unexpectedly.';
      setError(message);
      console.error('[useClinicalOversight] Validation error:', err);
    } finally {
      setIsValidating(false);
    }
  }, []);

  const reset = useCallback(() => {
    setValidationOutput(null);
    setError(null);
    setIsValidating(false);
  }, []);

  return { validationOutput, isValidating, error, triggerValidation, reset };
}
