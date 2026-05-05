/**
 * AcuVital AI Interpretation Hook
 * 
 * Fetches role-appropriate AI interpretations with consent checks
 */

import { useState, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { AcuVitalAIGuardrails } from '@/services/acuvital/aiGuardrails';
import { AcuVitalAIAuditLogger } from '@/services/acuvital/aiAuditLogger';
import { ACUVITAL_AI_CONFIG, AI_DISCLAIMERS } from '@/config/acuvitalAI.config';
import type { AcuVitalRole } from '@/services/acuvital/rbacPermissions';

export interface PatientAIInterpretation {
  summary: string;
  trends: Array<{
    vital: string;
    status: 'stable' | 'improving' | 'worsening';
    note: string;
  }>;
  lifestyleSuggestions: string[];
  confidence: 'high' | 'medium' | 'low';
  confidenceReason: string;
  disclaimer: string;
}

export interface PhysicianAIInterpretation {
  clinicalSummary: string;
  trendAnalysis: Array<{
    vital: string;
    delta: string;
    timeframe: string;
    significance: string;
  }>;
  correlations: Array<{
    vitals: string[];
    coefficient: number;
    interpretation: string;
  }>;
  flaggedAnomalies: Array<{
    description: string;
    severity: 'low' | 'medium' | 'high';
    rationale: string;
    confidence: number;
  }>;
  overallConfidence: number;
  modelVersion: string;
  disclaimer: string;
  inputMetadata: {
    timeWindowStart: string;
    timeWindowEnd: string;
    readingsCount: number;
    vitalsUsed: string[];
  };
}

export type AIInterpretation = PatientAIInterpretation | PhysicianAIInterpretation;

interface UseAcuVitalAIInterpretationResult {
  interpretation: AIInterpretation | null;
  isLoading: boolean;
  error: string | null;
  accessDenied: boolean;
  denialReason: string | null;
  fetchInterpretation: (vitalsData: Record<string, unknown>) => Promise<void>;
  clearInterpretation: () => void;
}

export function useAcuVitalAIInterpretation(
  patientId: string,
  viewerRole: AcuVitalRole
): UseAcuVitalAIInterpretationResult {
  const { user } = useAuth();
  const [interpretation, setInterpretation] = useState<AIInterpretation | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [accessDenied, setAccessDenied] = useState(false);
  const [denialReason, setDenialReason] = useState<string | null>(null);

  const fetchInterpretation = useCallback(async (vitalsData: Record<string, unknown>) => {
    if (!user?.id) {
      setError('Not authenticated');
      return;
    }

    setIsLoading(true);
    setError(null);
    setAccessDenied(false);
    setDenialReason(null);

    try {
      // Check AI access permissions
      const accessResult = await AcuVitalAIGuardrails.canViewAIInsights(
        user.id,
        patientId,
        viewerRole
      );

      if (!accessResult.allowed) {
        setAccessDenied(true);
        setDenialReason(accessResult.reason || 'Access denied');
        
        // Log the denial
        await AcuVitalAIAuditLogger.logAIEvent({
          patientId,
          viewerId: user.id,
          viewerRole,
          consentId: accessResult.consentId,
          aiAllowed: false,
          denialReason: accessResult.reason,
          modelVersion: ACUVITAL_AI_CONFIG.model,
          interpretationType: viewerRole === 'patient' || viewerRole === 'senior' ? 'patient' : 'physician',
        });

        setIsLoading(false);
        return;
      }

      // Call the edge function for AI interpretation
      const { data, error: fnError } = await supabase.functions.invoke('acuvital-ai-interpretation', {
        body: {
          patientId,
          viewerRole,
          vitalsData,
          interpretationType: viewerRole === 'patient' || viewerRole === 'senior' ? 'patient' : 'physician',
        },
      });

      if (fnError) {
        throw new Error(fnError.message || 'Failed to generate AI interpretation');
      }

      // Add disclaimer
      const interpretationWithDisclaimer = {
        ...data.interpretation,
        disclaimer: viewerRole === 'patient' || viewerRole === 'senior' 
          ? AI_DISCLAIMERS.patient 
          : AI_DISCLAIMERS.physician,
      };

      setInterpretation(interpretationWithDisclaimer);

      // Log successful generation
      await AcuVitalAIAuditLogger.logAIEvent({
        patientId,
        viewerId: user.id,
        viewerRole,
        consentId: accessResult.consentId,
        aiAllowed: true,
        modelVersion: ACUVITAL_AI_CONFIG.model,
        interpretationType: viewerRole === 'patient' || viewerRole === 'senior' ? 'patient' : 'physician',
        confidenceLevel: data.interpretation.confidence || 
          (data.interpretation.overallConfidence ? String(data.interpretation.overallConfidence) : undefined),
        flaggedItems: data.interpretation.flaggedAnomalies?.map((a: { description: string }) => a.description),
        inputVitalsSummary: { vitalsProvided: Object.keys(vitalsData) },
        readingsCount: data.interpretation.inputMetadata?.readingsCount,
      });

    } catch (err) {
      console.error('AI interpretation error:', err);
      setError(err instanceof Error ? err.message : 'Failed to generate interpretation');
    } finally {
      setIsLoading(false);
    }
  }, [user?.id, patientId, viewerRole]);

  const clearInterpretation = useCallback(() => {
    setInterpretation(null);
    setError(null);
    setAccessDenied(false);
    setDenialReason(null);
  }, []);

  return {
    interpretation,
    isLoading,
    error,
    accessDenied,
    denialReason,
    fetchInterpretation,
    clearInterpretation,
  };
}

export default useAcuVitalAIInterpretation;
