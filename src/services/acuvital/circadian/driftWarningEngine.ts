/**
 * Drift Detection & Warning Cue Engine
 * 
 * Detects HRV drift (>20% over 7 days), CIS drift (>15 pts over 14 days),
 * recovery failure (low HRV + high night HR), and cross-system compound alerts.
 * 
 * AI Estimate – Not for Diagnostics
 */

import type { DriftAlert, DriftInput, DriftSeverity, WarningCue } from './types/cisTypes';

// ═══════════════════════════════════════════════════════════════════════════════
// DRIFT DETECTION
// ═══════════════════════════════════════════════════════════════════════════════

function detectHRVDrift(nhvHistory: number[]): DriftAlert | null {
  if (nhvHistory.length < 3) return null;

  const recent = nhvHistory.slice(-3);
  const older = nhvHistory.slice(0, Math.max(1, nhvHistory.length - 3));

  const recentMean = recent.reduce((s, v) => s + v, 0) / recent.length;
  const olderMean = older.reduce((s, v) => s + v, 0) / older.length;

  if (olderMean <= 0) return null;

  const dropPct = ((olderMean - recentMean) / olderMean) * 100;

  if (dropPct > 20) {
    return {
      severity: 'high',
      message: 'Significant HRV decline detected over recent period',
      metric: 'NHV',
      timestamp: new Date().toISOString(),
      isCompound: false,
    };
  }
  if (dropPct > 10) {
    return {
      severity: 'moderate',
      message: 'Sustained HRV suppression observed',
      metric: 'NHV',
      timestamp: new Date().toISOString(),
      isCompound: false,
    };
  }
  return null;
}

function detectCISDrift(cisHistory: number[]): DriftAlert | null {
  if (cisHistory.length < 3) return null;

  const recent = cisHistory[cisHistory.length - 1];
  const oldest = cisHistory[0];
  const drop = oldest - recent;

  if (drop > 15) {
    return {
      severity: 'high',
      message: 'Circadian integrity declining significantly',
      metric: 'CIS',
      timestamp: new Date().toISOString(),
      isCompound: false,
    };
  }
  if (drop > 8) {
    return {
      severity: 'moderate',
      message: 'Circadian rhythm weakening',
      metric: 'CIS',
      timestamp: new Date().toISOString(),
      isCompound: false,
    };
  }
  return null;
}

function detectRecoveryFailure(
  currentNHV: number,
  nightHR?: number,
  restingHRBaseline?: number
): DriftAlert | null {
  if (nightHR === undefined || restingHRBaseline === undefined) return null;

  const hrElevated = nightHR > restingHRBaseline * 1.1;
  const hrvLow = currentNHV < 30;

  if (hrvLow && hrElevated) {
    return {
      severity: 'high',
      message: 'Persistent low recovery state detected — elevated night HR with suppressed HRV',
      metric: 'Recovery',
      timestamp: new Date().toISOString(),
      isCompound: false,
    };
  }
  return null;
}

// ═══════════════════════════════════════════════════════════════════════════════
// COMPOUND ALERTS (Cross-System)
// ═══════════════════════════════════════════════════════════════════════════════

function detectCompoundAlerts(input: DriftInput): DriftAlert[] {
  const alerts: DriftAlert[] = [];
  const cs = input.crossSystem;
  if (!cs) return alerts;

  // Fatigue + HRV compound
  if (cs.fatigueClassification === 'High' && input.currentNHV < 40) {
    alerts.push({
      severity: 'high',
      message: 'Sustained fatigue with suppressed recovery detected',
      metric: 'Fatigue+HRV',
      timestamp: new Date().toISOString(),
      isCompound: true,
    });
  }

  // Rhythm instability
  if (cs.rhythmTrendStability !== undefined && cs.rhythmTrendStability < 0.4) {
    alerts.push({
      severity: 'moderate',
      message: 'Cardiac rhythm stability declining',
      metric: 'Rhythm',
      timestamp: new Date().toISOString(),
      isCompound: true,
    });
  }

  // Reserve depletion + CIS drop
  if (cs.reserveState === 'depleting' && input.currentCIS < 50) {
    alerts.push({
      severity: 'high',
      message: 'Physiological reserves constrained during circadian disruption',
      metric: 'Reserve+CIS',
      timestamp: new Date().toISOString(),
      isCompound: true,
    });
  }

  return alerts;
}

// ═══════════════════════════════════════════════════════════════════════════════
// WARNING CUE ENGINE
// ═══════════════════════════════════════════════════════════════════════════════

export function generateWarningCues(alerts: DriftAlert[]): WarningCue[] {
  const cues: WarningCue[] = [];

  const highAlerts = alerts.filter(a => a.severity === 'high');
  const modAlerts = alerts.filter(a => a.severity === 'moderate');

  if (highAlerts.length > 0) {
    cues.push({
      level: 'high',
      message: highAlerts.length > 1
        ? 'Multiple high-risk physiological patterns detected'
        : highAlerts[0].message,
      relatedMetrics: highAlerts.map(a => a.metric),
    });
  }

  if (modAlerts.length > 0) {
    cues.push({
      level: 'moderate',
      message: modAlerts.length > 1
        ? 'Reduced day-night physiological variation with declining stability'
        : modAlerts[0].message,
      relatedMetrics: modAlerts.map(a => a.metric),
    });
  }

  // Early warning if no alerts but NHV/CIS are borderline (handled by caller)
  return cues;
}

// ═══════════════════════════════════════════════════════════════════════════════
// MAIN: Detect all drift
// ═══════════════════════════════════════════════════════════════════════════════

export function detectDrift(input: DriftInput): {
  alerts: DriftAlert[];
  warningCues: WarningCue[];
} {
  const alerts: DriftAlert[] = [];

  const hrvDrift = detectHRVDrift(input.nhvHistory);
  if (hrvDrift) alerts.push(hrvDrift);

  const cisDrift = detectCISDrift(input.cisHistory);
  if (cisDrift) alerts.push(cisDrift);

  const recoveryFail = detectRecoveryFailure(
    input.currentNHV,
    input.nightHR,
    input.restingHRBaseline
  );
  if (recoveryFail) alerts.push(recoveryFail);

  // Cross-system compound alerts
  const compound = detectCompoundAlerts(input);
  alerts.push(...compound);

  // Early cues
  if (alerts.length === 0) {
    if (input.currentNHV < 50 && input.currentNHV >= 30) {
      alerts.push({
        severity: 'early' as DriftSeverity,
        message: 'Slight reduction in recovery (HRV below baseline)',
        metric: 'NHV',
        timestamp: new Date().toISOString(),
        isCompound: false,
      });
    }
    if (input.currentCIS < 60 && input.currentCIS >= 40) {
      alerts.push({
        severity: 'early' as DriftSeverity,
        message: 'Circadian rhythm weakening',
        metric: 'CIS',
        timestamp: new Date().toISOString(),
        isCompound: false,
      });
    }
  }

  const warningCues = generateWarningCues(alerts);

  return { alerts, warningCues };
}
