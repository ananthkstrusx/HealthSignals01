/**
 * AcuVital Temporal Smoothing Engine
 * 
 * Multi-window rolling analysis for stable biomarker estimation
 * - 5s, 10s, 15s windows
 * - Median/trimmed aggregation
 * - Spike rejection
 * - Variance collapse detection
 */

export interface SmoothingConfig {
  windowSizes: number[];     // Window sizes in seconds
  sampleRate: number;        // Samples per second
  spikeThreshold: number;    // Z-score threshold for spike rejection
  minWindowFill: number;     // Minimum fill ratio to use window (0-1)
  varianceFloor: number;     // Minimum variance before collapse detection
}

export interface SmoothedResult {
  value: number;
  confidence: number;
  windowsUsed: number;
  spikesCorrected: number;
  varianceCollapsed: boolean;
  convergenceStatus: 'pending' | 'converging' | 'converged' | 'failed';
}

const DEFAULT_CONFIG: SmoothingConfig = {
  windowSizes: [5, 10, 15],  // seconds
  sampleRate: 30,            // fps
  spikeThreshold: 2.5,       // z-score
  minWindowFill: 0.8,        // 80% fill required
  varianceFloor: 0.001,      // variance collapse threshold
};

/**
 * Rolling buffer for temporal data
 */
class RollingBuffer {
  private data: number[] = [];
  private maxSize: number;
  
  constructor(maxSize: number) {
    this.maxSize = maxSize;
  }
  
  push(value: number): void {
    this.data.push(value);
    if (this.data.length > this.maxSize) {
      this.data.shift();
    }
  }
  
  get values(): number[] {
    return [...this.data];
  }
  
  get length(): number {
    return this.data.length;
  }
  
  get isFull(): boolean {
    return this.data.length >= this.maxSize;
  }
  
  clear(): void {
    this.data = [];
  }
}

/**
 * Compute median of array
 */
function median(arr: number[]): number {
  if (arr.length === 0) return 0;
  const sorted = [...arr].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 !== 0
    ? sorted[mid]
    : (sorted[mid - 1] + sorted[mid]) / 2;
}

/**
 * Compute variance of array
 */
function variance(arr: number[]): number {
  if (arr.length < 2) return 0;
  const mean = arr.reduce((a, b) => a + b, 0) / arr.length;
  return arr.reduce((sum, val) => sum + Math.pow(val - mean, 2), 0) / (arr.length - 1);
}

/**
 * Compute z-score for value
 */
function zScore(value: number, arr: number[]): number {
  if (arr.length < 2) return 0;
  const mean = arr.reduce((a, b) => a + b, 0) / arr.length;
  const std = Math.sqrt(variance(arr));
  if (std === 0) return 0;
  return (value - mean) / std;
}

/**
 * Reject spikes using z-score method
 */
function rejectSpikes(values: number[], threshold: number): { cleaned: number[]; rejected: number } {
  if (values.length < 3) return { cleaned: values, rejected: 0 };
  
  const cleaned: number[] = [];
  let rejected = 0;
  
  for (const value of values) {
    const z = zScore(value, values);
    if (Math.abs(z) <= threshold) {
      cleaned.push(value);
    } else {
      rejected++;
    }
  }
  
  return { cleaned, rejected };
}

/**
 * Trimmed mean - removes top and bottom percentiles
 */
function trimmedMean(arr: number[], trimPercent: number = 0.1): number {
  if (arr.length === 0) return 0;
  const sorted = [...arr].sort((a, b) => a - b);
  const trimCount = Math.floor(sorted.length * trimPercent);
  const trimmed = sorted.slice(trimCount, sorted.length - trimCount);
  if (trimmed.length === 0) return median(arr);
  return trimmed.reduce((a, b) => a + b, 0) / trimmed.length;
}

/**
 * Temporal Smoothing Engine class
 */
export class TemporalSmoothingEngine {
  private config: SmoothingConfig;
  private buffers: Map<number, RollingBuffer>;
  
  constructor(config: Partial<SmoothingConfig> = {}) {
    this.config = { ...DEFAULT_CONFIG, ...config };
    this.buffers = new Map();
    
    // Initialize buffers for each window size
    for (const windowSize of this.config.windowSizes) {
      const bufferSize = windowSize * this.config.sampleRate;
      this.buffers.set(windowSize, new RollingBuffer(bufferSize));
    }
  }
  
  /**
   * Add a new sample to all buffers
   */
  addSample(value: number): void {
    for (const buffer of this.buffers.values()) {
      buffer.push(value);
    }
  }
  
  /**
   * Get smoothed result from all windows
   */
  getSmoothedResult(): SmoothedResult {
    const windowResults: { size: number; value: number; variance: number; confidence: number }[] = [];
    let totalSpikesRejected = 0;
    let varianceCollapsed = false;
    
    for (const [windowSize, buffer] of this.buffers.entries()) {
      const fillRatio = buffer.length / (windowSize * this.config.sampleRate);
      
      if (fillRatio < this.config.minWindowFill) {
        continue; // Skip underfilled windows
      }
      
      // Reject spikes
      const { cleaned, rejected } = rejectSpikes(buffer.values, this.config.spikeThreshold);
      totalSpikesRejected += rejected;
      
      if (cleaned.length < 3) continue;
      
      // Compute smoothed value using trimmed mean
      const smoothedValue = trimmedMean(cleaned);
      const var_ = variance(cleaned);
      
      // Check for variance collapse
      if (var_ < this.config.varianceFloor) {
        varianceCollapsed = true;
      }
      
      // Confidence based on fill ratio and variance
      const confidence = fillRatio * (1 - Math.min(1, var_ * 10));
      
      windowResults.push({
        size: windowSize,
        value: smoothedValue,
        variance: var_,
        confidence,
      });
    }
    
    // Determine convergence status
    let convergenceStatus: SmoothedResult['convergenceStatus'] = 'pending';
    if (windowResults.length >= 3) {
      // Check if all windows agree within tolerance
      const values = windowResults.map(r => r.value);
      const range = Math.max(...values) - Math.min(...values);
      const avgValue = values.reduce((a, b) => a + b, 0) / values.length;
      const relativeRange = avgValue !== 0 ? range / avgValue : 0;
      
      if (relativeRange < 0.05) {
        convergenceStatus = 'converged';
      } else if (relativeRange < 0.15) {
        convergenceStatus = 'converging';
      }
    } else if (windowResults.length >= 1) {
      convergenceStatus = 'converging';
    }
    
    // Compute final value (weighted by window confidence)
    let finalValue = 0;
    let totalWeight = 0;
    let avgConfidence = 0;
    
    for (const result of windowResults) {
      finalValue += result.value * result.confidence;
      totalWeight += result.confidence;
      avgConfidence += result.confidence;
    }
    
    if (totalWeight > 0) {
      finalValue /= totalWeight;
      avgConfidence /= windowResults.length;
    }
    
    return {
      value: finalValue,
      confidence: avgConfidence,
      windowsUsed: windowResults.length,
      spikesCorrected: totalSpikesRejected,
      varianceCollapsed,
      convergenceStatus: varianceCollapsed ? 'failed' : convergenceStatus,
    };
  }
  
  /**
   * Reset all buffers
   */
  reset(): void {
    for (const buffer of this.buffers.values()) {
      buffer.clear();
    }
  }
  
  /**
   * Get buffer fill status
   */
  getBufferStatus(): { windowSize: number; fillPercent: number }[] {
    const status: { windowSize: number; fillPercent: number }[] = [];
    for (const [windowSize, buffer] of this.buffers.entries()) {
      const maxSize = windowSize * this.config.sampleRate;
      status.push({
        windowSize,
        fillPercent: (buffer.length / maxSize) * 100,
      });
    }
    return status;
  }
}

/**
 * Create a new temporal smoothing engine with default config
 */
export function createSmoothingEngine(config?: Partial<SmoothingConfig>): TemporalSmoothingEngine {
  return new TemporalSmoothingEngine(config);
}
