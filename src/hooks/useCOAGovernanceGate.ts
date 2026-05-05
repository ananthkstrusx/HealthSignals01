/**
 * useCOAGovernanceGate
 *
 * Wraps the existing useClinicalOversight hook, mapping its 3-state output
 * to the PRD's 4-state COA governance model with a 2.5 s timeout → DEFERRED.
 */

import { useState, useEffect, useCallback, useRef } from 'react';
import { useClinicalOversight } from '@/hooks/useClinicalOversight';
import { mapValidationToCOA, canView, canExport } from '@/services/clinical-oversight/governance/coaStatusMapper';
import type { COADecision, PeriodSelection } from '@/services/clinical-oversight/governance/coaTypes';
import type { ValidationInput } from '@/services/clinical-oversight/agent/types';

const COA_TIMEOUT_MS = 2500;

interface UseCOAGovernanceGateReturn {
  decision: COADecision;
  canViewData: boolean;
  canExportData: boolean;
  periodSelection: PeriodSelection;
  setPeriodSelection: (p: PeriodSelection) => void;
  requestValidation: (input: ValidationInput) => Promise<void>;
  isValidating: boolean;
  /** True once requestValidation has been called at least once */
  hasValidated: boolean;
}

export function useCOAGovernanceGate(): UseCOAGovernanceGateReturn {
  const oversight = useClinicalOversight();
  const [timedOut, setTimedOut] = useState(false);
  const [hasValidated, setHasValidated] = useState(false);
  const [periodSelection, setPeriodSelection] = useState<PeriodSelection>({ type: 'latest' });
  const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Start timeout when validation begins
  const requestValidation = useCallback(async (input: ValidationInput) => {
    setTimedOut(false);
    setHasValidated(true);
    // Set timeout
    if (timeoutRef.current) clearTimeout(timeoutRef.current);
    timeoutRef.current = setTimeout(() => {
      setTimedOut(true);
    }, COA_TIMEOUT_MS);

    await oversight.triggerValidation(input);

    // Clear timeout on completion
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
      timeoutRef.current = null;
    }
  }, [oversight]);

  // Cleanup
  useEffect(() => {
    return () => {
      if (timeoutRef.current) clearTimeout(timeoutRef.current);
    };
  }, []);

  // Map to COA decision
  const isStillValidating = oversight.isValidating && !timedOut;
  const decision = mapValidationToCOA(
    oversight.validationOutput,
    isStillValidating
  );

  // If timed out and no output yet, force DEFERRED
  if (timedOut && !oversight.validationOutput) {
    decision.status = 'DEFERRED';
    decision.explanation = 'Validation timed out. Please try again.';
  }

  return {
    decision,
    canViewData: canView(decision.status),
    canExportData: canExport(decision.status),
    periodSelection,
    setPeriodSelection,
    requestValidation,
    isValidating: oversight.isValidating,
    hasValidated,
  };
}
