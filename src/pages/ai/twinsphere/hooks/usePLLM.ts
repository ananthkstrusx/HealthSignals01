/**
 * usePLLM Hook - Read-Only Access to Proprietary Longitudinal Learning ML
 * 
 * This hook provides GET-only access to PLLM artifacts, hypotheses, and timeline.
 * NO mutation hooks are provided - this is strictly read-only.
 */

import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import type { 
  PLLMArtifact, 
  PLLMHypothesis, 
  PLLMAuditLog,
  PLLMState,
  PLLMArtifactType,
  PLLMStabilityLevel 
} from "../types/pllmTypes";

// ==================== Database Row Type Mapping ====================

interface PLLMArtifactRow {
  id: string;
  twin_id: string;
  artifact_type: string;
  category: string;
  description: string;
  evidence_summary: string | null;
  data_sources: string[] | null;
  time_window: { start: string; end: string } | null;
  model_id: string;
  model_version: string;
  confidence_score: number | null;
  stability_level: string | null;
  operational_binding: boolean;
  is_advisory_only: boolean;
  is_ranked_recommendation: boolean;
  created_at: string;
  updated_at: string;
}

interface PLLMHypothesisRow {
  id: string;
  twin_id: string;
  artifact_id: string | null;
  hypothesis_type: string;
  hypothesis_text: string;
  supporting_evidence: Record<string, unknown>[] | null;
  confidence_score: number | null;
  stability_level: string | null;
  is_ranked_recommendation: boolean;
  is_observational_only: boolean;
  created_at: string;
}

interface PLLMAuditLogRow {
  id: string;
  event_type: string;
  artifact_id: string | null;
  model_version: string | null;
  operation: string;
  details: Record<string, unknown> | null;
  twin_id: string | null;
  user_id: string | null;
  is_immutable: boolean;
  created_at: string;
}

// ==================== Row to Type Mappers ====================

const mapArtifactRow = (row: PLLMArtifactRow): PLLMArtifact => ({
  id: row.id,
  twinId: row.twin_id,
  artifactType: row.artifact_type as PLLMArtifactType,
  category: row.category,
  description: row.description,
  evidenceSummary: row.evidence_summary,
  dataSources: row.data_sources || [],
  timeWindow: row.time_window,
  modelId: row.model_id,
  modelVersion: row.model_version,
  confidenceScore: row.confidence_score ?? 0,
  stabilityLevel: (row.stability_level as PLLMStabilityLevel) || 'low',
  operationalBinding: false as const,
  isAdvisoryOnly: true as const,
  isRankedRecommendation: false as const,
  createdAt: row.created_at,
  updatedAt: row.updated_at,
});

const mapHypothesisRow = (row: PLLMHypothesisRow): PLLMHypothesis => ({
  id: row.id,
  twinId: row.twin_id,
  artifactId: row.artifact_id,
  hypothesisType: row.hypothesis_type as PLLMHypothesis['hypothesisType'],
  hypothesisText: row.hypothesis_text,
  supportingEvidence: row.supporting_evidence || [],
  confidenceScore: row.confidence_score ?? 0,
  stabilityLevel: (row.stability_level as PLLMStabilityLevel) || 'low',
  isRankedRecommendation: false as const,
  isObservationalOnly: true as const,
  createdAt: row.created_at,
});

const mapAuditLogRow = (row: PLLMAuditLogRow): PLLMAuditLog => ({
  id: row.id,
  eventType: row.event_type as PLLMAuditLog['eventType'],
  artifactId: row.artifact_id,
  modelVersion: row.model_version,
  operation: row.operation,
  details: row.details || {},
  twinId: row.twin_id,
  userId: row.user_id,
  isImmutable: true as const,
  createdAt: row.created_at,
});

// ==================== Fetch Functions ====================

async function fetchArtifacts(twinId: string): Promise<PLLMArtifact[]> {
  const { data, error } = await supabase
    .from('pllm_learning_artifacts')
    .select('*')
    .eq('twin_id', twinId)
    .order('created_at', { ascending: false });

  if (error) {
    console.error('[PLLM] Error fetching artifacts:', error);
    throw error;
  }

  return (data || []).map(row => mapArtifactRow(row as unknown as PLLMArtifactRow));
}

async function fetchHypotheses(twinId: string): Promise<PLLMHypothesis[]> {
  const { data, error } = await supabase
    .from('pllm_hypotheses')
    .select('*')
    .eq('twin_id', twinId)
    .order('created_at', { ascending: false });

  if (error) {
    console.error('[PLLM] Error fetching hypotheses:', error);
    throw error;
  }

  return (data || []).map(row => mapHypothesisRow(row as unknown as PLLMHypothesisRow));
}

async function fetchAuditLogs(twinId?: string, limit: number = 50): Promise<PLLMAuditLog[]> {
  let query = supabase
    .from('pllm_audit_logs')
    .select('*')
    .order('created_at', { ascending: false })
    .limit(limit);

  if (twinId) {
    query = query.eq('twin_id', twinId);
  }

  const { data, error } = await query;

  if (error) {
    console.error('[PLLM] Error fetching audit logs:', error);
    throw error;
  }

  return (data || []).map(row => mapAuditLogRow(row as unknown as PLLMAuditLogRow));
}

async function fetchArtifactCount(twinId: string): Promise<number> {
  const { count, error } = await supabase
    .from('pllm_learning_artifacts')
    .select('*', { count: 'exact', head: true })
    .eq('twin_id', twinId);

  if (error) {
    console.error('[PLLM] Error fetching artifact count:', error);
    return 0;
  }

  return count || 0;
}

// ==================== Main Hook ====================

export function usePLLM(twinId: string | null) {
  // Fetch artifacts (GET only)
  const {
    data: artifacts = [],
    isLoading: artifactsLoading,
    error: artifactsError,
  } = useQuery({
    queryKey: ['pllm-artifacts', twinId],
    queryFn: () => fetchArtifacts(twinId!),
    enabled: !!twinId,
    staleTime: 60000, // 1 minute
  });

  // Fetch hypotheses (GET only)
  const {
    data: hypotheses = [],
    isLoading: hypothesesLoading,
    error: hypothesesError,
  } = useQuery({
    queryKey: ['pllm-hypotheses', twinId],
    queryFn: () => fetchHypotheses(twinId!),
    enabled: !!twinId,
    staleTime: 60000,
  });

  // Fetch audit logs (GET only)
  const {
    data: auditLogs = [],
    isLoading: auditLogsLoading,
  } = useQuery({
    queryKey: ['pllm-audit-logs', twinId],
    queryFn: () => fetchAuditLogs(twinId || undefined),
    enabled: true,
    staleTime: 30000, // 30 seconds
  });

  // Fetch artifact count
  const {
    data: totalArtifactsCount = 0,
  } = useQuery({
    queryKey: ['pllm-artifact-count', twinId],
    queryFn: () => fetchArtifactCount(twinId!),
    enabled: !!twinId,
    staleTime: 60000,
  });

  const isLoading = artifactsLoading || hypothesesLoading || auditLogsLoading;
  const error = artifactsError || hypothesesError;

  // Compute last processed timestamp
  const lastProcessedAt = artifacts.length > 0 
    ? artifacts[0].createdAt 
    : auditLogs.length > 0 
      ? auditLogs[0].createdAt 
      : null;

  const state: PLLMState = {
    artifacts,
    hypotheses,
    auditLogs,
    snapshotIngestions: [],
    isLoading,
    lastProcessedAt,
    totalArtifactsCount,
    error: error ? String(error) : null,
  };

  return {
    ...state,
    // Filter helpers
    getArtifactsByType: (type: PLLMArtifactType) => 
      artifacts.filter(a => a.artifactType === type),
    getArtifactsByCategory: (category: string) => 
      artifacts.filter(a => a.category === category),
    getHighConfidenceArtifacts: (threshold: number = 0.7) =>
      artifacts.filter(a => a.confidenceScore >= threshold),
    getStableArtifacts: () =>
      artifacts.filter(a => a.stabilityLevel === 'high' || a.stabilityLevel === 'medium'),
    getHypothesesForArtifact: (artifactId: string) =>
      hypotheses.filter(h => h.artifactId === artifactId),
    // NO mutation functions - read-only hook
  };
}

// ==================== Timeline Hook ====================

export function usePLLMTimeline(twinId: string | null) {
  const { artifacts, hypotheses, isLoading } = usePLLM(twinId);

  // Combine artifacts and hypotheses into a unified timeline
  const timeline = [
    ...artifacts.map(a => ({
      id: a.id,
      type: 'artifact' as const,
      item: a,
      timestamp: a.createdAt,
      category: a.artifactType,
      confidence: a.confidenceScore,
      stability: a.stabilityLevel,
    })),
    ...hypotheses.map(h => ({
      id: h.id,
      type: 'hypothesis' as const,
      item: h,
      timestamp: h.createdAt,
      category: h.hypothesisType,
      confidence: h.confidenceScore,
      stability: h.stabilityLevel,
    })),
  ].sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());

  return {
    timeline,
    isLoading,
    totalItems: timeline.length,
  };
}

// ==================== Architecture State Hook ====================

export function usePLLMArchitectureState() {
  const { auditLogs, totalArtifactsCount, lastProcessedAt, isLoading } = usePLLM(null);

  // Derive architecture state from audit logs
  const recentViolations = auditLogs.filter(
    log => log.eventType === 'isolation_violation_blocked' || 
           log.eventType === 'forbidden_action_prevented'
  );

  const hasRecentActivity = auditLogs.some(
    log => new Date(log.createdAt).getTime() > Date.now() - 3600000 // Last hour
  );

  return {
    shadowLoopStatus: hasRecentActivity ? 'processing' : 'idle' as const,
    totalArtifactsCount,
    lastProcessedAt,
    recentViolations: recentViolations.length,
    isolationStatus: recentViolations.length === 0 ? 'enforced' : 'warning' as const,
    isLoading,
  };
}
