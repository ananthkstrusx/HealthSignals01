/**
 * LF-012: Model Monitoring Upgrade (Drift + Calibration)
 * Tracks model performance, calibration drift, and data distribution shifts
 */

export interface DriftMetrics {
  ksStatistic: number; // Kolmogorov-Smirnov statistic
  pValue: number;
  drifted: boolean;
  timestamp: number;
}

export interface CalibrationDrift {
  biomarker: string;
  currentSensitivity: number;
  baselineSensitivity: number;
  currentSpecificity: number;
  baselineSpecificity: number;
  sensitivityChange: number;
  specificityChange: number;
  drifted: boolean;
  timestamp: number;
}

export interface PerformanceDrift {
  biomarker: string;
  currentR2: number;
  baselineR2: number;
  currentAUC: number;
  baselineAUC: number;
  r2Change: number;
  aucChange: number;
  alertTriggered: boolean;
  timestamp: number;
}

export interface MonitoringAlert {
  type: 'drift' | 'calibration' | 'performance';
  severity: 'info' | 'warning' | 'critical';
  biomarker?: string;
  message: string;
  timestamp: number;
  details: any;
}

export class ModelMonitoring {
  private static readonly STORAGE_KEY_BASELINE = 'vitalfusion-monitoring-baseline';
  private static readonly STORAGE_KEY_ALERTS = 'vitalfusion-monitoring-alerts';
  private static readonly DRIFT_THRESHOLD = 0.05; // KS test p-value threshold
  private static readonly PERF_DROP_THRESHOLD = 0.10; // 10% drop threshold

  /**
   * Kolmogorov-Smirnov test for distribution drift
   */
  static ksTest(reference: number[], current: number[]): DriftMetrics {
    // Sort both distributions
    const refSorted = [...reference].sort((a, b) => a - b);
    const currSorted = [...current].sort((a, b) => a - b);

    // Compute empirical CDFs
    const n1 = refSorted.length;
    const n2 = currSorted.length;

    let maxDiff = 0;
    let i = 0, j = 0;

    while (i < n1 && j < n2) {
      const cdf1 = (i + 1) / n1;
      const cdf2 = (j + 1) / n2;
      const diff = Math.abs(cdf1 - cdf2);
      maxDiff = Math.max(maxDiff, diff);

      if (refSorted[i] < currSorted[j]) {
        i++;
      } else {
        j++;
      }
    }

    // KS statistic
    const ksStatistic = maxDiff;

    // Approximate p-value using asymptotic distribution
    const n = Math.sqrt((n1 * n2) / (n1 + n2));
    const lambda = (n + 0.12 + 0.11 / n) * ksStatistic;
    const pValue = this.ksProb(lambda);

    const drifted = pValue < this.DRIFT_THRESHOLD;

    return {
      ksStatistic,
      pValue,
      drifted,
      timestamp: Date.now()
    };
  }

  /**
   * KS probability function (approximate)
   */
  private static ksProb(lambda: number): number {
    if (lambda < 0) return 0;
    if (lambda === 0) return 1;

    let sum = 0;
    for (let i = 1; i <= 100; i++) {
      const term = Math.pow(-1, i - 1) * Math.exp(-2 * i * i * lambda * lambda);
      sum += term;
      if (Math.abs(term) < 1e-10) break;
    }

    return Math.max(0, Math.min(1, 2 * sum));
  }

  /**
   * Monitor calibration drift (sensitivity/specificity changes)
   */
  static monitorCalibrationDrift(
    biomarker: string,
    currentSens: number,
    currentSpec: number
  ): CalibrationDrift {
    const baseline = this.getBaseline(biomarker);

    const sensitivityChange = currentSens - baseline.sensitivity;
    const specificityChange = currentSpec - baseline.specificity;

    // Drift detected if either metric drops > 5%
    const drifted = Math.abs(sensitivityChange) > 0.05 || Math.abs(specificityChange) > 0.05;

    return {
      biomarker,
      currentSensitivity: currentSens,
      baselineSensitivity: baseline.sensitivity,
      currentSpecificity: currentSpec,
      baselineSpecificity: baseline.specificity,
      sensitivityChange,
      specificityChange,
      drifted,
      timestamp: Date.now()
    };
  }

  /**
   * Monitor performance drift (R², AUC changes)
   */
  static monitorPerformanceDrift(
    biomarker: string,
    currentR2: number,
    currentAUC: number
  ): PerformanceDrift {
    const baseline = this.getBaseline(biomarker);

    const r2Change = ((currentR2 - baseline.r2) / Math.max(baseline.r2, 0.001)) * 100;
    const aucChange = ((currentAUC - baseline.auc) / Math.max(baseline.auc, 0.001)) * 100;

    // Alert if R² or AUC drops > 10%
    const alertTriggered = r2Change < -this.PERF_DROP_THRESHOLD * 100 || 
                          aucChange < -this.PERF_DROP_THRESHOLD * 100;

    return {
      biomarker,
      currentR2,
      baselineR2: baseline.r2,
      currentAUC,
      baselineAUC: baseline.auc,
      r2Change,
      aucChange,
      alertTriggered,
      timestamp: Date.now()
    };
  }

  /**
   * Set baseline metrics for monitoring
   */
  static async setBaseline(biomarker: string, metrics: {
    sensitivity: number;
    specificity: number;
    r2: number;
    auc: number;
  }): Promise<void> {
    const baselines = this.getAllBaselines();
    baselines[biomarker] = {
      ...metrics,
      timestamp: Date.now()
    };
    const { encryptedMedicalStorage } = await import('../encryptedMedicalStorage');
    await encryptedMedicalStorage.setItem(this.STORAGE_KEY_BASELINE, baselines, 'monitoring');
    console.log(`✅ Baseline set for ${biomarker}:`, metrics);
  }

  /**
   * Get baseline for a biomarker
   */
  private static getBaseline(biomarker: string): {
    sensitivity: number;
    specificity: number;
    r2: number;
    auc: number;
  } {
    const baselines = this.getAllBaselines();
    return baselines[biomarker] || {
      sensitivity: 0.85,
      specificity: 0.85,
      r2: 0.6,
      auc: 0.8
    };
  }

  /**
   * Get all baselines
   */
  private static getAllBaselines(): any {
    try {
      const stored = localStorage.getItem(this.STORAGE_KEY_BASELINE);
      return stored ? JSON.parse(stored) : {};
    } catch {
      return {};
    }
  }

  /**
   * Create alert
   */
  static async createAlert(
    type: 'drift' | 'calibration' | 'performance',
    severity: 'info' | 'warning' | 'critical',
    message: string,
    details: any,
    biomarker?: string
  ): Promise<MonitoringAlert> {
    const alert: MonitoringAlert = {
      type,
      severity,
      biomarker,
      message,
      timestamp: Date.now(),
      details
    };

    // Store alert
    const alerts = this.getAlerts();
    alerts.push(alert);
    
    // Keep only last 100 alerts
    if (alerts.length > 100) {
      alerts.splice(0, alerts.length - 100);
    }

    const { encryptedMedicalStorage } = await import('../encryptedMedicalStorage');
    await encryptedMedicalStorage.setItem(this.STORAGE_KEY_ALERTS, alerts, 'monitoring');
    
    console.log(`🚨 ${severity.toUpperCase()} Alert: ${message}`);
    
    return alert;
  }

  /**
   * Get all alerts
   */
  static getAlerts(): MonitoringAlert[] {
    try {
      const stored = localStorage.getItem(this.STORAGE_KEY_ALERTS);
      return stored ? JSON.parse(stored) : [];
    } catch {
      return [];
    }
  }

  /**
   * Clear alerts
   */
  static async clearAlerts(): Promise<void> {
    const { encryptedMedicalStorage } = await import('../encryptedMedicalStorage');
    await encryptedMedicalStorage.setItem(this.STORAGE_KEY_ALERTS, [], 'monitoring');
  }

  /**
   * Get recent alerts (last N)
   */
  static getRecentAlerts(count: number = 10): MonitoringAlert[] {
    const alerts = this.getAlerts();
    return alerts.slice(-count).reverse();
  }

  /**
   * Monitor site-specific trends (for multi-site deployments)
   */
  static async monitorSiteTrends(
    siteId: string,
    biomarker: string,
    sensitivity: number,
    specificity: number
  ): Promise<void> {
    const key = `site-trends-${siteId}`;
    const trends = this.getSiteTrends(siteId);

    if (!trends[biomarker]) {
      trends[biomarker] = [];
    }

    trends[biomarker].push({
      timestamp: Date.now(),
      sensitivity,
      specificity
    });

    // Keep last 30 data points
    if (trends[biomarker].length > 30) {
      trends[biomarker].shift();
    }

    const { encryptedMedicalStorage } = await import('../encryptedMedicalStorage');
    await encryptedMedicalStorage.setItem(key, trends, 'monitoring');
  }

  /**
   * Get site trends
   */
  private static getSiteTrends(siteId: string): any {
    try {
      const key = `site-trends-${siteId}`;
      const stored = localStorage.getItem(key);
      return stored ? JSON.parse(stored) : {};
    } catch {
      return {};
    }
  }
}
