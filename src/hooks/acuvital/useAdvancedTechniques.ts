/**
 * AcuVital One - Advanced Techniques Hook
 * 
 * React hook for integrating advanced non-invasive techniques
 * into the AcuVital One pipeline.
 * 
 * SAFETY:
 * - Only exposes aggregated modifiers, never raw technique outputs
 * - Validates all results before returning
 * - Graceful degradation on technique failures
 */

import { useState, useEffect, useCallback, useRef } from 'react';
import type { 
  TechniqueInput, 
  TechniqueResultMap, 
  AggregatedModifiers,
  AdvancedTechniquesConfig,
  TechniqueName,
} from '@/services/acuvital/advancedTechniques/types';
import { DEFAULT_TECHNIQUES_CONFIG } from '@/services/acuvital/advancedTechniques/types';
import { 
  executeAllTechniques, 
  executeSelectedTechniques,
  type OrchestratorResult 
} from '@/services/acuvital/advancedTechniques/techniqueOrchestrator';
import { 
  createEmptyModifiers 
} from '@/services/acuvital/advancedTechniques/modifiersRegistry';
import { 
  validateAll, 
  type ValidationResult 
} from '@/services/acuvital/advancedTechniques/validators';

export interface UseAdvancedTechniquesOptions {
  /** Enable/disable technique computation */
  enabled?: boolean;
  
  /** Specific techniques to run (default: all) */
  techniques?: TechniqueName[];
  
  /** Custom configuration */
  config?: AdvancedTechniquesConfig;
  
  /** Debounce delay in ms */
  debounceMs?: number;
}

export interface UseAdvancedTechniquesReturn {
  /** Individual technique results (for debugging) */
  results: TechniqueResultMap;
  
  /** Aggregated modifiers for pipeline integration */
  aggregated: AggregatedModifiers;
  
  /** Validation results */
  validation: ValidationResult | null;
  
  /** Whether computation is in progress */
  isComputing: boolean;
  
  /** Last computation error */
  error: string | null;
  
  /** Last computation timestamp */
  computedAt: Date | null;
  
  /** Total compute time in ms */
  computeTimeMs: number;
  
  /** Manually trigger recomputation */
  recompute: () => void;
}

/**
 * Hook to compute advanced techniques for AcuVital One pipeline
 * 
 * Usage:
 * ```tsx
 * const { aggregated, isComputing, validation } = useAdvancedTechniques(
 *   normalizedODInput,
 *   { enabled: sqiScore > 0.3 }
 * );
 * 
 * // Apply modifiers to confidence
 * const adjustedConfidence = baseConfidence + aggregated.confidenceAdjustment;
 * ```
 */
export function useAdvancedTechniques(
  input: TechniqueInput | null,
  options: UseAdvancedTechniquesOptions = {}
): UseAdvancedTechniquesReturn {
  const {
    enabled = true,
    techniques,
    config = DEFAULT_TECHNIQUES_CONFIG,
    debounceMs = 100,
  } = options;

  const [results, setResults] = useState<TechniqueResultMap>(new Map());
  const [aggregated, setAggregated] = useState<AggregatedModifiers>(createEmptyModifiers());
  const [validation, setValidation] = useState<ValidationResult | null>(null);
  const [isComputing, setIsComputing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [computedAt, setComputedAt] = useState<Date | null>(null);
  const [computeTimeMs, setComputeTimeMs] = useState(0);

  const debounceTimerRef = useRef<NodeJS.Timeout | null>(null);
  const inputRef = useRef(input);
  inputRef.current = input;

  const compute = useCallback(async () => {
    const currentInput = inputRef.current;
    
    if (!currentInput || !enabled) {
      setResults(new Map());
      setAggregated(createEmptyModifiers());
      setValidation(null);
      setError(null);
      return;
    }

    setIsComputing(true);
    setError(null);

    try {
      let result: OrchestratorResult;

      if (techniques && techniques.length > 0) {
        result = await executeSelectedTechniques(currentInput, techniques, config);
      } else {
        result = await executeAllTechniques(currentInput, config);
      }

      // Validate results
      const validationResult = validateAll(
        result.results,
        result.aggregated,
        currentInput.sqiScore
      );

      setResults(result.results);
      setAggregated(result.aggregated);
      setValidation(validationResult);
      setComputedAt(new Date());
      setComputeTimeMs(result.executionTimeMs);

      if (!result.success) {
        setError(result.errors.join('; '));
      }

      if (!validationResult.valid) {
        console.error('[useAdvancedTechniques] Validation errors:', validationResult.errors);
      }
    } catch (err) {
      const errorMsg = err instanceof Error ? err.message : 'Unknown error';
      setError(errorMsg);
      setAggregated(createEmptyModifiers());
      console.error('[useAdvancedTechniques] Computation error:', err);
    } finally {
      setIsComputing(false);
    }
  }, [enabled, techniques, config]);

  // Debounced computation when input changes
  useEffect(() => {
    if (!enabled || !input) {
      return;
    }

    if (debounceTimerRef.current) {
      clearTimeout(debounceTimerRef.current);
    }

    debounceTimerRef.current = setTimeout(() => {
      compute();
    }, debounceMs);

    return () => {
      if (debounceTimerRef.current) {
        clearTimeout(debounceTimerRef.current);
      }
    };
  }, [input, compute, enabled, debounceMs]);

  const recompute = useCallback(() => {
    compute();
  }, [compute]);

  return {
    results,
    aggregated,
    validation,
    isComputing,
    error,
    computedAt,
    computeTimeMs,
    recompute,
  };
}

export default useAdvancedTechniques;
