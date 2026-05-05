/**
 * AcuVital One — Synthetic ML Training Monitor
 * 
 * Real-time monitoring and drift detection during ML training
 * Ensures synthetic data usage remains within specification bounds
 */

import {
  TrainingMonitoringMetrics,
  MONITORING_THRESHOLDS,
  ModelArchitecture,
  CurriculumPhase,
} from './SyntheticMLTrainingSpec';
import { SyntheticMLTrainingValidation } from './SyntheticMLTrainingValidation';

// ============================================================================
// MONITORING TYPES
// ============================================================================

export interface EpochMetrics {
  epoch: number;
  phase: CurriculumPhase;
  realBatchLoss: number;
  syntheticBatchLoss: number;
  combinedLoss: number;
  realGradientNorm: number;
  syntheticGradientNorm: number;
  featureEmbeddingOverlap: number;
  activationDrift: number;
  saliencyConsistency: number;
  syntheticRatioUsed: number;
  timestamp: Date;
}

export interface DriftAlert {
  epoch: number;
  metric: string;
  currentValue: number;
  threshold: number;
  severity: 'warning' | 'critical';
  message: string;
  recommendedAction: string;
}

export interface TrainingMonitorState {
  runId: string;
  modelArchitecture: ModelArchitecture;
  totalEpochs: number;
  currentEpoch: number;
  epochMetrics: EpochMetrics[];
  driftAlerts: DriftAlert[];
  isHealthy: boolean;
  shouldPause: boolean;
  pauseReason?: string;
}

// ============================================================================
// MONITORING SERVICE
// ============================================================================

export class SyntheticMLTrainingMonitor {
  private state: TrainingMonitorState;
  private readonly thresholds = MONITORING_THRESHOLDS;

  constructor(
    runId: string,
    modelArchitecture: ModelArchitecture,
    totalEpochs: number
  ) {
    this.state = {
      runId,
      modelArchitecture,
      totalEpochs,
      currentEpoch: 0,
      epochMetrics: [],
      driftAlerts: [],
      isHealthy: true,
      shouldPause: false,
    };
  }

  /**
   * Record metrics for an epoch and check for drift
   */
  recordEpochMetrics(metrics: Omit<EpochMetrics, 'phase'>): DriftAlert[] {
    const phase = SyntheticMLTrainingValidation.getCurrentPhase(
      metrics.epoch,
      this.state.totalEpochs
    );

    const fullMetrics: EpochMetrics = {
      ...metrics,
      phase,
    };

    this.state.epochMetrics.push(fullMetrics);
    this.state.currentEpoch = metrics.epoch;

    // Check for drift and generate alerts
    const newAlerts = this.checkForDrift(fullMetrics);
    this.state.driftAlerts.push(...newAlerts);

    // Update health status
    this.updateHealthStatus(newAlerts);

    return newAlerts;
  }

  /**
   * Check metrics against thresholds for drift detection
   */
  private checkForDrift(metrics: EpochMetrics): DriftAlert[] {
    const alerts: DriftAlert[] = [];

    // 1. Loss divergence check
    const lossDivergence = Math.abs(metrics.realBatchLoss - metrics.syntheticBatchLoss) /
      Math.max(metrics.realBatchLoss, 0.0001);

    if (lossDivergence > this.thresholds.lossDivergenceMax) {
      const severity = lossDivergence > this.thresholds.lossDivergenceMax * 1.5 
        ? 'critical' : 'warning';
      alerts.push({
        epoch: metrics.epoch,
        metric: 'loss_divergence',
        currentValue: lossDivergence,
        threshold: this.thresholds.lossDivergenceMax,
        severity,
        message: `Loss divergence ${(lossDivergence * 100).toFixed(1)}% exceeds threshold`,
        recommendedAction: severity === 'critical'
          ? 'Reduce synthetic data ratio or pause training'
          : 'Monitor closely, consider reducing synthetic ratio',
      });
    }

    // 2. Gradient norm imbalance check
    const gradientImbalance = Math.abs(metrics.realGradientNorm - metrics.syntheticGradientNorm) /
      Math.max(metrics.realGradientNorm, 0.0001);

    if (gradientImbalance > this.thresholds.gradientNormImbalanceMax) {
      const severity = gradientImbalance > this.thresholds.gradientNormImbalanceMax * 1.5 
        ? 'critical' : 'warning';
      alerts.push({
        epoch: metrics.epoch,
        metric: 'gradient_norm_imbalance',
        currentValue: gradientImbalance,
        threshold: this.thresholds.gradientNormImbalanceMax,
        severity,
        message: `Gradient norm imbalance ${(gradientImbalance * 100).toFixed(1)}% exceeds threshold`,
        recommendedAction: severity === 'critical'
          ? 'Synthetic data may be dominating gradients - pause training'
          : 'Adjust learning rate or batch composition',
      });
    }

    // 3. Feature embedding overlap check
    if (metrics.featureEmbeddingOverlap < this.thresholds.featureEmbeddingOverlapMin) {
      const severity = metrics.featureEmbeddingOverlap < this.thresholds.featureEmbeddingOverlapMin * 0.8 
        ? 'critical' : 'warning';
      alerts.push({
        epoch: metrics.epoch,
        metric: 'feature_embedding_overlap',
        currentValue: metrics.featureEmbeddingOverlap,
        threshold: this.thresholds.featureEmbeddingOverlapMin,
        severity,
        message: `Feature embedding overlap ${(metrics.featureEmbeddingOverlap * 100).toFixed(1)}% below minimum`,
        recommendedAction: severity === 'critical'
          ? 'Model learning separate representations - critical issue'
          : 'Check synthetic data distribution match',
      });
    }

    // 4. Activation drift check
    if (metrics.activationDrift > this.thresholds.activationDriftMax) {
      const severity = metrics.activationDrift > this.thresholds.activationDriftMax * 1.5 
        ? 'critical' : 'warning';
      alerts.push({
        epoch: metrics.epoch,
        metric: 'activation_drift',
        currentValue: metrics.activationDrift,
        threshold: this.thresholds.activationDriftMax,
        severity,
        message: `Activation drift ${(metrics.activationDrift * 100).toFixed(1)}% exceeds threshold`,
        recommendedAction: severity === 'critical'
          ? 'Synthetic data causing feature drift - pause training'
          : 'Monitor activation patterns closely',
      });
    }

    // 5. Saliency consistency check
    if (metrics.saliencyConsistency < this.thresholds.saliencyConsistencyMin) {
      const severity = metrics.saliencyConsistency < this.thresholds.saliencyConsistencyMin * 0.9 
        ? 'critical' : 'warning';
      alerts.push({
        epoch: metrics.epoch,
        metric: 'saliency_consistency',
        currentValue: metrics.saliencyConsistency,
        threshold: this.thresholds.saliencyConsistencyMin,
        severity,
        message: `Saliency consistency ${(metrics.saliencyConsistency * 100).toFixed(1)}% below minimum`,
        recommendedAction: severity === 'critical'
          ? 'Model attention patterns diverging - critical interpretability issue'
          : 'Review saliency maps for real vs synthetic',
      });
    }

    // 6. Phase-specific synthetic ratio check
    const syntheticAllowed = SyntheticMLTrainingValidation.isEpochSyntheticAllowed(
      metrics.epoch,
      this.state.totalEpochs
    );

    if (!syntheticAllowed && metrics.syntheticRatioUsed > 0) {
      alerts.push({
        epoch: metrics.epoch,
        metric: 'curriculum_violation',
        currentValue: metrics.syntheticRatioUsed,
        threshold: 0,
        severity: 'critical',
        message: `Synthetic data used in ${metrics.phase} phase (not allowed)`,
        recommendedAction: 'Remove synthetic data from current training batch',
      });
    }

    return alerts;
  }

  /**
   * Update overall health status based on alerts
   */
  private updateHealthStatus(newAlerts: DriftAlert[]): void {
    const criticalAlerts = newAlerts.filter(a => a.severity === 'critical');
    
    if (criticalAlerts.length > 0) {
      this.state.isHealthy = false;
      this.state.shouldPause = true;
      this.state.pauseReason = criticalAlerts.map(a => a.message).join('; ');
    } else {
      // Check for accumulated warnings (> 3 in last 5 epochs)
      const recentAlerts = this.state.driftAlerts.filter(
        a => a.epoch > this.state.currentEpoch - 5
      );
      if (recentAlerts.length > 3) {
        this.state.isHealthy = false;
        this.state.pauseReason = 'Multiple drift warnings detected';
      }
    }
  }

  /**
   * Get current monitoring state
   */
  getState(): TrainingMonitorState {
    return { ...this.state };
  }

  /**
   * Get summary statistics
   */
  getSummary(): {
    totalEpochs: number;
    completedEpochs: number;
    totalAlerts: number;
    criticalAlerts: number;
    warningAlerts: number;
    isHealthy: boolean;
    averageLossDivergence: number;
    averageFeatureOverlap: number;
  } {
    const criticalCount = this.state.driftAlerts.filter(a => a.severity === 'critical').length;
    const warningCount = this.state.driftAlerts.filter(a => a.severity === 'warning').length;

    const avgLossDivergence = this.state.epochMetrics.length > 0
      ? this.state.epochMetrics.reduce((sum, m) => {
          return sum + Math.abs(m.realBatchLoss - m.syntheticBatchLoss) / 
            Math.max(m.realBatchLoss, 0.0001);
        }, 0) / this.state.epochMetrics.length
      : 0;

    const avgFeatureOverlap = this.state.epochMetrics.length > 0
      ? this.state.epochMetrics.reduce((sum, m) => sum + m.featureEmbeddingOverlap, 0) / 
        this.state.epochMetrics.length
      : 1;

    return {
      totalEpochs: this.state.totalEpochs,
      completedEpochs: this.state.epochMetrics.length,
      totalAlerts: this.state.driftAlerts.length,
      criticalAlerts: criticalCount,
      warningAlerts: warningCount,
      isHealthy: this.state.isHealthy,
      averageLossDivergence: avgLossDivergence,
      averageFeatureOverlap: avgFeatureOverlap,
    };
  }

  /**
   * Generate monitoring report for audit
   */
  generateAuditReport(): {
    runId: string;
    modelArchitecture: ModelArchitecture;
    monitoringPeriod: { start: Date; end: Date } | null;
    healthStatus: 'healthy' | 'degraded' | 'critical';
    alertSummary: Record<string, number>;
    recommendations: string[];
    epochMetricsTrend: {
      lossDivergenceTrend: 'stable' | 'increasing' | 'decreasing';
      featureOverlapTrend: 'stable' | 'increasing' | 'decreasing';
    };
  } {
    const summary = this.getSummary();
    
    let healthStatus: 'healthy' | 'degraded' | 'critical';
    if (summary.criticalAlerts > 0) {
      healthStatus = 'critical';
    } else if (summary.warningAlerts > 3) {
      healthStatus = 'degraded';
    } else {
      healthStatus = 'healthy';
    }

    const alertSummary: Record<string, number> = {};
    for (const alert of this.state.driftAlerts) {
      alertSummary[alert.metric] = (alertSummary[alert.metric] || 0) + 1;
    }

    const recommendations: string[] = [];
    if (summary.averageLossDivergence > 0.15) {
      recommendations.push('Consider reducing synthetic data ratio');
    }
    if (summary.averageFeatureOverlap < 0.85) {
      recommendations.push('Review synthetic data distribution matching');
    }
    if (summary.criticalAlerts > 0) {
      recommendations.push('Address critical alerts before continuing training');
    }

    // Calculate trends (simplified)
    const recentMetrics = this.state.epochMetrics.slice(-10);
    const olderMetrics = this.state.epochMetrics.slice(-20, -10);

    const lossDivergenceTrend = this.calculateTrend(
      olderMetrics.map(m => Math.abs(m.realBatchLoss - m.syntheticBatchLoss)),
      recentMetrics.map(m => Math.abs(m.realBatchLoss - m.syntheticBatchLoss))
    );

    const featureOverlapTrend = this.calculateTrend(
      olderMetrics.map(m => m.featureEmbeddingOverlap),
      recentMetrics.map(m => m.featureEmbeddingOverlap)
    );

    return {
      runId: this.state.runId,
      modelArchitecture: this.state.modelArchitecture,
      monitoringPeriod: this.state.epochMetrics.length > 0 ? {
        start: this.state.epochMetrics[0].timestamp,
        end: this.state.epochMetrics[this.state.epochMetrics.length - 1].timestamp,
      } : null,
      healthStatus,
      alertSummary,
      recommendations,
      epochMetricsTrend: {
        lossDivergenceTrend,
        featureOverlapTrend,
      },
    };
  }

  /**
   * Calculate trend direction from two periods
   */
  private calculateTrend(
    olderValues: number[],
    newerValues: number[]
  ): 'stable' | 'increasing' | 'decreasing' {
    if (olderValues.length === 0 || newerValues.length === 0) {
      return 'stable';
    }

    const olderAvg = olderValues.reduce((a, b) => a + b, 0) / olderValues.length;
    const newerAvg = newerValues.reduce((a, b) => a + b, 0) / newerValues.length;
    const changeRatio = (newerAvg - olderAvg) / Math.max(olderAvg, 0.0001);

    if (changeRatio > 0.1) return 'increasing';
    if (changeRatio < -0.1) return 'decreasing';
    return 'stable';
  }

  /**
   * Reset pause state (after addressing issues)
   */
  acknowledgePauseAndResume(): void {
    this.state.shouldPause = false;
    this.state.pauseReason = undefined;
    this.state.isHealthy = true;
  }
}

export default SyntheticMLTrainingMonitor;
