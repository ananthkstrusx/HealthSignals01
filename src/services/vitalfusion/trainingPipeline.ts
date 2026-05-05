/**
 * LF-009: Training Pipeline Stabilization
 * Implements learning rate scheduling, improved regularization, and early stopping
 */

export interface TrainingConfig {
  epochs: number;
  learningRate: number;
  dropout: number;
  weightDecay: number;
  patience: number; // For early stopping
  minDelta: number; // Minimum improvement for early stopping
  lrScheduler: 'constant' | 'reduce_on_plateau' | 'cosine_annealing';
  lrReductionFactor: number;
  lrPatience: number;
}

export interface TrainingState {
  epoch: number;
  learningRate: number;
  trainLoss: number;
  valLoss: number;
  valR2: number;
  bestValR2: number;
  bestEpoch: number;
  patienceCounter: number;
  shouldStop: boolean;
}

export class TrainingPipeline {
  private config: TrainingConfig;
  private state: TrainingState;
  private lossHistory: number[] = [];

  constructor(config: Partial<TrainingConfig> = {}) {
    this.config = {
      epochs: config.epochs ?? 50,
      learningRate: config.learningRate ?? 0.001,
      dropout: config.dropout ?? 0.25,
      weightDecay: config.weightDecay ?? 0.0005,
      patience: config.patience ?? 10,
      minDelta: config.minDelta ?? 0.001,
      lrScheduler: config.lrScheduler ?? 'reduce_on_plateau',
      lrReductionFactor: config.lrReductionFactor ?? 0.5,
      lrPatience: config.lrPatience ?? 5
    };

    this.state = {
      epoch: 0,
      learningRate: this.config.learningRate,
      trainLoss: Infinity,
      valLoss: Infinity,
      valR2: -Infinity,
      bestValR2: -Infinity,
      bestEpoch: 0,
      patienceCounter: 0,
      shouldStop: false
    };
  }

  /**
   * Learning rate finder (exponential search from min to max)
   */
  static async findLearningRate(
    trainFunc: (lr: number) => Promise<number>,
    minLR: number = 1e-5,
    maxLR: number = 1e-2,
    steps: number = 20
  ): Promise<number> {
    const logMin = Math.log10(minLR);
    const logMax = Math.log10(maxLR);
    const stepSize = (logMax - logMin) / steps;

    const results: { lr: number; loss: number }[] = [];

    console.log('🔍 Learning rate finder: searching range', minLR, 'to', maxLR);

    for (let i = 0; i <= steps; i++) {
      const lr = Math.pow(10, logMin + i * stepSize);
      const loss = await trainFunc(lr);
      results.push({ lr, loss });
      
      // Early stop if loss explodes
      if (loss > 1e6) break;
    }

    // Find LR with minimum loss
    const best = results.reduce((best, curr) => 
      curr.loss < best.loss ? curr : best
    );

    console.log(`✅ Optimal learning rate found: ${best.lr.toExponential(2)} (loss: ${best.loss.toFixed(4)})`);
    return best.lr;
  }

  /**
   * Update learning rate based on scheduler
   */
  updateLearningRate(): void {
    if (this.config.lrScheduler === 'constant') {
      return; // No change
    }

    if (this.config.lrScheduler === 'reduce_on_plateau') {
      // Reduce LR if validation hasn't improved
      if (this.lossHistory.length >= this.config.lrPatience) {
        const recentLosses = this.lossHistory.slice(-this.config.lrPatience);
        const improving = recentLosses.some((loss, i) => 
          i > 0 && loss < recentLosses[i - 1] - this.config.minDelta
        );

        if (!improving) {
          this.state.learningRate *= this.config.lrReductionFactor;
          console.log(`📉 Reduced learning rate to ${this.state.learningRate.toExponential(2)}`);
        }
      }
    }

    if (this.config.lrScheduler === 'cosine_annealing') {
      // Cosine annealing schedule
      const progress = this.state.epoch / this.config.epochs;
      this.state.learningRate = this.config.learningRate * 
        (0.5 * (1 + Math.cos(Math.PI * progress)));
    }
  }

  /**
   * Check early stopping criteria
   */
  checkEarlyStopping(valR2: number): boolean {
    if (valR2 > this.state.bestValR2 + this.config.minDelta) {
      // Improved
      this.state.bestValR2 = valR2;
      this.state.bestEpoch = this.state.epoch;
      this.state.patienceCounter = 0;
      return false;
    } else {
      // No improvement
      this.state.patienceCounter++;
      
      if (this.state.patienceCounter >= this.config.patience) {
        console.log(`⏹️  Early stopping at epoch ${this.state.epoch} (best: epoch ${this.state.bestEpoch}, R²=${this.state.bestValR2.toFixed(4)})`);
        return true;
      }
      
      return false;
    }
  }

  /**
   * Step through one epoch
   */
  step(trainLoss: number, valLoss: number, valR2: number): boolean {
    this.state.epoch++;
    this.state.trainLoss = trainLoss;
    this.state.valLoss = valLoss;
    this.state.valR2 = valR2;

    this.lossHistory.push(valLoss);

    // Update learning rate
    this.updateLearningRate();

    // Check early stopping
    this.state.shouldStop = this.checkEarlyStopping(valR2);

    return this.state.shouldStop;
  }

  /**
   * Apply L2 regularization (weight decay)
   */
  applyWeightDecay(weights: number[]): number[] {
    const decay = 1 - this.config.weightDecay * this.state.learningRate;
    return weights.map(w => w * decay);
  }

  /**
   * Apply dropout mask
   */
  applyDropout(values: number[]): number[] {
    if (this.config.dropout === 0) return values;

    return values.map(v => 
      Math.random() > this.config.dropout ? v / (1 - this.config.dropout) : 0
    );
  }

  /**
   * Get current state
   */
  getState(): TrainingState {
    return { ...this.state };
  }

  /**
   * Get config
   */
  getConfig(): TrainingConfig {
    return { ...this.config };
  }

  /**
   * Log training progress
   */
  logProgress(): void {
    const epochStr = `Epoch ${this.state.epoch}/${this.config.epochs}`;
    const lrStr = `LR: ${this.state.learningRate.toExponential(2)}`;
    const trainLossStr = `Train Loss: ${this.state.trainLoss.toFixed(4)}`;
    const valLossStr = `Val Loss: ${this.state.valLoss.toFixed(4)}`;
    const r2Str = `Val R²: ${this.state.valR2.toFixed(4)}`;
    const bestStr = `Best R²: ${this.state.bestValR2.toFixed(4)} @ epoch ${this.state.bestEpoch}`;

    console.log(`📊 ${epochStr} | ${lrStr} | ${trainLossStr} | ${valLossStr} | ${r2Str} | ${bestStr}`);
  }
}
