/**
 * Determinism & Repeatability Logger
 * 
 * For identical raw PPG inputs: output(t1) == output(t2)
 * Noise or motion must result in suppression, not drift or spikes.
 * 
 * @version 1.0.0
 */

export interface DeterministicExecutionLog {
  inputHash: string;
  outputHash: string;
  timestamp: string;
  sqiValid: boolean;
  vitals: {
    hr: number | null;
    hrv: number | null;
    spo2: number | null;
    hydration: number | null;
  };
  blockedVitals: string[];
  stabilizationApplied: boolean;
}

// Store for verification (last N executions)
const executionHistory: DeterministicExecutionLog[] = [];
const MAX_HISTORY_SIZE = 100;

/**
 * Compute a deterministic hash for input/output comparison
 */
function computeHash(data: any): string {
  const str = JSON.stringify(data, (key, value) => {
    // Exclude timestamps and random values from hash
    if (key === 'timestamp' || key === 'random') return undefined;
    // Round numbers to prevent floating point drift
    if (typeof value === 'number') return Math.round(value * 1000) / 1000;
    return value;
  });
  
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    const char = str.charCodeAt(i);
    hash = ((hash << 5) - hash) + char;
    hash = hash & hash;
  }
  return Math.abs(hash).toString(16).padStart(8, '0');
}

/**
 * Log deterministic execution for repeatability verification
 */
export function logDeterministicExecution(
  inputs: any,
  outputs: {
    sqiValid: boolean;
    hr: number | null;
    hrv: number | null;
    spo2: number | null;
    hydration: number | null;
    blockedVitals?: string[];
    stabilizationApplied?: boolean;
  }
): DeterministicExecutionLog {
  const inputHash = computeHash(inputs);
  const outputHash = computeHash(outputs);
  
  const log: DeterministicExecutionLog = {
    inputHash,
    outputHash,
    timestamp: new Date().toISOString(),
    sqiValid: outputs.sqiValid,
    vitals: {
      hr: outputs.hr,
      hrv: outputs.hrv,
      spo2: outputs.spo2,
      hydration: outputs.hydration,
    },
    blockedVitals: outputs.blockedVitals || [],
    stabilizationApplied: outputs.stabilizationApplied || false,
  };
  
  // Add to history
  executionHistory.push(log);
  if (executionHistory.length > MAX_HISTORY_SIZE) {
    executionHistory.shift();
  }
  
  // Console log for transparency
  console.info('[Determinism] Execution logged:', {
    inputHash,
    outputHash,
    sqiValid: outputs.sqiValid,
    hr: outputs.hr,
    hrv: outputs.hrv,
    spo2: outputs.spo2,
    hydration: outputs.hydration,
    blocked: outputs.blockedVitals?.join(', ') || 'none',
  });
  
  return log;
}

/**
 * Verify that same input produces same output
 * Returns true if deterministic, false if drift detected
 */
export function verifyDeterminism(
  inputHash: string,
  expectedOutputHash: string
): { isDeterministic: boolean; matchingExecutions: number; driftDetected: boolean } {
  const matchingInputs = executionHistory.filter(e => e.inputHash === inputHash);
  
  if (matchingInputs.length === 0) {
    return { isDeterministic: true, matchingExecutions: 0, driftDetected: false };
  }
  
  const outputHashes = new Set(matchingInputs.map(e => e.outputHash));
  const isDeterministic = outputHashes.size === 1 && outputHashes.has(expectedOutputHash);
  
  if (!isDeterministic && outputHashes.size > 1) {
    console.error('[Determinism] DRIFT DETECTED: Same input produced different outputs!', {
      inputHash,
      outputHashes: Array.from(outputHashes),
    });
  }
  
  return {
    isDeterministic,
    matchingExecutions: matchingInputs.length,
    driftDetected: outputHashes.size > 1,
  };
}

/**
 * Get execution history for debugging
 */
export function getExecutionHistory(): DeterministicExecutionLog[] {
  return [...executionHistory];
}

/**
 * Clear execution history
 */
export function clearExecutionHistory(): void {
  executionHistory.length = 0;
}
