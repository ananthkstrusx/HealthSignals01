/**
 * AcuVital One — Hb Alert Engine
 * 
 * Generates HbAlert[] based on risk conditions.
 * Each alert includes triggering value bands for context.
 * 
 * AI Estimate – Not for Diagnostics
 */

import type {
  FatigueIndexResult,
  HbTrendResult,
  HbStressLoadResult,
  HbRecoveryEfficiencyResult,
  HbProxyEstimate,
  HbAlert,
  HbAlertSeverity,
} from './hbTypes';

// ============================================================================
// ALERT GENERATION
// ============================================================================

export function generateHbAlerts(
  proxy: HbProxyEstimate,
  fatigue: FatigueIndexResult,
  trend: HbTrendResult,
  stressLoad: HbStressLoadResult,
  recovery: HbRecoveryEfficiencyResult
): HbAlert[] {
  const alerts: HbAlert[] = [];
  const now = new Date().toISOString();

  // Alert 1: Fatigue ↑ + Hb proxy ↓
  if (fatigue.classification !== 'Low' && proxy.classification !== 'Normal') {
    const severity: HbAlertSeverity = proxy.classification === 'LikelyLow' ? 'critical' : 'warning';
    alerts.push({
      severity,
      title: 'Elevated Fatigue with Low Hemoglobin Proxy',
      reasoning: `Fatigue index is ${fatigue.classification} (${fatigue.displayRange}) while Hb proxy is ${proxy.classification} (${proxy.displayRange}). This pattern suggests oxygen transport inefficiency.`,
      triggeringBands: {
        'Fatigue Index': fatigue.displayRange,
        'Hb Proxy': proxy.displayRange,
      },
      suggestedActions: [
        'Consider clinical hemoglobin test',
        'Review nutrition and iron intake',
        'Monitor rest and recovery patterns',
      ],
      timestamp: now,
    });
  }

  // Alert 2: High stress + poor recovery (compensation phase)
  if (stressLoad.compensationPhaseDetected) {
    alerts.push({
      severity: 'warning',
      title: 'Compensation Phase Detected',
      reasoning: `Stress load is ${stressLoad.classification} (${stressLoad.displayRange}) with ${recovery.classification} recovery efficiency (${recovery.displayRange}). The body may be compensating for reduced oxygen capacity.`,
      triggeringBands: {
        'Stress Load': stressLoad.displayRange,
        'Recovery Efficiency': recovery.displayRange,
        'Fatigue Index': fatigue.displayRange,
      },
      suggestedActions: [
        'Prioritize rest and recovery',
        'Consider clinical evaluation if persistent',
        'Monitor for worsening fatigue',
      ],
      timestamp: now,
    });
  }

  // Alert 3: Sustained declining trend
  if (trend.direction === 'Declining' && trend.scanCount >= 3) {
    alerts.push({
      severity: trend.scanCount >= 5 ? 'warning' : 'info',
      title: 'Declining Hemoglobin Trend',
      reasoning: `Hb proxy shows a declining trend over ${trend.scanCount} scans (${trend.deltaDisplay}). Sustained decline may indicate progressive anemia risk.`,
      triggeringBands: {
        'Hb Trend': trend.deltaDisplay,
        'Hb Proxy': proxy.displayRange,
      },
      suggestedActions: [
        'Schedule hemoglobin blood test',
        'Review dietary iron and B12 intake',
        'Consider rest intervention',
      ],
      timestamp: now,
    });
  }

  // Alert 4: High stress + high fatigue even if Hb appears stable
  if (
    stressLoad.classification === 'High' &&
    fatigue.classification === 'High' &&
    proxy.classification === 'Normal'
  ) {
    alerts.push({
      severity: 'info',
      title: 'Elevated Physiological Strain',
      reasoning: `Despite normal Hb proxy (${proxy.displayRange}), stress load (${stressLoad.displayRange}) and fatigue (${fatigue.displayRange}) are elevated. Early signs of strain may precede Hb changes.`,
      triggeringBands: {
        'Stress Load': stressLoad.displayRange,
        'Fatigue Index': fatigue.displayRange,
        'Hb Proxy': proxy.displayRange,
      },
      suggestedActions: [
        'Monitor closely over next 7-14 days',
        'Ensure adequate rest and nutrition',
      ],
      timestamp: now,
    });
  }

  return alerts;
}
