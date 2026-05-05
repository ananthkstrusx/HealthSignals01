/**
 * AcuVital One — Session Aggregation Engine
 * 
 * Collects 3–5 consecutive scans within a session, removes outliers,
 * computes median and confidence-weighted mean for stable output.
 * Works identically in calibrated and uncalibrated modes.
 */

export interface ScanMetrics {
  heartRate: number | null;
  systolicBp: number | null;
  diastolicBp: number | null;
  respiratoryRate: number | null;
  spo2: number | null;
  confidence: number;
  timestamp: Date;
}

export interface AggregatedMetrics {
  heartRate: number | null;
  systolicBp: number | null;
  diastolicBp: number | null;
  respiratoryRate: number | null;
  spo2: number | null;
  aggregatedConfidence: number;
  scanCount: number;
  outliersRemoved: number;
}

interface SessionBuffer {
  scans: ScanMetrics[];
  sessionStartTime: Date;
}

const SESSION_WINDOW_MS = 10 * 60 * 1000; // 10-minute session window
const MIN_SCANS = 3;
const MAX_SCANS = 5;

// Module-level session buffer
let sessionBuffer: SessionBuffer = {
  scans: [],
  sessionStartTime: new Date(),
};

/**
 * Reset the session buffer (e.g., when starting a new scan session).
 */
export function resetSessionBuffer(): void {
  sessionBuffer = { scans: [], sessionStartTime: new Date() };
}

/**
 * Add a scan result to the session buffer.
 * Returns aggregated result if enough scans are collected.
 */
export function addScanToSession(scan: ScanMetrics): {
  aggregated: AggregatedMetrics | null;
  bufferSize: number;
  needsMoreScans: boolean;
} {
  const now = new Date();

  // Check if session has expired
  if (now.getTime() - sessionBuffer.sessionStartTime.getTime() > SESSION_WINDOW_MS) {
    resetSessionBuffer();
  }

  // Add scan (keep max buffer)
  sessionBuffer.scans.push(scan);
  if (sessionBuffer.scans.length > MAX_SCANS) {
    sessionBuffer.scans.shift(); // Remove oldest
  }

  const bufferSize = sessionBuffer.scans.length;
  const needsMoreScans = bufferSize < MIN_SCANS;

  if (needsMoreScans) {
    return { aggregated: null, bufferSize, needsMoreScans };
  }

  const aggregated = aggregateScans(sessionBuffer.scans);
  return { aggregated, bufferSize, needsMoreScans: false };
}

/**
 * Get current aggregated metrics without adding a scan.
 */
export function getCurrentAggregation(): AggregatedMetrics | null {
  if (sessionBuffer.scans.length < MIN_SCANS) return null;
  return aggregateScans(sessionBuffer.scans);
}

/**
 * Core aggregation: outlier removal → median → confidence-weighted mean.
 */
function aggregateScans(scans: ScanMetrics[]): AggregatedMetrics {
  let outliersRemoved = 0;

  const aggregate = (
    extractor: (s: ScanMetrics) => number | null
  ): number | null => {
    const values = scans
      .map((s) => ({ value: extractor(s), confidence: s.confidence }))
      .filter((v): v is { value: number; confidence: number } => v.value !== null);

    if (values.length === 0) return null;

    // Outlier removal via 1.5× IQR
    const sorted = [...values].sort((a, b) => a.value - b.value);
    const q1Idx = Math.floor(sorted.length * 0.25);
    const q3Idx = Math.floor(sorted.length * 0.75);
    const q1 = sorted[q1Idx].value;
    const q3 = sorted[q3Idx].value;
    const iqr = q3 - q1;
    const lowerBound = q1 - 1.5 * iqr;
    const upperBound = q3 + 1.5 * iqr;

    const filtered = values.filter((v) => {
      const inRange = v.value >= lowerBound && v.value <= upperBound;
      if (!inRange) outliersRemoved++;
      return inRange;
    });

    if (filtered.length === 0) return sorted[Math.floor(sorted.length / 2)].value;

    // Median
    const sortedFiltered = [...filtered].sort((a, b) => a.value - b.value);
    const median = sortedFiltered[Math.floor(sortedFiltered.length / 2)].value;

    // Confidence-weighted mean
    const totalWeight = filtered.reduce((sum, v) => sum + v.confidence, 0);
    if (totalWeight === 0) return median;

    const weightedMean = filtered.reduce((sum, v) => sum + v.value * v.confidence, 0) / totalWeight;

    // Final = 50% median + 50% weighted mean (balanced stability)
    return 0.5 * median + 0.5 * weightedMean;
  };

  const avgConfidence =
    scans.reduce((sum, s) => sum + s.confidence, 0) / scans.length;

  return {
    heartRate: aggregate((s) => s.heartRate),
    systolicBp: aggregate((s) => s.systolicBp),
    diastolicBp: aggregate((s) => s.diastolicBp),
    respiratoryRate: aggregate((s) => s.respiratoryRate),
    spo2: aggregate((s) => s.spo2),
    aggregatedConfidence: Math.min(0.95, avgConfidence * 1.1), // Slight boost for aggregation
    scanCount: scans.length,
    outliersRemoved,
  };
}
