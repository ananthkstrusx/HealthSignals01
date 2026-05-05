/**
 * AcuVital One - Physiological Intelligence Hook
 * 
 * React hook for accessing the Physiological Intelligence Layer
 * Provides all 9 intelligence components to UI components
 */

import { useState, useCallback, useMemo, useEffect } from 'react';
import { 
  physiologicalIntelligenceService, 
  PhysiologicalIntelligenceService 
} from '@/services/acuvital/PhysiologicalIntelligenceService';
import type { 
  PhysiologicalIntelligenceResult,
  PhysiologicalConfidenceLevel,
  BPBandRepresentation,
  AdaptationWindow,
  PulsePressureAnalysis,
  InstabilityDetection,
  ChangeExplanation,
  VascularAgeInsight,
} from '@/types/physiologicalIntelligenceTypes';
import { useAuth } from '@/hooks/useAuth';

interface UsePhysiologicalIntelligenceOptions {
  autoAnalyze?: boolean;
  chronologicalAge?: number;
  medications?: string[];
  lastMedicationChange?: Date;
}

interface PhysiologicalIntelligenceHookResult {
  // Main analysis result
  analysis: PhysiologicalIntelligenceResult | null;
  
  // Individual layer accessors
  confidence: PhysiologicalConfidenceLevel | null;
  confidenceScore: number;
  confidenceRationale: string[];
  
  bpBand: BPBandRepresentation | null;
  
  adaptationWindow: AdaptationWindow | null;
  isInAdaptation: boolean;
  
  pulsePressure: PulsePressureAnalysis | null;
  
  instability: InstabilityDetection | null;
  hasInstabilityWarning: boolean;
  
  changeExplanation: ChangeExplanation | null;
  
  vascularAge: VascularAgeInsight | null;
  
  // Summary
  headline: string;
  keyInsights: string[];
  warnings: string[];
  
  // Actions
  analyze: (
    sbp: number, 
    dbp: number, 
    hr: number, 
    sqi: number,
    sysAnchor?: number,
    diaAnchor?: number
  ) => PhysiologicalIntelligenceResult;
  clearHistory: () => void;
  
  // Status
  isReady: boolean;
  scanCount: number;
}

export function usePhysiologicalIntelligence(
  options: UsePhysiologicalIntelligenceOptions = {}
): PhysiologicalIntelligenceHookResult {
  const { user } = useAuth();
  const [analysis, setAnalysis] = useState<PhysiologicalIntelligenceResult | null>(null);
  const [scanCount, setScanCount] = useState(0);

  // Set user context when options change
  useEffect(() => {
    if (options.chronologicalAge || options.medications || options.lastMedicationChange) {
      physiologicalIntelligenceService.setUserContext({
        chronologicalAge: options.chronologicalAge,
        medications: options.medications,
        lastMedicationChange: options.lastMedicationChange,
      });
    }
  }, [options.chronologicalAge, options.medications, options.lastMedicationChange]);

  // Clear history on user change
  useEffect(() => {
    return () => {
      physiologicalIntelligenceService.clearHistory();
    };
  }, [user?.id]);

  const analyze = useCallback((
    sbp: number,
    dbp: number,
    hr: number,
    sqi: number,
    sysAnchor?: number,
    diaAnchor?: number
  ): PhysiologicalIntelligenceResult => {
    const result = physiologicalIntelligenceService.analyze(
      sbp, dbp, hr, sqi, sysAnchor, diaAnchor
    );
    setAnalysis(result);
    setScanCount(prev => prev + 1);
    return result;
  }, []);

  const clearHistory = useCallback(() => {
    physiologicalIntelligenceService.clearHistory();
    setAnalysis(null);
    setScanCount(0);
  }, []);

  // Memoized accessors
  const confidence = useMemo(() => 
    analysis?.physiologicalConfidence.level ?? null, [analysis]);
  
  const confidenceScore = useMemo(() => 
    analysis?.physiologicalConfidence.score ?? 0, [analysis]);
  
  const confidenceRationale = useMemo(() => 
    analysis?.physiologicalConfidence.rationale ?? [], [analysis]);

  const bpBand = useMemo(() => 
    analysis?.bpBand ?? null, [analysis]);

  const adaptationWindow = useMemo(() => 
    analysis?.adaptationWindow ?? null, [analysis]);

  const isInAdaptation = useMemo(() => 
    analysis?.adaptationWindow.isActive ?? false, [analysis]);

  const pulsePressure = useMemo(() => 
    analysis?.pulsePressure ?? null, [analysis]);

  const instability = useMemo(() => 
    analysis?.instabilityDetection ?? null, [analysis]);

  const hasInstabilityWarning = useMemo(() => 
    analysis?.instabilityDetection.isDetected ?? false, [analysis]);

  const changeExplanation = useMemo(() => 
    analysis?.changeExplanation ?? null, [analysis]);

  const vascularAge = useMemo(() => 
    analysis?.vascularAge ?? null, [analysis]);

  const headline = useMemo(() => 
    analysis?.summary.headline ?? 'Awaiting analysis', [analysis]);

  const keyInsights = useMemo(() => 
    analysis?.summary.keyInsights ?? [], [analysis]);

  const warnings = useMemo(() => 
    analysis?.summary.warnings ?? [], [analysis]);

  return {
    analysis,
    confidence,
    confidenceScore,
    confidenceRationale,
    bpBand,
    adaptationWindow,
    isInAdaptation,
    pulsePressure,
    instability,
    hasInstabilityWarning,
    changeExplanation,
    vascularAge,
    headline,
    keyInsights,
    warnings,
    analyze,
    clearHistory,
    isReady: true,
    scanCount,
  };
}

/**
 * Hook for displaying BP as a band with point estimate
 */
export function useBPBandDisplay(bpBand: BPBandRepresentation | null) {
  return useMemo(() => {
    if (!bpBand) {
      return {
        systolicDisplay: '--',
        diastolicDisplay: '--',
        systolicRange: '--',
        diastolicRange: '--',
        variabilityLabel: '',
      };
    }

    return {
      systolicDisplay: `${bpBand.systolic.pointEstimate}`,
      diastolicDisplay: `${bpBand.diastolic.pointEstimate}`,
      systolicRange: `${bpBand.systolic.bandMin}-${bpBand.systolic.bandMax}`,
      diastolicRange: `${bpBand.diastolic.bandMin}-${bpBand.diastolic.bandMax}`,
      variabilityLabel: bpBand.variabilityContext === 'high' 
        ? 'Higher variability' 
        : bpBand.variabilityContext === 'moderate'
        ? 'Moderate variability'
        : '',
      stateContext: bpBand.stateContext,
    };
  }, [bpBand]);
}

/**
 * Hook for physiological confidence badge display
 */
export function usePhysioConfidenceBadge(
  confidence: PhysiologicalConfidenceLevel | null,
  sqiScore: number
) {
  return useMemo(() => {
    if (!confidence) {
      return {
        label: 'Analyzing',
        color: 'muted',
        showDelta: false,
        deltaMessage: '',
      };
    }

    const confidenceColors = {
      High: 'green',
      Medium: 'amber',
      Low: 'red',
    };

    return {
      label: `${confidence} Confidence`,
      color: confidenceColors[confidence],
      showDelta: sqiScore > 0.8 && confidence !== 'High',
      deltaMessage: sqiScore > 0.8 && confidence !== 'High'
        ? 'Signal quality good but physiological patterns inconsistent'
        : '',
    };
  }, [confidence, sqiScore]);
}
