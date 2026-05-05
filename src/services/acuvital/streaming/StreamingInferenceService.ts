/**
 * Streaming Inference Service — Local Pipeline Orchestrator
 * 
 * Orchestrates the full inference pipeline:
 * Context Retrieval → Coefficient Engines → Graph Inference → Agent Decision → Explainability → Audit
 * 
 * AWS-compatible interface: processEvent() maps to future handler(KinesisEvent).
 * Local queue with configurable drain interval.
 */

import { contextRetrievalService, type ContextBundle } from '../rag/ContextRetrievalService';
import { clinicalAgentService, type SignalSet, type DecisionOutput } from '../agent/ClinicalAgentService';
import { riskGraphService, type GraphInsights } from '../graph/RiskGraphService';
import { explainabilityService, type Explanation } from '../explainability/ExplainabilityService';
import { inferenceAuditService } from '../versioning/InferenceAuditService';

// ─── Types ───

export interface SensorEvent {
  patientId: string;
  scanId?: string;
  timestamp: string;
  signals: SignalSet;
  coefficientVersion?: string;
  syntheticRunVersion?: string;
}

export interface InferenceResult {
  context: ContextBundle;
  graphInsights: GraphInsights;
  decision: DecisionOutput;
  explanation: Explanation;
  processingTimeMs: number;
}

// ─── Service ───

class StreamingInferenceService {
  private queue: SensorEvent[] = [];
  private drainIntervalId: ReturnType<typeof setInterval> | null = null;
  private readonly DRAIN_INTERVAL_MS = 100;
  private readonly MAX_QUEUE_SIZE = 1000;
  private processing = false;

  /**
   * Process a single sensor event through the full pipeline.
   * This is the primary AWS-compatible entry point.
   */
  async processEvent(event: SensorEvent): Promise<InferenceResult> {
    const startTime = Date.now();

    // 1. Context Retrieval
    const context = await contextRetrievalService.retrievePatientContext(event.patientId);

    // 2. Graph Inference
    const signalValues: Record<string, number | null> = {
      HR: event.signals.hr ?? null,
      HRV: event.signals.hrv ?? null,
      SpO2: event.signals.spo2 ?? null,
      RR: event.signals.rr ?? null,
      BP_SYS: event.signals.bpSys ?? null,
      BP_DIA: event.signals.bpDia ?? null,
      Glucose: event.signals.glucose ?? null,
      HbA1c: event.signals.hba1c ?? null,
      Cholesterol: event.signals.cholesterol ?? null,
      Temperature: event.signals.temperature ?? null,
      Hemoglobin: event.signals.hemoglobin ?? null,
      CPHI: event.signals.cphi ?? null,
    };
    const graphInsights = await riskGraphService.getGraphInsights(event.patientId, signalValues);

    // Attach graph insights to context
    context.graphInsights = graphInsights.riskPaths.map(p => ({
      path: p.labels,
      score: p.totalWeight,
      relation: p.relations.join(' → '),
    }));

    // 3. Agent Decision
    const decision = await clinicalAgentService.evaluateRisk(context, event.signals);

    // 4. Explainability
    const explanation = explainabilityService.generateExplanation(
      decision,
      event.signals,
      context,
      event.patientId,
      event.scanId
    );

    // 5. Audit Logging (fire-and-forget)
    inferenceAuditService.logInference(
      event.patientId,
      event.coefficientVersion || '1.0.0',
      event.syntheticRunVersion || null,
      decision,
      explanation,
      event.signals as unknown as Record<string, unknown>,
      {
        scanCount: context.patientHistory.recentScans.length,
        anomalyCount: context.anomalyHistory.length,
        rulesEvaluated: context.clinicalRules.length,
        graphPaths: graphInsights.riskPaths.length,
        topNodes: graphInsights.topRiskNodes.slice(0, 3),
      }
    );

    const processingTimeMs = Date.now() - startTime;

    return {
      context,
      graphInsights,
      decision,
      explanation,
      processingTimeMs,
    };
  }

  /**
   * Process a batch of events (historical data mode).
   */
  async processBatch(events: SensorEvent[]): Promise<InferenceResult[]> {
    const results: InferenceResult[] = [];
    for (const event of events) {
      try {
        const result = await this.processEvent(event);
        results.push(result);
      } catch (err) {
        console.warn(`[StreamingInference] Batch event failed for ${event.patientId}:`, err);
      }
    }
    return results;
  }

  /**
   * Enqueue an event for deferred processing.
   */
  enqueue(event: SensorEvent): void {
    if (this.queue.length >= this.MAX_QUEUE_SIZE) {
      console.warn('[StreamingInference] Queue full, dropping oldest event');
      this.queue.shift();
    }
    this.queue.push(event);
  }

  /**
   * Start the local queue drain loop.
   */
  startDrain(): void {
    if (this.drainIntervalId) return;

    this.drainIntervalId = setInterval(async () => {
      if (this.processing || this.queue.length === 0) return;
      this.processing = true;

      const event = this.queue.shift();
      if (event) {
        try {
          await this.processEvent(event);
        } catch (err) {
          console.warn('[StreamingInference] Drain processing error:', err);
        }
      }

      this.processing = false;
    }, this.DRAIN_INTERVAL_MS);
  }

  /**
   * Stop the drain loop.
   */
  stopDrain(): void {
    if (this.drainIntervalId) {
      clearInterval(this.drainIntervalId);
      this.drainIntervalId = null;
    }
  }

  /**
   * Get queue status.
   */
  getQueueStatus(): { size: number; processing: boolean; draining: boolean } {
    return {
      size: this.queue.length,
      processing: this.processing,
      draining: this.drainIntervalId !== null,
    };
  }
}

export const streamingInferenceService = new StreamingInferenceService();
