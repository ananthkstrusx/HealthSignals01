/**
 * AcuVital One — Metabolic Alert Engine
 * 
 * Generates MetabolicAlert[] with severity, reasoning, and suggested actions.
 * 
 * AI Estimate – Not for Diagnostics
 */

import type {
  MetabolicAlert,
  GlucoseIntelligenceResult,
  HbA1cIntelligenceResult,
  CholesterolIntelligenceResult,
  MetabolicCompensationState,
  MetabolicTrendResult,
} from './metabolicTypes';

export function generateMetabolicAlerts(
  glucose: GlucoseIntelligenceResult,
  hba1c: HbA1cIntelligenceResult,
  cholesterol: CholesterolIntelligenceResult,
  compensation: MetabolicCompensationState,
  trends: { glucose: MetabolicTrendResult; hba1c: MetabolicTrendResult; cholesterol: MetabolicTrendResult },
): MetabolicAlert[] {
  const alerts: MetabolicAlert[] = [];
  const now = new Date().toISOString();

  // Glucose spike sustained
  if (glucose.spikes.length > 0 && glucose.spikes.some(s => s.severity === 'sharp')) {
    alerts.push({
      severity: 'warning',
      title: 'Sustained glucose spike detected',
      reasoning: 'Sharp HRV/perfusion shifts suggest a significant glycemic event.',
      triggeringBands: {
        glucoseTrend: glucose.trend,
        variability: glucose.variability,
      },
      suggestedActions: ['Review recent meal timing', 'Consider nutrition review'],
      parameter: 'glucose',
      timestamp: now,
    });
  }

  // HbA1c risk escalation
  if (hba1c.riskLevel === 'High') {
    alerts.push({
      severity: 'critical',
      title: 'HbA1c risk elevated',
      reasoning: 'Multiple metabolic signals indicate sustained glycemic load.',
      triggeringBands: {
        hba1cRisk: hba1c.riskLevel,
        ...(hba1c.valueBand ? { hba1cRange: hba1c.valueBand.displayRange } : {}),
      },
      suggestedActions: ['Recommend clinical HbA1c lab test', 'Consult healthcare provider'],
      parameter: 'hba1c',
      timestamp: now,
    });
  } else if (hba1c.riskLevel === 'Prediabetic') {
    alerts.push({
      severity: 'warning',
      title: 'HbA1c risk trending toward prediabetic range',
      reasoning: 'Glucose instability and fatigue patterns suggest early glycemic dysregulation.',
      triggeringBands: { hba1cRisk: hba1c.riskLevel },
      suggestedActions: ['Monitor glucose trends closely', 'Consider dietary adjustments'],
      parameter: 'hba1c',
      timestamp: now,
    });
  }

  // Lipid risk high + declining recovery
  if (cholesterol.riskLevel === 'High') {
    alerts.push({
      severity: 'warning',
      title: 'Elevated lipid risk',
      reasoning: 'Chronic fatigue, poor recovery, and low HRV pattern suggests metabolic stress.',
      triggeringBands: {
        lipidRisk: cholesterol.riskLevel,
        ...(cholesterol.valueBand ? { cholesterolRange: cholesterol.valueBand.displayRange } : {}),
      },
      suggestedActions: ['Consider lipid panel lab test', 'Lifestyle intervention review'],
      parameter: 'cholesterol',
      timestamp: now,
    });
  }

  // Cross-metabolic compensation
  if (compensation.compensationDetected) {
    alerts.push({
      severity: 'warning',
      title: 'Hidden metabolic compensation detected',
      reasoning: `Physiological signals suggest internal strain despite normal surface metrics. Contributing: ${compensation.contributingSignals.join(', ')}.`,
      triggeringBands: {
        hiddenRisk: compensation.hiddenRiskScore.displayRange,
        riskCase: compensation.riskCase,
      },
      suggestedActions: ['Comprehensive metabolic panel recommended', 'Monitor recovery patterns'],
      parameter: 'cross-metabolic',
      timestamp: now,
    });
  }

  // Rising glucose trend sustained
  if (trends.glucose.direction === 'Rising' && trends.glucose.scanCount >= 5) {
    alerts.push({
      severity: 'info',
      title: 'Sustained rising glucose trend',
      reasoning: `Glucose trend rising over ${trends.glucose.scanCount} scans (${trends.glucose.deltaDisplay}).`,
      triggeringBands: { glucoseDelta: trends.glucose.deltaDisplay },
      suggestedActions: ['Review dietary patterns', 'Monitor activity levels'],
      parameter: 'glucose',
      timestamp: now,
    });
  }

  return alerts;
}
