/**
 * Decision Window Metrics Service
 * 
 * Calculates sensitivity, specificity, accuracy, and false crisis rate
 * on persistence-validated decision windows (not single scans).
 * 
 * This implements the core principle: "Physiological truth requires persistence"
 */

import {
  DecisionWindowMetrics,
  DecisionWindow,
  ScanResultForWindow,
  SimulationConfig,
  DEFAULT_SIMULATION_CONFIG,
} from '@/types/calibrationTypes';

// Ground truth labels from synthetic data
export interface SyntheticGroundTruth {
  subjectId: string;
  scanTimestamp: number;
  groundTruthState: 'crisis' | 'stable';
  systolicBP: number;
  diastolicBP: number;
  heartRate: number;
  isPersistent: boolean;
  persistenceCount: number;
}

// Prediction result from applying thresholds
export interface PredictionResult {
  subjectId: string;
  scanTimestamp: number;
  predictedState: 'crisis' | 'stable' | 'indeterminate';
  confidence: number;
  guardTriggered: boolean;
  guardType?: 'URG' | 'EDG' | 'STABLE';
}

/**
 * Groups scans into decision windows based on subject and time proximity
 */
export function groupScansIntoWindows(
  scans: ScanResultForWindow[],
  config: SimulationConfig = DEFAULT_SIMULATION_CONFIG
): DecisionWindow[] {
  const windows: DecisionWindow[] = [];
  const subjectScans = new Map<string, ScanResultForWindow[]>();
  
  // Group scans by subject
  for (const scan of scans) {
    const existing = subjectScans.get(scan.scanId.split('_')[0]) || [];
    existing.push(scan);
    subjectScans.set(scan.scanId.split('_')[0], existing);
  }
  
  // For each subject, create windows based on time proximity
  for (const [subjectId, subjectScanList] of subjectScans) {
    // Sort by timestamp
    const sortedScans = [...subjectScanList].sort((a, b) => a.timestamp - b.timestamp);
    
    let currentWindow: ScanResultForWindow[] = [];
    let windowStart = 0;
    
    for (let i = 0; i < sortedScans.length; i++) {
      const scan = sortedScans[i];
      
      if (currentWindow.length === 0) {
        currentWindow.push(scan);
        windowStart = scan.timestamp;
      } else {
        const hoursSinceStart = (scan.timestamp - windowStart) / (1000 * 60 * 60);
        
        if (hoursSinceStart <= config.decisionWindowHours) {
          currentWindow.push(scan);
        } else {
          // Finalize current window and start new one
          if (currentWindow.length >= config.minScansPerWindow) {
            windows.push(createDecisionWindow(subjectId, currentWindow, config));
          }
          currentWindow = [scan];
          windowStart = scan.timestamp;
        }
      }
    }
    
    // Handle last window
    if (currentWindow.length >= config.minScansPerWindow) {
      windows.push(createDecisionWindow(subjectId, currentWindow, config));
    }
  }
  
  return windows;
}

/**
 * Creates a decision window from a list of scans
 */
function createDecisionWindow(
  subjectId: string,
  scans: ScanResultForWindow[],
  config: SimulationConfig
): DecisionWindow {
  // Determine ground truth - majority vote from scan labels
  const groundTruthCounts = { crisis: 0, stable: 0 };
  for (const scan of scans) {
    if (scan.groundTruthLabel === 'crisis' || scan.groundTruthLabel === 'BP_PERSISTENT') {
      groundTruthCounts.crisis++;
    } else {
      groundTruthCounts.stable++;
    }
  }
  const groundTruthState = groundTruthCounts.crisis > groundTruthCounts.stable ? 'crisis' : 'stable';
  
  // Determine predicted state - majority vote from predictions
  const predictionCounts = { crisis: 0, stable: 0, indeterminate: 0 };
  for (const scan of scans) {
    predictionCounts[scan.predictedState]++;
  }
  
  // For persistence validation, crisis requires consistent crisis predictions
  const crisisConsistency = predictionCounts.crisis / scans.length;
  const stableConsistency = predictionCounts.stable / scans.length;
  
  let predictedState: 'crisis' | 'stable';
  let consistency: number;
  
  if (crisisConsistency >= 0.6) {
    predictedState = 'crisis';
    consistency = crisisConsistency;
  } else if (stableConsistency >= 0.6) {
    predictedState = 'stable';
    consistency = stableConsistency;
  } else {
    // Default to stable when uncertain (conservative)
    predictedState = 'stable';
    consistency = Math.max(stableConsistency, 1 - crisisConsistency);
  }
  
  // Persistence validation requires minimum scans with consistent prediction
  const persistenceValidated = scans.length >= config.persistenceThreshold && consistency >= 0.6;
  
  return {
    windowId: `window_${subjectId}_${scans[0].timestamp}`,
    subjectId,
    scans,
    groundTruthState,
    predictedState,
    persistenceValidated,
    startTime: scans[0].timestamp,
    endTime: scans[scans.length - 1].timestamp,
    consistency,
  };
}

/**
 * Calculates metrics on persistence-validated decision windows
 */
export function calculateDecisionWindowMetrics(
  windows: DecisionWindow[],
  config: SimulationConfig = DEFAULT_SIMULATION_CONFIG
): DecisionWindowMetrics {
  // Filter to only persistence-validated windows
  const validatedWindows = windows.filter(w => w.persistenceValidated);
  
  if (validatedWindows.length === 0) {
    return createEmptyMetrics(config.persistenceThreshold);
  }
  
  let truePositives = 0;
  let trueNegatives = 0;
  let falsePositives = 0;
  let falseNegatives = 0;
  
  let crisisWindows = 0;
  let stableWindows = 0;
  
  for (const window of validatedWindows) {
    const isActualCrisis = window.groundTruthState === 'crisis';
    const isPredictedCrisis = window.predictedState === 'crisis';
    
    if (isActualCrisis) {
      crisisWindows++;
      if (isPredictedCrisis) {
        truePositives++;
      } else {
        falseNegatives++;
      }
    } else {
      stableWindows++;
      if (isPredictedCrisis) {
        falsePositives++;
      } else {
        trueNegatives++;
      }
    }
  }
  
  const total = truePositives + trueNegatives + falsePositives + falseNegatives;
  const totalPositivesDeclared = truePositives + falsePositives;
  const totalNegativesDeclared = trueNegatives + falseNegatives;
  
  // Calculate metrics
  const sensitivity = (truePositives + falseNegatives) > 0
    ? truePositives / (truePositives + falseNegatives)
    : 0;
  
  const specificity = (trueNegatives + falsePositives) > 0
    ? trueNegatives / (trueNegatives + falsePositives)
    : 0;
  
  const accuracy = total > 0
    ? (truePositives + trueNegatives) / total
    : 0;
  
  const falseCrisisRate = totalPositivesDeclared > 0
    ? falsePositives / totalPositivesDeclared
    : 0;
  
  const falseReassuranceRate = totalNegativesDeclared > 0
    ? falseNegatives / totalNegativesDeclared
    : 0;
  
  return {
    sensitivity,
    specificity,
    accuracy,
    falseCrisisRate,
    falseReassuranceRate,
    truePositives,
    trueNegatives,
    falsePositives,
    falseNegatives,
    windowsEvaluated: validatedWindows.length,
    persistenceThreshold: config.persistenceThreshold,
    windowBreakdown: {
      crisisWindows,
      stableWindows,
      invalidatedWindows: windows.length - validatedWindows.length,
    },
  };
}

/**
 * Creates empty metrics when no data is available
 */
function createEmptyMetrics(persistenceThreshold: number): DecisionWindowMetrics {
  return {
    sensitivity: 0,
    specificity: 0,
    accuracy: 0,
    falseCrisisRate: 0,
    falseReassuranceRate: 0,
    truePositives: 0,
    trueNegatives: 0,
    falsePositives: 0,
    falseNegatives: 0,
    windowsEvaluated: 0,
    persistenceThreshold,
    windowBreakdown: {
      crisisWindows: 0,
      stableWindows: 0,
      invalidatedWindows: 0,
    },
  };
}

/**
 * Compares two sets of metrics and identifies changes
 */
export function compareMetrics(
  before: DecisionWindowMetrics,
  after: DecisionWindowMetrics
): {
  sensitivityDelta: number;
  specificityDelta: number;
  accuracyDelta: number;
  falseCrisisDelta: number;
} {
  return {
    sensitivityDelta: after.sensitivity - before.sensitivity,
    specificityDelta: after.specificity - before.specificity,
    accuracyDelta: after.accuracy - before.accuracy,
    falseCrisisDelta: after.falseCrisisRate - before.falseCrisisRate,
  };
}

/**
 * Formats metrics as percentages for display
 */
export function formatMetricsForDisplay(metrics: DecisionWindowMetrics): {
  sensitivity: string;
  specificity: string;
  accuracy: string;
  falseCrisisRate: string;
  falseReassuranceRate: string;
} {
  return {
    sensitivity: `${(metrics.sensitivity * 100).toFixed(1)}%`,
    specificity: `${(metrics.specificity * 100).toFixed(1)}%`,
    accuracy: `${(metrics.accuracy * 100).toFixed(1)}%`,
    falseCrisisRate: `${(metrics.falseCrisisRate * 100).toFixed(1)}%`,
    falseReassuranceRate: `${(metrics.falseReassuranceRate * 100).toFixed(1)}%`,
  };
}
