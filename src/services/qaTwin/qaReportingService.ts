/**
 * QA Reporting Service
 * 
 * Generates machine-readable JSON and human-readable audit reports
 * from evaluation cycle results.
 */

import type { EvaluationCycleResult, ParameterEvaluationResult } from './qaEvaluationLoop';
import type { AutoCorrectionResult } from './qaAutoCorrection';
import type { DriftReport } from './qaDriftDetector';

export interface MachineReport {
  reportId: string;
  generatedAt: string;
  evaluationId: string;
  parameters: Array<{
    parameter: string;
    engine: string;
    status: string;
    sensitivity: { actual?: number; target: [number, number] | null };
    specificity: { actual?: number; target: [number, number] | null };
    auc: { actual?: number; target: [number, number] | null };
    testsPassed: number;
    testsFailed: number;
    autoCorrections: AutoCorrectionResult[];
    driftReport: DriftReport | null;
  }>;
  summary: {
    total: number;
    passed: number;
    warned: number;
    failed: number;
    correctionsApplied: number;
    driftDetected: number;
  };
}

/**
 * Generate machine-readable JSON report.
 */
export function generateMachineReport(
  cycleResult: EvaluationCycleResult,
  corrections: AutoCorrectionResult[] = [],
  driftReports: DriftReport[] = []
): MachineReport {
  const correctionMap = new Map(corrections.map(c => [c.parameter, c]));
  const driftMap = new Map(driftReports.map(d => [d.parameter, d]));

  const parameters = cycleResult.results.map(r => {
    const testsPassed = r.testResults.filter(t => t.passed).length;
    const testsFailed = r.testResults.filter(t => !t.passed).length;
    const paramCorrections = correctionMap.get(r.parameter);
    const paramDrift = driftMap.get(r.parameter) || null;

    return {
      parameter: r.parameter,
      engine: r.engine,
      status: r.status,
      sensitivity: { target: r.contractEntry.sensitivity },
      specificity: { target: r.contractEntry.specificity },
      auc: { target: r.contractEntry.auc },
      testsPassed,
      testsFailed,
      autoCorrections: paramCorrections ? [paramCorrections] : [],
      driftReport: paramDrift,
    };
  });

  return {
    reportId: `report-${Date.now()}`,
    generatedAt: new Date().toISOString(),
    evaluationId: cycleResult.id,
    parameters,
    summary: {
      ...cycleResult.summary,
      correctionsApplied: corrections.filter(c => c.corrected).length,
      driftDetected: driftReports.filter(d => d.driftDetected).length,
    },
  };
}

/**
 * Generate human-readable markdown report.
 */
export function generateHumanReport(
  cycleResult: EvaluationCycleResult,
  corrections: AutoCorrectionResult[] = [],
  driftReports: DriftReport[] = []
): string {
  const lines: string[] = [];
  const { summary } = cycleResult;

  lines.push('# QA Performance Evaluation Report');
  lines.push(`**Generated:** ${new Date().toISOString()}`);
  lines.push(`**Evaluation ID:** ${cycleResult.id}`);
  lines.push('');
  lines.push('## Summary');
  lines.push(`| Metric | Count |`);
  lines.push(`|--------|-------|`);
  lines.push(`| Total Parameters | ${summary.total} |`);
  lines.push(`| ✅ PASS | ${summary.passed} |`);
  lines.push(`| ⚠️ WARN | ${summary.warned} |`);
  lines.push(`| ❌ FAIL | ${summary.failed} |`);
  lines.push('');

  // Group by engine
  const engines = ['AcuVital', 'PhysioTrace', 'EBRA'] as const;
  for (const engine of engines) {
    const engineResults = cycleResult.results.filter(r => r.engine === engine);
    if (engineResults.length === 0) continue;

    lines.push(`## ${engine}`);
    lines.push('| Parameter | Status | Tests Passed | Tests Failed |');
    lines.push('|-----------|--------|-------------|-------------|');
    for (const r of engineResults) {
      const tp = r.testResults.filter(t => t.passed).length;
      const tf = r.testResults.filter(t => !t.passed).length;
      const statusIcon = r.status === 'PASS' ? '✅' : r.status === 'WARN' ? '⚠️' : '❌';
      lines.push(`| ${r.parameter} | ${statusIcon} ${r.status} | ${tp} | ${tf} |`);
    }
    lines.push('');
  }

  // Auto-corrections
  const applied = corrections.filter(c => c.corrected);
  if (applied.length > 0) {
    lines.push('## Auto-Corrections Applied');
    for (const c of applied) {
      for (const a of c.attempts) {
        lines.push(`- **${c.parameter}**: ${a.action} (${a.beforeValue} → ${a.afterValue})`);
      }
    }
    lines.push('');
  }

  const escalated = corrections.filter(c => c.escalation);
  if (escalated.length > 0) {
    lines.push('## Escalations (Human Review Required)');
    for (const c of escalated) {
      lines.push(`- **${c.parameter}**: ${c.escalation}`);
    }
    lines.push('');
  }

  // Drift alerts
  const drifted = driftReports.filter(d => d.driftDetected);
  if (drifted.length > 0) {
    lines.push('## ⚠️ Drift Alerts');
    for (const d of drifted) {
      lines.push(`- **${d.parameter}**: z=${d.zScore.toFixed(2)} | Cause: ${d.possibleCause} | Action: ${d.recommendedAction}`);
    }
    lines.push('');
  }

  lines.push('---');
  lines.push('*This report is auto-generated by the QA AI Agent. Do not edit manually.*');

  return lines.join('\n');
}
