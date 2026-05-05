import { useMemo } from "react";
import { useTwinSphere } from "../context/useTwinSphere";

export interface SignalQuality {
  overall: number; // 0-100
  motion: number; // Motion artifact score
  lighting: number; // Lighting stability score
  stability: number; // Signal stability score
  dataRecency: number; // How recent the data is (0-100)
  qualityLabel: "Excellent" | "Good" | "Fair" | "Poor" | "Unknown";
  isReliable: boolean;
  shouldSuppressInsights: boolean;
  issues: string[];
}

export function useSignalQuality(): SignalQuality {
  const { twinState } = useTwinSphere();

  return useMemo(() => {
    const { vitals, biomarkers, respiratory } = twinState;
    const issues: string[] = [];

    // Calculate motion score (derived from confidence values)
    const avgConfidence = [
      vitals.confidence,
      biomarkers.confidence,
      respiratory.confidence,
    ].filter(c => c > 0).reduce((a, b, _, arr) => a + b / arr.length, 0) || 0;

    // Simulate motion score based on confidence variance
    const motion = Math.min(100, avgConfidence * 1.1);
    if (motion < 60) issues.push("Motion artifacts detected");

    // Simulate lighting score
    const lighting = vitals.spo2 !== null ? Math.min(100, 70 + (vitals.confidence * 0.3)) : 50;
    if (lighting < 60) issues.push("Suboptimal lighting conditions");

    // Calculate stability from data completeness
    const dataPoints = [
      vitals.heartRate,
      vitals.spo2,
      biomarkers.hemoglobin,
    ].filter(v => v !== null).length;
    const stability = (dataPoints / 3) * 100;
    if (stability < 70) issues.push("Incomplete data capture");

    // Data recency score
    const lastUpdate = vitals.lastUpdated || biomarkers.lastUpdated;
    let dataRecency = 50;
    if (lastUpdate) {
      const minutesAgo = (Date.now() - new Date(lastUpdate).getTime()) / (1000 * 60);
      if (minutesAgo < 5) dataRecency = 100;
      else if (minutesAgo < 30) dataRecency = 85;
      else if (minutesAgo < 60) dataRecency = 70;
      else if (minutesAgo < 180) dataRecency = 50;
      else dataRecency = 30;
    }
    if (dataRecency < 50) issues.push("Data may be outdated");

    // Calculate overall quality
    const overall = (motion * 0.25 + lighting * 0.25 + stability * 0.3 + dataRecency * 0.2);

    // Determine quality label
    let qualityLabel: SignalQuality["qualityLabel"] = "Unknown";
    if (overall >= 85) qualityLabel = "Excellent";
    else if (overall >= 70) qualityLabel = "Good";
    else if (overall >= 50) qualityLabel = "Fair";
    else if (overall > 0) qualityLabel = "Poor";

    const isReliable = overall >= 60;
    const shouldSuppressInsights = overall < 40;

    return {
      overall,
      motion,
      lighting,
      stability,
      dataRecency,
      qualityLabel,
      isReliable,
      shouldSuppressInsights,
      issues,
    };
  }, [twinState]);
}
