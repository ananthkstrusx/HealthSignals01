/**
 * Auto-Training Service for VitalFusion ML
 * Non-blocking incremental training until targets are met
 */

import { MLTrainingService, TrainingSession, BiomarkerMetrics } from './mlTrainingService';

export interface AutoTrainingConfig {
  targetAccuracy: number;
  targetSensitivity: number;
  targetSpecificity: number;
  targetConfidence: number;
  batchSize: number;
  maxIterations: number;
  onProgress?: (state: AutoTrainingState) => void;
  onComplete?: (session: TrainingSession) => void;
}

export interface AutoTrainingState {
  isRunning: boolean;
  iteration: number;
  totalSamples: number;
  currentMetrics: {
    accuracy: number;
    sensitivity: number;
    specificity: number;
    confidence: number;
  };
  targetsMet: boolean;
  phase: 'idle' | 'training' | 'evaluating' | 'complete' | 'stopped';
  message: string;
  session: TrainingSession | null;
}

const DEFAULT_CONFIG: AutoTrainingConfig = {
  targetAccuracy: 90,
  targetSensitivity: 90,
  targetSpecificity: 90,
  targetConfidence: 90,
  batchSize: 5000,
  maxIterations: 50,
};

class AutoTrainingServiceClass {
  private config: AutoTrainingConfig = DEFAULT_CONFIG;
  private state: AutoTrainingState = this.getInitialState();
  private abortController: AbortController | null = null;
  private animationFrameId: number | null = null;

  private getInitialState(): AutoTrainingState {
    return {
      isRunning: false,
      iteration: 0,
      totalSamples: 0,
      currentMetrics: { accuracy: 0, sensitivity: 0, specificity: 0, confidence: 0 },
      targetsMet: false,
      phase: 'idle',
      message: 'Ready to start auto-training',
      session: null,
    };
  }

  /**
   * Start auto-training with non-blocking execution
   */
  async start(config?: Partial<AutoTrainingConfig>): Promise<void> {
    if (this.state.isRunning) {
      console.warn('Auto-training already running');
      return;
    }

    this.config = { ...DEFAULT_CONFIG, ...config };
    this.abortController = new AbortController();
    
    // Get existing session to continue from
    const existingSession = MLTrainingService.getLatestSession();
    const startingSamples = existingSession?.trainingSamples || 0;
    const startingMetrics = existingSession ? this.computeAverageMetrics(existingSession.metrics) : 
      { accuracy: 0, sensitivity: 0, specificity: 0, confidence: 0 };

    this.state = {
      isRunning: true,
      iteration: 0,
      totalSamples: startingSamples,
      currentMetrics: startingMetrics,
      targetsMet: false,
      phase: 'training',
      message: 'Starting auto-training...',
      session: existingSession,
    };

    this.notifyProgress();

    // Run training loop using requestIdleCallback for non-blocking execution
    await this.runTrainingLoop();
  }

  /**
   * Stop auto-training
   */
  stop(): void {
    if (this.abortController) {
      this.abortController.abort();
    }
    if (this.animationFrameId) {
      cancelAnimationFrame(this.animationFrameId);
    }
    this.state = {
      ...this.state,
      isRunning: false,
      phase: 'stopped',
      message: 'Auto-training stopped by user',
    };
    this.notifyProgress();
  }

  /**
   * Get current state
   */
  getState(): AutoTrainingState {
    return { ...this.state };
  }

  /**
   * Non-blocking training loop using scheduler
   */
  private async runTrainingLoop(): Promise<void> {
    while (
      this.state.isRunning && 
      !this.state.targetsMet && 
      this.state.iteration < this.config.maxIterations
    ) {
      if (this.abortController?.signal.aborted) {
        break;
      }

      // Yield to main thread between iterations
      await this.yieldToMain();

      this.state.iteration++;
      this.state.phase = 'training';
      this.state.message = `Training iteration ${this.state.iteration}/${this.config.maxIterations}...`;
      this.notifyProgress();

      try {
        // Run training batch (non-blocking via internal yields)
        const session = await MLTrainingService.startTrainingIncremental(
          this.config.batchSize,
          Math.floor(this.config.batchSize * 0.4),
          50,
          this.state.totalSamples
        );

        this.state.session = session;
        this.state.totalSamples = session.trainingSamples;

        // Evaluate metrics
        this.state.phase = 'evaluating';
        this.state.message = 'Evaluating metrics...';
        this.notifyProgress();

        await this.yieldToMain();

        const metrics = this.computeAverageMetrics(session.metrics);
        this.state.currentMetrics = metrics;

        // Check if targets met
        this.state.targetsMet = this.checkTargetsMet(metrics);

        if (this.state.targetsMet) {
          this.state.phase = 'complete';
          this.state.message = `🎯 All targets reached after ${this.state.totalSamples.toLocaleString()} samples!`;
          this.state.isRunning = false;
        } else {
          this.state.message = `Iteration ${this.state.iteration}: Acc=${metrics.accuracy.toFixed(1)}%, Sens=${metrics.sensitivity.toFixed(1)}%, Spec=${metrics.specificity.toFixed(1)}%`;
        }

        this.notifyProgress();

        // Small delay between iterations for UI responsiveness
        await new Promise(r => setTimeout(r, 100));

      } catch (error) {
        console.error('Auto-training iteration error:', error);
        this.state.message = `Error in iteration ${this.state.iteration}: ${error}`;
        this.notifyProgress();
      }
    }

    // Final state
    if (!this.state.targetsMet && this.state.isRunning) {
      this.state.phase = 'complete';
      this.state.message = `Max iterations reached. Best: Acc=${this.state.currentMetrics.accuracy.toFixed(1)}%`;
      this.state.isRunning = false;
      this.notifyProgress();
    }

    // Call completion callback
    if (this.config.onComplete && this.state.session) {
      this.config.onComplete(this.state.session);
    }
  }

  /**
   * Yield to main thread for UI responsiveness
   */
  private yieldToMain(): Promise<void> {
    return new Promise(resolve => {
      if ('requestIdleCallback' in window) {
        (window as any).requestIdleCallback(() => resolve(), { timeout: 50 });
      } else {
        setTimeout(resolve, 0);
      }
    });
  }

  /**
   * Compute average metrics from biomarker metrics
   */
  private computeAverageMetrics(metrics: BiomarkerMetrics): {
    accuracy: number;
    sensitivity: number;
    specificity: number;
    confidence: number;
  } {
    const biomarkers = Object.keys(metrics) as (keyof BiomarkerMetrics)[];
    if (biomarkers.length === 0) {
      return { accuracy: 0, sensitivity: 0, specificity: 0, confidence: 0 };
    }

    let totalAcc = 0, totalSens = 0, totalSpec = 0, totalR2 = 0;
    let count = 0;

    for (const key of biomarkers) {
      const m = metrics[key];
      if (m && typeof m.accuracy === 'number') {
        totalAcc += m.accuracy;
        totalSens += m.sensitivity || 0;
        totalSpec += m.specificity || 0;
        totalR2 += Math.max(0, m.r2 || 0); // R² can be negative, treat as 0
        count++;
      }
    }

    const avgR2 = count > 0 ? totalR2 / count : 0;
    // Confidence derived from R² and accuracy
    const confidence = count > 0 ? (avgR2 * 50 + (totalAcc / count) * 0.5) : 0;

    return count > 0 ? {
      accuracy: totalAcc / count,
      sensitivity: totalSens / count,
      specificity: totalSpec / count,
      confidence: Math.min(99, confidence),
    } : { accuracy: 0, sensitivity: 0, specificity: 0, confidence: 0 };
  }

  /**
   * Check if all targets are met
   */
  private checkTargetsMet(metrics: {
    accuracy: number;
    sensitivity: number;
    specificity: number;
    confidence: number;
  }): boolean {
    return (
      metrics.accuracy >= this.config.targetAccuracy &&
      metrics.sensitivity >= this.config.targetSensitivity &&
      metrics.specificity >= this.config.targetSpecificity &&
      metrics.confidence >= this.config.targetConfidence
    );
  }

  /**
   * Notify progress callback
   */
  private notifyProgress(): void {
    if (this.config.onProgress) {
      this.config.onProgress({ ...this.state });
    }
    
    // Dispatch custom event for cross-component communication
    window.dispatchEvent(new CustomEvent('auto-training-progress', {
      detail: { ...this.state }
    }));
  }

  /**
   * Reset state
   */
  reset(): void {
    this.stop();
    this.state = this.getInitialState();
    this.notifyProgress();
  }
}

export const AutoTrainingService = new AutoTrainingServiceClass();
