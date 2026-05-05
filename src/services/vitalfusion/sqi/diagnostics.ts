/**
 * VitalFusion SQI Diagnostics
 * Logging and debugging tools for pipeline analysis
 */

import { VFSQIResult } from './vfSqiEngine';
import { CalibratedResult } from './dualPipelineCalibration';
import { GuardrailResult } from './guardrails';

export interface DiagnosticLog {
  biomarker: string;
  vfsqi: VFSQIResult;
  rawPredictions: { rppg: number; facial: number };
  calibrated: CalibratedResult;
  smoothed: { rppg: number; facial: number; fused: number };
  guardrail: GuardrailResult;
  timestamp: string;
}

// Diagnostic log storage (in-memory for debugging)
const diagnosticLogs: DiagnosticLog[] = [];
const MAX_LOGS = 100;

/**
 * Log diagnostic information
 */
export const logDiagnostics = (data: Omit<DiagnosticLog, 'timestamp'>): void => {
  const log: DiagnosticLog = {
    ...data,
    timestamp: new Date().toISOString(),
  };

  diagnosticLogs.push(log);

  // Keep only last MAX_LOGS entries
  if (diagnosticLogs.length > MAX_LOGS) {
    diagnosticLogs.shift();
  }

  // Console logging for development
  if (process.env.NODE_ENV === 'development') {
    console.log('🔬 VF-SQI Diagnostics:', {
      biomarker: log.biomarker,
      vfsqi: log.vfsqi.vfsqi,
      quality: log.vfsqi.quality,
      raw: log.rawPredictions,
      calibrated: {
        rppg: log.calibrated.rppg_corrected.toFixed(2),
        facial: log.calibrated.facial_corrected.toFixed(2),
        fused: log.calibrated.fused_value.toFixed(2),
      },
      smoothed: {
        fused: log.smoothed.fused.toFixed(2),
      },
      final: log.guardrail.value.toFixed(2),
      corrected: log.guardrail.corrected,
    });
  }
};

/**
 * Get recent diagnostic logs
 */
export const getDiagnosticLogs = (count: number = 20): DiagnosticLog[] => {
  return diagnosticLogs.slice(-count);
};

/**
 * Get diagnostics for specific biomarker
 */
export const getBiomarkerDiagnostics = (biomarker: string): DiagnosticLog[] => {
  return diagnosticLogs.filter(log => log.biomarker.toLowerCase() === biomarker.toLowerCase());
};

/**
 * Clear diagnostic logs
 */
export const clearDiagnosticLogs = (): void => {
  diagnosticLogs.length = 0;
  console.log('🧹 Diagnostic logs cleared');
};

/**
 * Analyze negative or wild biomarker values
 */
export const analyzeAnomalies = (): {
  negativeValues: DiagnosticLog[];
  wildVariances: DiagnosticLog[];
  lowQuality: DiagnosticLog[];
} => {
  const negativeValues: DiagnosticLog[] = [];
  const wildVariances: DiagnosticLog[] = [];
  const lowQuality: DiagnosticLog[] = [];

  for (const log of diagnosticLogs) {
    // Detect negative values
    if (log.rawPredictions.rppg < 0 || log.rawPredictions.facial < 0) {
      negativeValues.push(log);
    }

    // Detect wild variance (>50% change)
    const rppgVariance = Math.abs(log.rawPredictions.rppg - log.smoothed.rppg) / log.rawPredictions.rppg;
    if (rppgVariance > 0.5) {
      wildVariances.push(log);
    }

    // Detect low quality
    if (log.vfsqi.quality === 'low') {
      lowQuality.push(log);
    }
  }

  return { negativeValues, wildVariances, lowQuality };
};

/**
 * Generate diagnostic report
 */
export const generateDiagnosticReport = (): string => {
  const anomalies = analyzeAnomalies();

  return `
VitalFusion SQI Diagnostic Report
=================================
Generated: ${new Date().toISOString()}

Total Logs: ${diagnosticLogs.length}

Anomalies Detected:
- Negative Values: ${anomalies.negativeValues.length}
- Wild Variances: ${anomalies.wildVariances.length}
- Low Quality Scans: ${anomalies.lowQuality.length}

Recent SQI Distribution:
${generateSQIDistribution()}

Recommendations:
${generateRecommendations(anomalies)}
  `.trim();
};

/**
 * Generate SQI distribution histogram
 */
const generateSQIDistribution = (): string => {
  const recentLogs = diagnosticLogs.slice(-50);
  const low = recentLogs.filter(l => l.vfsqi.quality === 'low').length;
  const medium = recentLogs.filter(l => l.vfsqi.quality === 'medium').length;
  const high = recentLogs.filter(l => l.vfsqi.quality === 'high').length;

  return `  Low (<45): ${low} | Medium (45-70): ${medium} | High (>70): ${high}`;
};

/**
 * Generate recommendations based on anomalies
 */
const generateRecommendations = (anomalies: ReturnType<typeof analyzeAnomalies>): string => {
  const recommendations: string[] = [];

  if (anomalies.negativeValues.length > 0) {
    recommendations.push('- Review rPPG feature extraction for negative biomarker predictions');
  }

  if (anomalies.wildVariances.length > 5) {
    recommendations.push('- Consider updating calibration coefficients (A/B values)');
  }

  if (anomalies.lowQuality.length > 10) {
    recommendations.push('- Improve lighting conditions and reduce motion artifacts');
  }

  return recommendations.length > 0 ? recommendations.join('\n') : '  No major issues detected.';
};
