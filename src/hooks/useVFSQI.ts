/**
 * useVFSQI Hook
 * React hook for managing VitalFusion SQI state and operations
 */

import { useState, useCallback, useEffect } from 'react';
import {
  calculateVFSQI,
  VFSQIResult,
  VFSQIInput,
} from '@/services/vitalfusion/sqi/vfSqiEngine';
import { runBiomarkerEngine, BiomarkerEngineInput, BiomarkerEngineOutput } from '@/services/vitalfusion/sqi/biomarkerEngine';
import { getAllCalibrationCoefficients, CalibrationCoefficients } from '@/services/vitalfusion/sqi/dualPipelineCalibration';
import { getAllGuardrailRules, GuardrailRule } from '@/services/vitalfusion/sqi/guardrails';
import { getDiagnosticLogs, generateDiagnosticReport, DiagnosticLog } from '@/services/vitalfusion/sqi/diagnostics';

export interface VFSQIState {
  currentSQI: VFSQIResult | null;
  lastEngineOutput: BiomarkerEngineOutput | null;
  isProcessing: boolean;
  error: string | null;
}

export const useVFSQI = () => {
  const [state, setState] = useState<VFSQIState>({
    currentSQI: null,
    lastEngineOutput: null,
    isProcessing: false,
    error: null,
  });

  /**
   * Calculate VF-SQI from input
   */
  const calculateSQI = useCallback((input: VFSQIInput) => {
    try {
      setState(prev => ({ ...prev, isProcessing: true, error: null }));
      const result = calculateVFSQI(input);
      setState(prev => ({ ...prev, currentSQI: result, isProcessing: false }));
      return result;
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Failed to calculate SQI';
      setState(prev => ({ ...prev, error: errorMessage, isProcessing: false }));
      return null;
    }
  }, []);

  /**
   * Run full biomarker engine pipeline
   */
  const runEngine = useCallback((input: BiomarkerEngineInput, enableStabilization = true) => {
    try {
      setState(prev => ({ ...prev, isProcessing: true, error: null }));
      const result = runBiomarkerEngine(input, enableStabilization);
      setState(prev => ({
        ...prev,
        currentSQI: result.vfsqi,
        lastEngineOutput: result,
        isProcessing: false,
      }));
      return result;
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Failed to run engine';
      setState(prev => ({ ...prev, error: errorMessage, isProcessing: false }));
      return null;
    }
  }, []);

  /**
   * Get calibration coefficients
   */
  const getCalibrationCoefficients = useCallback((): CalibrationCoefficients[] => {
    return getAllCalibrationCoefficients();
  }, []);

  /**
   * Get guardrail rules
   */
  const getGuardrailRules = useCallback((): GuardrailRule[] => {
    return getAllGuardrailRules();
  }, []);

  /**
   * Get diagnostic logs
   */
  const getDiagnostics = useCallback((count = 20): DiagnosticLog[] => {
    return getDiagnosticLogs(count);
  }, []);

  /**
   * Generate diagnostic report
   */
  const generateReport = useCallback((): string => {
    return generateDiagnosticReport();
  }, []);

  return {
    ...state,
    calculateSQI,
    runEngine,
    getCalibrationCoefficients,
    getGuardrailRules,
    getDiagnostics,
    generateReport,
  };
};
