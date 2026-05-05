/**
 * Context Retrieval Service — Hybrid RAG Layer (pgvector-free)
 * 
 * Retrieves patient context, similar cohorts, anomaly history, and clinical rules
 * using indexed Postgres queries + client-side cosine similarity.
 * 
 * Performance caps:
 * - Max 200 candidates from DB for similarity
 * - Top 10 results returned
 * - 5-minute TTL embedding cache
 * - 100ms timeout for similarity computation
 */

import { supabase } from '@/integrations/supabase/client';

// ─── Types ───

export interface ContextBundle {
  patientHistory: PatientHistoryContext;
  cohortSimilarity: CohortMatch[];
  anomalyHistory: AnomalyEvent[];
  clinicalRules: ClinicalRule[];
  graphInsights?: GraphInsight[];
}

export interface PatientHistoryContext {
  recentScans: ScanSummary[];
  calibrationState: CalibrationSnapshot | null;
  demographics: Record<string, unknown>;
  baselineMetrics: Record<string, number>;
}

export interface ScanSummary {
  scanId: string;
  timestamp: string;
  signalQuality: number;
  vitals: Record<string, number | null>;
}

export interface CalibrationSnapshot {
  calibrationType: string;
  metricType: string;
  referenceValue: number | null;
  source: string | null;
}

export interface CohortMatch {
  entityId: string;
  similarity: number;
  metadata: Record<string, unknown>;
}

export interface AnomalyEvent {
  scanId: string;
  timestamp: string;
  type: string;
  severity: string;
  details: Record<string, unknown>;
}

export interface ClinicalRule {
  id: string;
  condition: string;
  action: Record<string, unknown>;
  severity: string;
}

export interface GraphInsight {
  path: string[];
  score: number;
  relation: string;
}

export type FeatureVector = number[];

// ─── Similarity Utility ───

const MAX_CANDIDATES = 200;
const TOP_K = 10;
const CACHE_TTL_MS = 5 * 60 * 1000;
const SIMILARITY_TIMEOUT_MS = 100;

interface CacheEntry<T> {
  data: T;
  timestamp: number;
}

class EmbeddingCache {
  private cache = new Map<string, CacheEntry<unknown>>();

  get<T>(key: string): T | null {
    const entry = this.cache.get(key);
    if (!entry) return null;
    if (Date.now() - entry.timestamp > CACHE_TTL_MS) {
      this.cache.delete(key);
      return null;
    }
    return entry.data as T;
  }

  set<T>(key: string, data: T): void {
    this.cache.set(key, { data, timestamp: Date.now() });
  }

  clear(): void {
    this.cache.clear();
  }
}

function cosineSimilarity(a: number[], b: number[]): number {
  if (a.length !== b.length || a.length === 0) return 0;
  let dot = 0, magA = 0, magB = 0;
  for (let i = 0; i < a.length; i++) {
    dot += a[i] * b[i];
    magA += a[i] * a[i];
    magB += b[i] * b[i];
  }
  const denom = Math.sqrt(magA) * Math.sqrt(magB);
  return denom === 0 ? 0 : dot / denom;
}

// ─── Service ───

class ContextRetrievalService {
  private cache = new EmbeddingCache();

  /**
   * Retrieve full context bundle for a patient.
   */
  async retrievePatientContext(patientId: string): Promise<ContextBundle> {
    const [patientHistory, anomalyHistory, clinicalRules] = await Promise.all([
      this.getPatientHistory(patientId),
      this.retrieveRecentAnomalies(patientId),
      this.retrieveAllActiveRules(),
    ]);

    return {
      patientHistory,
      cohortSimilarity: [],
      anomalyHistory,
      clinicalRules,
    };
  }

  /**
   * Hybrid retrieval: narrow by entity_type + searchable_text, then cosine similarity.
   */
  async retrieveSimilarCohort(features: FeatureVector, entityType = 'patient'): Promise<CohortMatch[]> {
    const cacheKey = `cohort_${entityType}_${features.slice(0, 5).join(',')}`;
    const cached = this.cache.get<CohortMatch[]>(cacheKey);
    if (cached) return cached;

    try {
      const { data: candidates, error } = await supabase
        .from('acuvital_context_embeddings')
        .select('entity_id, embedding, metadata')
        .eq('entity_type', entityType)
        .limit(MAX_CANDIDATES);

      if (error || !candidates || candidates.length === 0) return [];

      const startTime = Date.now();
      const scored: CohortMatch[] = [];

      for (const candidate of candidates) {
        if (Date.now() - startTime > SIMILARITY_TIMEOUT_MS) break;

        const embedding = candidate.embedding as number[] | null;
        if (!embedding || !Array.isArray(embedding)) continue;

        const sim = cosineSimilarity(features, embedding);
        scored.push({
          entityId: candidate.entity_id,
          similarity: sim,
          metadata: (candidate.metadata as Record<string, unknown>) || {},
        });
      }

      scored.sort((a, b) => b.similarity - a.similarity);
      const results = scored.slice(0, TOP_K);

      this.cache.set(cacheKey, results);
      return results;
    } catch (err) {
      console.warn('[ContextRetrieval] Cohort similarity failed:', err);
      return [];
    }
  }

  /**
   * Retrieve recent anomalies for a patient from screening history.
   */
  async retrieveRecentAnomalies(patientId: string): Promise<AnomalyEvent[]> {
    const cacheKey = `anomalies_${patientId}`;
    const cached = this.cache.get<AnomalyEvent[]>(cacheKey);
    if (cached) return cached;

    try {
      const { data, error } = await supabase
        .from('acuvital_context_documents')
        .select('entity_id, content, structured_data, created_at')
        .eq('entity_type', 'anomaly')
        .eq('entity_id', patientId)
        .order('created_at', { ascending: false })
        .limit(50);

      if (error || !data) return [];

      const events: AnomalyEvent[] = data.map(doc => ({
        scanId: (doc.structured_data as Record<string, unknown>)?.scan_id as string || '',
        timestamp: doc.created_at || '',
        type: (doc.structured_data as Record<string, unknown>)?.type as string || 'unknown',
        severity: (doc.structured_data as Record<string, unknown>)?.severity as string || 'unknown',
        details: (doc.structured_data as Record<string, unknown>) || {},
      }));

      this.cache.set(cacheKey, events);
      return events;
    } catch (err) {
      console.warn('[ContextRetrieval] Anomaly retrieval failed:', err);
      return [];
    }
  }

  /**
   * Retrieve active clinical rules (decision policies) matching a signal type.
   */
  async retrieveClinicalRules(signalType?: string): Promise<ClinicalRule[]> {
    const cacheKey = `rules_${signalType || 'all'}`;
    const cached = this.cache.get<ClinicalRule[]>(cacheKey);
    if (cached) return cached;

    try {
      let query = supabase
        .from('acuvital_decision_policies')
        .select('id, condition, action, severity')
        .eq('active', true)
        .limit(100);

      if (signalType) {
        query = query.ilike('condition', `%${signalType}%`);
      }

      const { data, error } = await query;
      if (error || !data) return [];

      const rules: ClinicalRule[] = data.map(row => ({
        id: row.id,
        condition: row.condition,
        action: (row.action as Record<string, unknown>) || {},
        severity: row.severity,
      }));

      this.cache.set(cacheKey, rules);
      return rules;
    } catch (err) {
      console.warn('[ContextRetrieval] Rules retrieval failed:', err);
      return [];
    }
  }

  /**
   * Get all active rules (no filter).
   */
  private async retrieveAllActiveRules(): Promise<ClinicalRule[]> {
    return this.retrieveClinicalRules();
  }

  /**
   * Get patient history from existing scan/calibration tables.
   */
  private async getPatientHistory(patientId: string): Promise<PatientHistoryContext> {
    try {
      const [scansResult, calibResult] = await Promise.all([
        supabase
          .from('acuvital_scans')
          .select('id, scan_timestamp, signal_quality_score, context_profile')
          .eq('user_id', patientId)
          .order('scan_timestamp', { ascending: false })
          .limit(20),
        supabase
          .from('acuvital_calibrations')
          .select('calibration_type, metric_type, reference_value, source')
          .eq('user_id', patientId)
          .order('created_at', { ascending: false })
          .limit(1),
      ]);

      const recentScans: ScanSummary[] = (scansResult.data || []).map(s => ({
        scanId: s.id,
        timestamp: s.scan_timestamp,
        signalQuality: s.signal_quality_score || 0,
        vitals: (s.context_profile as Record<string, number | null>) || {},
      }));

      const calibRow = calibResult.data?.[0];
      const calibrationState: CalibrationSnapshot | null = calibRow
        ? {
            calibrationType: calibRow.calibration_type,
            metricType: calibRow.metric_type,
            referenceValue: calibRow.reference_value,
            source: calibRow.source,
          }
        : null;

      return {
        recentScans,
        calibrationState,
        demographics: {},
        baselineMetrics: {},
      };
    } catch (err) {
      console.warn('[ContextRetrieval] Patient history failed:', err);
      return {
        recentScans: [],
        calibrationState: null,
        demographics: {},
        baselineMetrics: {},
      };
    }
  }

  clearCache(): void {
    this.cache.clear();
  }
}

export const contextRetrievalService = new ContextRetrievalService();
