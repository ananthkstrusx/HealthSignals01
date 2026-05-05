/**
 * Inference Audit Service — Model Registry + Inference Logging
 * 
 * Full traceability for every inference: coefficient version, synthetic run,
 * decision output, explanation, and context used.
 * All logging is fire-and-forget (non-blocking).
 */

import { supabase } from '@/integrations/supabase/client';
import type { Json } from '@/integrations/supabase/types';
import type { DecisionOutput } from '../agent/ClinicalAgentService';
import type { Explanation } from '../explainability/ExplainabilityService';

// ─── Types ───

export interface InferenceLogEntry {
  id: string;
  patientId: string;
  coefficientVersion: string;
  syntheticRunVersion: string | null;
  decision: DecisionOutput | null;
  explanation: Explanation | null;
  signalsSnapshot: Record<string, unknown>;
  contextUsed: Record<string, unknown>;
  createdAt: string;
}

export interface ModelRegistryEntry {
  id: string;
  modelType: string;
  version: string;
  metadata: Record<string, unknown>;
  isActive: boolean;
  createdAt: string;
}

// ─── Service ───

class InferenceAuditService {
  /**
   * Log an inference (fire-and-forget).
   */
  logInference(
    patientId: string,
    coefficientVersion: string,
    syntheticRunVersion: string | null,
    decision: DecisionOutput | null,
    explanation: Explanation | null,
    signals: Record<string, unknown>,
    context: Record<string, unknown>
  ): void {
    supabase.from('acuvital_inference_log').insert([{
      patient_id: patientId,
      coefficient_version: coefficientVersion,
      synthetic_run_version: syntheticRunVersion,
      decision: JSON.parse(JSON.stringify(decision)) as Json,
      explanation: JSON.parse(JSON.stringify(explanation)) as Json,
      signals_snapshot: JSON.parse(JSON.stringify(signals)) as Json,
      context_used: JSON.parse(JSON.stringify(context)) as Json,
    }]).then(({ error }) => {
      if (error) console.warn('[InferenceAudit] Log failed:', error);
    });
  }

  /**
   * Register or update a model version.
   */
  async registerModel(
    modelType: string,
    version: string,
    metadata: Record<string, unknown> = {}
  ): Promise<void> {
    try {
      // Deactivate previous versions of this type
      await supabase
        .from('acuvital_model_registry')
        .update({ is_active: false })
        .eq('model_type', modelType)
        .eq('is_active', true);

      // Insert new version
      const { error } = await supabase.from('acuvital_model_registry').insert([{
        model_type: modelType,
        version,
        metadata: JSON.parse(JSON.stringify(metadata)) as Json,
        is_active: true,
      }]);

      if (error) console.warn('[InferenceAudit] Model registration failed:', error);
    } catch (err) {
      console.warn('[InferenceAudit] registerModel error:', err);
    }
  }

  /**
   * Get the currently active model version for a type.
   */
  async getActiveModelVersion(modelType: string): Promise<ModelRegistryEntry | null> {
    try {
      const { data, error } = await supabase
        .from('acuvital_model_registry')
        .select('id, model_type, version, metadata, is_active, created_at')
        .eq('model_type', modelType)
        .eq('is_active', true)
        .limit(1)
        .maybeSingle();

      if (error || !data) return null;

      return {
        id: data.id,
        modelType: data.model_type,
        version: data.version,
        metadata: (data.metadata as Record<string, unknown>) || {},
        isActive: data.is_active ?? true,
        createdAt: data.created_at,
      };
    } catch {
      return null;
    }
  }

  /**
   * Retrieve inference history for a patient.
   */
  async getInferenceHistory(
    patientId: string,
    limit = 20
  ): Promise<InferenceLogEntry[]> {
    try {
      const { data, error } = await supabase
        .from('acuvital_inference_log')
        .select('*')
        .eq('patient_id', patientId)
        .order('created_at', { ascending: false })
        .limit(limit);

      if (error || !data) return [];

      return data.map(row => ({
        id: row.id,
        patientId: row.patient_id,
        coefficientVersion: row.coefficient_version,
        syntheticRunVersion: row.synthetic_run_version,
        decision: row.decision as unknown as DecisionOutput | null,
        explanation: row.explanation as unknown as Explanation | null,
        signalsSnapshot: (row.signals_snapshot as Record<string, unknown>) || {},
        contextUsed: (row.context_used as Record<string, unknown>) || {},
        createdAt: row.created_at,
      }));
    } catch {
      return [];
    }
  }
}

export const inferenceAuditService = new InferenceAuditService();
