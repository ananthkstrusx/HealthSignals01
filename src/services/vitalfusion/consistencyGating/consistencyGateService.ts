/**
 * Consistency Gate Service
 * 
 * Implements short-interval consistency gating to ensure outputs reflect
 * true physiological state rather than measurement variability.
 * 
 * Key principles:
 * - Within 10-minute window, physiology doesn't meaningfully change
 * - Significant variation = signal noise, not health change
 * - Consistency is mandatory before surfacing or trending values
 */

import { 
  ScanConditions, 
  ConsistencyGateResult, 
  ConsistencyLevel,
  ParameterGateResult,
  StoredScanRecord,
  CONSISTENCY_MESSAGES,
  REGULATORY_NOTE
} from './types';
import { PARAMETER_DYNAMICS, getParameterDynamics, normalizeParameterName } from './parameterDynamics';
import { secureLog } from '@/utils/secureLogger';

export class ConsistencyGateService {
  // Configuration constants
  private readonly SHORT_INTERVAL_MS = 30 * 60 * 1000; // 30 minutes - physiological consistency window
  private readonly CONDITION_SIMILARITY_THRESHOLD = 0.70;
  private readonly MIN_SCANS_FOR_GATING = 1;
  
  // In-memory cache of recent scans (session-based)
  private recentScans: StoredScanRecord[] = [];
  private readonly MAX_CACHED_SCANS = 10;

  /**
   * Main entry point: Apply consistency gating to a new scan
   */
  async applyConsistencyGate(
    userId: string,
    currentScan: { 
      values: Record<string, number>; 
      conditions: ScanConditions;
      scanId?: string;
    }
  ): Promise<ConsistencyGateResult> {
    const timestamp = new Date().toISOString();
    
    secureLog.log('🔒 ConsistencyGate: Starting gating process', {
      paramCount: Object.keys(currentScan.values).length,
      hasConditions: !!currentScan.conditions
    });

    // 1. Filter to short-interval scans
    const shortIntervalScans = this.filterShortIntervalScans(
      currentScan.conditions.timestamp
    );

    // 2. No recent scans = no gating needed
    if (shortIntervalScans.length < this.MIN_SCANS_FOR_GATING) {
      secureLog.log('🔒 ConsistencyGate: No short-interval scans, passing through');
      return this.createPassthroughResult(currentScan.values, timestamp);
    }

    // 3. Check condition comparability
    const comparableScans = shortIntervalScans.filter(scan =>
      this.areConditionsComparable(currentScan.conditions, scan.conditions)
    );

    if (comparableScans.length === 0) {
      secureLog.log('🔒 ConsistencyGate: Conditions not comparable, marking variant');
      return this.createConditionVariantResult(currentScan.values, timestamp);
    }

    // 4. Apply parameter-specific gating
    const gateResult = this.applyParameterGating(
      currentScan.values,
      comparableScans,
      timestamp
    );

    // 5. Store current scan for future comparisons
    this.storeScanRecord({
      id: currentScan.scanId || `scan-${Date.now()}`,
      timestamp: currentScan.conditions.timestamp,
      values: currentScan.values,
      conditions: currentScan.conditions,
      consistencyResult: gateResult
    });

    secureLog.log('🔒 ConsistencyGate: Gating complete', {
      level: gateResult.consistencyLevel,
      confidence: gateResult.confidenceAdjustment,
      rescan: gateResult.rescanRecommended
    });

    return gateResult;
  }

  /**
   * Filter scans within short-interval window
   */
  private filterShortIntervalScans(currentTimestamp: string): StoredScanRecord[] {
    const currentTime = new Date(currentTimestamp).getTime();
    
    return this.recentScans.filter(scan => {
      const scanTime = new Date(scan.timestamp).getTime();
      const diff = currentTime - scanTime;
      return diff > 0 && diff <= this.SHORT_INTERVAL_MS;
    });
  }

  /**
   * Check if scan conditions are comparable for gating
   */
  private areConditionsComparable(
    current: ScanConditions,
    previous: ScanConditions
  ): boolean {
    // Check device match (if available)
    if (current.deviceId && previous.deviceId && current.deviceId !== previous.deviceId) {
      return false;
    }

    // Check rest state match (critical)
    if (current.isAtRest !== previous.isAtRest) {
      return false;
    }

    // Calculate similarity scores (0-1 each)
    const lightingSimilarity = 1 - Math.abs(current.lightingScore - previous.lightingScore) / 100;
    const motionSimilarity = 1 - Math.abs(current.motionScore - previous.motionScore) / 100;
    const framingSimilarity = 1 - Math.abs(current.facialFraming - previous.facialFraming) / 100;
    const snrSimilarity = 1 - Math.abs(current.snr - previous.snr);

    // Weight the factors
    const overallSimilarity = (
      lightingSimilarity * 0.25 +
      motionSimilarity * 0.30 +
      framingSimilarity * 0.20 +
      snrSimilarity * 0.25
    );

    return overallSimilarity >= this.CONDITION_SIMILARITY_THRESHOLD;
  }

  /**
   * Apply parameter-specific gating based on dynamics class
   */
  private applyParameterGating(
    currentValues: Record<string, number>,
    comparableScans: StoredScanRecord[],
    timestamp: string
  ): ConsistencyGateResult {
    const gatedValues: Record<string, number | null> = {};
    const parameterFlags: Record<string, ParameterGateResult> = {};
    const robustAggregate: Record<string, number> = {};
    
    let overallConsistency: ConsistencyLevel = 'consistent';
    let confidenceMultiplier = 1.0;
    let withheldCount = 0;
    let smoothedCount = 0;

    for (const [paramName, currentValue] of Object.entries(currentValues)) {
      const normalizedName = normalizeParameterName(paramName);
      const config = getParameterDynamics(normalizedName);
      
      // Unknown parameter: pass through
      if (!config) {
        gatedValues[paramName] = currentValue;
        parameterFlags[paramName] = {
          originalValue: currentValue,
          gatedValue: currentValue,
          deviation: 0,
          withinTolerance: true,
          action: 'passthrough',
          dynamicsClass: 'fast'
        };
        continue;
      }

      // Gather values from comparable scans
      const recentValues = comparableScans
        .map(s => s.values[paramName] ?? s.values[normalizedName])
        .filter((v): v is number => v !== undefined && v !== null && !isNaN(v));

      // No comparison data: pass through
      if (recentValues.length === 0) {
        gatedValues[paramName] = currentValue;
        parameterFlags[paramName] = {
          originalValue: currentValue,
          gatedValue: currentValue,
          deviation: 0,
          withinTolerance: true,
          action: 'passthrough',
          dynamicsClass: config.dynamicsClass
        };
        continue;
      }

      // Calculate baseline (median of recent values)
      const median = this.calculateMedian(recentValues);
      const deviation = median !== 0 ? Math.abs(currentValue - median) / median : 0;

      // Check tolerance based on config
      const withinTolerance = this.checkWithinTolerance(currentValue, median, config);
      const isMajorDeviation = deviation > config.maxAllowedDeviation;

      // Apply gating action based on dynamics class and deviation
      const gateResult = this.determineGatingAction(
        currentValue,
        median,
        recentValues,
        config,
        withinTolerance,
        isMajorDeviation
      );

      gatedValues[paramName] = gateResult.gatedValue;
      parameterFlags[paramName] = {
        originalValue: currentValue,
        gatedValue: gateResult.gatedValue,
        deviation,
        withinTolerance,
        action: gateResult.action,
        dynamicsClass: config.dynamicsClass,
        reason: gateResult.reason
      };

      if (gateResult.gatedValue !== null) {
        robustAggregate[paramName] = gateResult.gatedValue;
      }

      // Update overall consistency and confidence
      if (gateResult.action === 'withheld') {
        withheldCount++;
        confidenceMultiplier *= 0.5;
        if (overallConsistency !== 'major_inconsistency') {
          overallConsistency = 'major_inconsistency';
        }
      } else if (gateResult.action === 'smoothed') {
        smoothedCount++;
        confidenceMultiplier *= 0.85;
        if (overallConsistency === 'consistent') {
          overallConsistency = 'mild_inconsistency';
        }
      }
    }

    // Generate appropriate user message
    const userMessage = this.generateUserMessage(overallConsistency, withheldCount, smoothedCount);
    const clinicianNote = this.generateClinicianNote(parameterFlags, comparableScans.length);

    return {
      isConsistent: overallConsistency === 'consistent',
      consistencyLevel: overallConsistency,
      gatedValues,
      confidenceAdjustment: Math.max(0.4, Math.min(1.2, confidenceMultiplier)),
      parameterFlags,
      robustAggregate: Object.keys(robustAggregate).length > 0 ? robustAggregate : undefined,
      userMessage,
      clinicianNote,
      rescanRecommended: overallConsistency === 'major_inconsistency',
      rescanReason: overallConsistency === 'major_inconsistency' 
        ? 'Scan conditions may have affected accuracy. A re-scan under improved conditions is recommended.'
        : undefined,
      shortIntervalDetected: true,
      comparableScansCount: comparableScans.length,
      gatingTimestamp: timestamp
    };
  }

  /**
   * Determine gating action for a single parameter
   */
  private determineGatingAction(
    currentValue: number,
    median: number,
    recentValues: number[],
    config: typeof PARAMETER_DYNAMICS[string],
    withinTolerance: boolean,
    isMajorDeviation: boolean
  ): { gatedValue: number | null; action: ParameterGateResult['action']; reason?: string } {
    
    // Within tolerance: accept
    if (withinTolerance) {
      return { gatedValue: currentValue, action: 'accepted' };
    }

    // Major deviation in slow-dynamics: WITHHOLD (measurement noise)
    if (isMajorDeviation && config.dynamicsClass === 'slow') {
      return { 
        gatedValue: null, 
        action: 'withheld',
        reason: `${config.dynamicsClass}-dynamics biomarker showed ${(isMajorDeviation ? 'major' : 'minor')} deviation (>${config.maxAllowedDeviation * 100}%); value withheld as measurement noise`
      };
    }

    // Major deviation in medium-dynamics: also withhold
    if (isMajorDeviation && config.dynamicsClass === 'medium') {
      return { 
        gatedValue: null, 
        action: 'withheld',
        reason: `${config.dynamicsClass}-dynamics metric exceeded maximum deviation threshold`
      };
    }

    // Mild inconsistency: use robust aggregate (trimmed mean)
    const allValues = [...recentValues, currentValue];
    const trimmedMean = this.calculateTrimmedMean(allValues);
    
    return { 
      gatedValue: trimmedMean, 
      action: 'smoothed',
      reason: `Value smoothed using trimmed mean of ${allValues.length} readings`
    };
  }

  /**
   * Check if value is within tolerance band
   */
  private checkWithinTolerance(
    currentValue: number,
    baseline: number,
    config: typeof PARAMETER_DYNAMICS[string]
  ): boolean {
    if (config.toleranceBand.absolute !== undefined) {
      return Math.abs(currentValue - baseline) <= config.toleranceBand.absolute;
    }
    if (config.toleranceBand.percentage !== undefined && baseline !== 0) {
      const deviation = Math.abs(currentValue - baseline) / baseline;
      return deviation <= config.toleranceBand.percentage;
    }
    return true;
  }

  /**
   * Calculate median of an array
   */
  private calculateMedian(values: number[]): number {
    if (values.length === 0) return 0;
    const sorted = [...values].sort((a, b) => a - b);
    const mid = Math.floor(sorted.length / 2);
    return sorted.length % 2 !== 0 
      ? sorted[mid] 
      : (sorted[mid - 1] + sorted[mid]) / 2;
  }

  /**
   * Calculate trimmed mean (remove outliers)
   */
  private calculateTrimmedMean(values: number[], trimPercent: number = 0.1): number {
    if (values.length < 3) {
      return this.calculateMedian(values);
    }
    
    const sorted = [...values].sort((a, b) => a - b);
    const trimCount = Math.floor(sorted.length * trimPercent);
    const trimmed = sorted.slice(trimCount, sorted.length - trimCount);
    
    if (trimmed.length === 0) {
      return this.calculateMedian(values);
    }
    
    return trimmed.reduce((sum, v) => sum + v, 0) / trimmed.length;
  }

  /**
   * Generate non-alarming user message
   */
  private generateUserMessage(
    level: ConsistencyLevel,
    withheldCount: number,
    smoothedCount: number
  ): string {
    switch (level) {
      case 'consistent':
        return CONSISTENCY_MESSAGES.consistent;
      case 'mild_inconsistency':
        return CONSISTENCY_MESSAGES.mild_inconsistency;
      case 'major_inconsistency':
        return CONSISTENCY_MESSAGES.major_inconsistency;
      case 'condition_variant':
        return CONSISTENCY_MESSAGES.condition_variant;
      default:
        return CONSISTENCY_MESSAGES.consistent;
    }
  }

  /**
   * Generate clinician note with technical details
   */
  private generateClinicianNote(
    flags: Record<string, ParameterGateResult>,
    comparableCount: number
  ): string {
    const withheld = Object.entries(flags)
      .filter(([_, f]) => f.action === 'withheld')
      .map(([name]) => name);
    
    const smoothed = Object.entries(flags)
      .filter(([_, f]) => f.action === 'smoothed')
      .map(([name]) => name);

    let note = `${REGULATORY_NOTE}\
\
Comparable scans: ${comparableCount}.`;
    
    if (withheld.length > 0) {
      note += `\
Withheld due to inconsistency: ${withheld.join(', ')}.`;
    }
    if (smoothed.length > 0) {
      note += `\
Smoothed via robust aggregate: ${smoothed.join(', ')}.`;
    }
    
    return note;
  }

  /**
   * Create passthrough result (no gating applied)
   */
  private createPassthroughResult(
    values: Record<string, number>,
    timestamp: string
  ): ConsistencyGateResult {
    const parameterFlags: Record<string, ParameterGateResult> = {};
    
    for (const [name, value] of Object.entries(values)) {
      const config = getParameterDynamics(normalizeParameterName(name));
      parameterFlags[name] = {
        originalValue: value,
        gatedValue: value,
        deviation: 0,
        withinTolerance: true,
        action: 'passthrough',
        dynamicsClass: config?.dynamicsClass || 'fast'
      };
    }

    return {
      isConsistent: true,
      consistencyLevel: 'consistent',
      gatedValues: { ...values },
      confidenceAdjustment: 1.0,
      parameterFlags,
      userMessage: CONSISTENCY_MESSAGES.no_comparison,
      rescanRecommended: false,
      shortIntervalDetected: false,
      comparableScansCount: 0,
      gatingTimestamp: timestamp
    };
  }

  /**
   * Create condition-variant result
   */
  private createConditionVariantResult(
    values: Record<string, number>,
    timestamp: string
  ): ConsistencyGateResult {
    const parameterFlags: Record<string, ParameterGateResult> = {};
    
    for (const [name, value] of Object.entries(values)) {
      const config = getParameterDynamics(normalizeParameterName(name));
      parameterFlags[name] = {
        originalValue: value,
        gatedValue: value,
        deviation: 0,
        withinTolerance: true,
        action: 'passthrough',
        dynamicsClass: config?.dynamicsClass || 'fast'
      };
    }

    return {
      isConsistent: true,
      consistencyLevel: 'condition_variant',
      gatedValues: { ...values },
      confidenceAdjustment: 0.95,
      parameterFlags,
      userMessage: CONSISTENCY_MESSAGES.condition_variant,
      clinicianNote: 'Scan conditions differed significantly from recent measurements. Direct comparison not applied.',
      rescanRecommended: false,
      shortIntervalDetected: true,
      comparableScansCount: 0,
      gatingTimestamp: timestamp
    };
  }

  /**
   * Store scan record for future comparisons
   */
  private storeScanRecord(record: StoredScanRecord): void {
    this.recentScans.push(record);
    
    // Keep only recent scans
    if (this.recentScans.length > this.MAX_CACHED_SCANS) {
      this.recentScans = this.recentScans.slice(-this.MAX_CACHED_SCANS);
    }
    
    // Also remove scans older than 30 minutes
    const thirtyMinutesAgo = Date.now() - (30 * 60 * 1000);
    this.recentScans = this.recentScans.filter(
      s => new Date(s.timestamp).getTime() > thirtyMinutesAgo
    );
  }

  /**
   * Clear scan history (for new session)
   */
  clearHistory(): void {
    this.recentScans = [];
    secureLog.log('🔒 ConsistencyGate: History cleared');
  }

  /**
   * Get recent scans count
   */
  getRecentScansCount(): number {
    return this.recentScans.length;
  }
}

// Singleton instance
export const consistencyGateService = new ConsistencyGateService();
