import { useMemo } from "react";
import { useTwinSphere } from "../context/useTwinSphere";
import { useLongitudinalData, DataSource } from "./useLongitudinalData";

export interface MetricTrend {
  metric: string;
  currentValue: number | null;
  previousValue: number | null;
  delta: number | null;
  deltaPercent: number | null;
  direction: "up" | "down" | "stable";
  significance: "slight" | "moderate" | "significant" | "stable";
  humanLabel: string;
  baselineSource: DataSource | null;
}

export interface TwinTrends {
  heartRate: MetricTrend;
  spo2: MetricTrend;
  bloodPressure: MetricTrend;
  hemoglobin: MetricTrend;
  glucose: MetricTrend;
  hrv: MetricTrend;
  hba1c: MetricTrend;
  cholesterol: MetricTrend;
  overallTrend: "improving" | "stable" | "declining";
  trendsAvailable: boolean;
  scanCount: number;
  sourceCounts: {
    aiScans: number;
    emrVitals: number;
    labResults: number;
    labBaselines: number;
  };
}

function calculateTrend(
  metric: string,
  current: number | null,
  baseline: number | null,
  baselineSource: DataSource | null,
  normalRange: [number, number]
): MetricTrend {
  // If no current value, cannot compute trend
  if (current === null) {
    return {
      metric,
      currentValue: null,
      previousValue: null,
      delta: null,
      deltaPercent: null,
      direction: "stable",
      significance: "stable",
      humanLabel: "No data available",
      baselineSource: null,
    };
  }

  // If no baseline for comparison, return current value without trend
  if (baseline === null) {
    return {
      metric,
      currentValue: current,
      previousValue: null,
      delta: null,
      deltaPercent: null,
      direction: "stable",
      significance: "stable",
      humanLabel: "No historical data for comparison",
      baselineSource: null,
    };
  }

  const delta = current - baseline;
  const deltaPercent = baseline !== 0 ? (delta / baseline) * 100 : 0;
  const absDeltaPercent = Math.abs(deltaPercent);

  let direction: "up" | "down" | "stable" = "stable";
  if (delta > 0.5) direction = "up";
  else if (delta < -0.5) direction = "down";

  let significance: "slight" | "moderate" | "significant" | "stable" = "stable";
  if (absDeltaPercent > 15) significance = "significant";
  else if (absDeltaPercent > 5) significance = "moderate";
  else if (absDeltaPercent > 1) significance = "slight";

  // Generate human-friendly label
  let humanLabel = "Stable";
  if (significance === "stable") humanLabel = "Stable";
  else if (significance === "slight") {
    humanLabel = direction === "up" ? "Slightly higher" : "Slightly lower";
  } else if (significance === "moderate") {
    humanLabel = direction === "up" ? "Trending up" : "Trending down";
  } else {
    humanLabel = direction === "up" ? "Notably higher" : "Notably lower";
  }

  return {
    metric,
    currentValue: current,
    previousValue: baseline,
    delta,
    deltaPercent,
    direction,
    significance,
    humanLabel,
    baselineSource,
  };
}

export function useTwinTrends(): TwinTrends {
  const { twinState, patientId } = useTwinSphere();
  const longitudinal = useLongitudinalData(patientId);

  return useMemo(() => {
    const { vitals, biomarkers } = twinState;
    const { baselines, hasTrendData, scanCount, sourceCounts } = longitudinal;

    // Use clinical baselines with source attribution
    const heartRate = calculateTrend(
      "Heart Rate",
      vitals.heartRate,
      baselines.heartRate,
      baselines.heartRateSource ?? null,
      [60, 100]
    );

    const spo2 = calculateTrend(
      "SpO₂",
      vitals.spo2,
      baselines.spo2,
      baselines.spo2Source ?? null,
      [95, 100]
    );

    const bloodPressure = calculateTrend(
      "Blood Pressure",
      vitals.bloodPressure?.systolic ?? null,
      baselines.systolicBP,
      baselines.systolicBPSource ?? null,
      [90, 120]
    );

    const hemoglobin = calculateTrend(
      "Hemoglobin",
      biomarkers.hemoglobin,
      baselines.hemoglobin,
      baselines.hemoglobinSource ?? null,
      [12, 16]
    );

    const glucose = calculateTrend(
      "Glucose",
      biomarkers.glucose,
      baselines.glucose,
      baselines.glucoseSource ?? null,
      [70, 100]
    );

    const hrv = calculateTrend(
      "HRV",
      vitals.hrv,
      baselines.hrv,
      baselines.hrvSource ?? null,
      [20, 100]
    );

    const hba1c = calculateTrend(
      "HbA1c",
      biomarkers.hba1c ?? null,
      baselines.hba1c,
      baselines.hba1cSource ?? null,
      [4, 5.6]
    );

    const cholesterol = calculateTrend(
      "Cholesterol",
      biomarkers.cholesterol ?? null,
      baselines.cholesterol,
      baselines.cholesterolSource ?? null,
      [0, 200]
    );

    // Calculate overall trend based on available data with real baselines
    const trends = [heartRate, spo2, bloodPressure, hemoglobin, glucose, hrv, hba1c, cholesterol];
    const validTrends = trends.filter(t => t.delta !== null);
    
    let overallTrend: "improving" | "stable" | "declining" = "stable";
    if (validTrends.length > 0) {
      const avgDirection = validTrends.reduce((acc, t) => {
        if (t.direction === "up") return acc + 1;
        if (t.direction === "down") return acc - 1;
        return acc;
      }, 0) / validTrends.length;
      
      if (avgDirection > 0.3) overallTrend = "improving";
      else if (avgDirection < -0.3) overallTrend = "declining";
    }

    // Trend data is available if we have clinical data OR multiple scans
    const totalDataPoints = sourceCounts.aiScans + sourceCounts.emrVitals + sourceCounts.labResults;

    return {
      heartRate,
      spo2,
      bloodPressure,
      hemoglobin,
      glucose,
      hrv,
      hba1c,
      cholesterol,
      overallTrend,
      trendsAvailable: hasTrendData && validTrends.length >= 1,
      scanCount,
      sourceCounts,
    };
  }, [twinState, longitudinal]);
}
