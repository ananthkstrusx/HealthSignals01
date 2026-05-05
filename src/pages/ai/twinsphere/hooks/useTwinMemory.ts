import { useMemo } from "react";
import { useTwinSphere } from "../context/useTwinSphere";
import { useLongitudinalData } from "./useLongitudinalData";

export interface WatchItem {
  id: string;
  metric: string;
  reason: string;
  priority: "low" | "medium" | "high";
  daysSinceNoticed: number;
}

export interface GuidanceItem {
  id: string;
  message: string;
  category: "hydration" | "sleep" | "activity" | "nutrition" | "stress" | "general";
  confidence: number;
  source: string;
}

export interface TwinMemory {
  watchItems: WatchItem[];
  guidanceItems: GuidanceItem[];
  recoveryScore: number; // 0-100
  strainScore: number; // 0-100
  balanceState: "Balanced" | "Recovering" | "Under Load" | "Rebalancing";
  circadianAlignment: number; // 0-100
  circadianPhase: "morning" | "afternoon" | "evening" | "night";
  twinStatus: "Steady" | "Recovering" | "Rebalancing" | "Under Load";
  statusExplanation: string;
}

export function useTwinMemory(): TwinMemory {
  const { twinState, healthScore, patientId } = useTwinSphere();
  // Call useLongitudinalData at component level, not inside useTwinSphere
  const longitudinalData = useLongitudinalData(patientId);

  return useMemo(() => {
    const { vitals, biomarkers } = twinState;
    const { baselines, rollingAverages, hasTrendData } = longitudinalData;
    const watchItems: WatchItem[] = [];
    const guidanceItems: GuidanceItem[] = [];

    // Use longitudinal baselines for comparison
    const hrBaseline = baselines.heartRate ?? rollingAverages.heartRate ?? 72;
    const spo2Baseline = baselines.spo2 ?? 97;
    const glucoseBaseline = baselines.glucose ?? 100;

    // Generate watch items based on real data vs baselines
    if (vitals.heartRate !== null && hrBaseline) {
      const hrDeviation = ((vitals.heartRate - hrBaseline) / hrBaseline) * 100;
      if (hrDeviation > 15) {
        watchItems.push({
          id: "hr-elevated",
          metric: "Heart Rate",
          reason: `HR ${Math.round(hrDeviation)}% above your baseline of ${Math.round(hrBaseline)} bpm`,
          priority: hrDeviation > 25 ? "high" : "medium",
          daysSinceNoticed: 1,
        });
      }
    }

    if (vitals.hrv !== null && vitals.hrv < 40) {
      watchItems.push({
        id: "hrv-low",
        metric: "Recovery Indicators",
        reason: "HRV suggests increased physiological load",
        priority: vitals.hrv < 25 ? "high" : "medium",
        daysSinceNoticed: 1,
      });
    }

    if (vitals.spo2 !== null && vitals.spo2 < 95) {
      watchItems.push({
        id: "spo2-low",
        metric: "Oxygen Saturation",
        reason: `SpO2 at ${vitals.spo2}% - below optimal ${spo2Baseline}%`,
        priority: vitals.spo2 < 92 ? "high" : "medium",
        daysSinceNoticed: 1,
      });
    }

    if (biomarkers.glucose !== null && glucoseBaseline) {
      const glucoseDeviation = ((biomarkers.glucose - glucoseBaseline) / glucoseBaseline) * 100;
      if (glucoseDeviation > 20) {
        watchItems.push({
          id: "glucose-elevated",
          metric: "Blood Glucose",
          reason: `Glucose elevated ${Math.round(glucoseDeviation)}% above baseline`,
          priority: glucoseDeviation > 35 ? "high" : "medium",
          daysSinceNoticed: 2,
        });
      }
    }

    // Limit to top 3 by priority
    const priorityOrder = { high: 0, medium: 1, low: 2 };
    const sortedWatch = watchItems
      .sort((a, b) => priorityOrder[a.priority] - priorityOrder[b.priority])
      .slice(0, 3);

    // Generate gentle guidance based on longitudinal trends
    if (vitals.heartRate !== null && hrBaseline && vitals.heartRate > hrBaseline * 1.1) {
      guidanceItems.push({
        id: "hr-trend-tip",
        message: `Heart rate trending ${Math.round(((vitals.heartRate - hrBaseline) / hrBaseline) * 100)}% above your longitudinal baseline`,
        category: "stress",
        confidence: 0.85,
        source: hasTrendData ? "Longitudinal analysis" : "Current reading",
      });
    }

    if (vitals.hrv !== null && vitals.hrv < 45) {
      guidanceItems.push({
        id: "recovery-tip",
        message: "Recovery indicators suggest your body may benefit from rest",
        category: "sleep",
        confidence: 0.8,
        source: "HRV pattern analysis",
      });
    }

    if (biomarkers.glucose !== null && glucoseBaseline && biomarkers.glucose > glucoseBaseline * 1.15) {
      guidanceItems.push({
        id: "glucose-tip",
        message: "Glucose above your lab baseline - consider timing of last meal",
        category: "nutrition",
        confidence: 0.75,
        source: baselines.glucoseSource === 'LAB_BASELINE' ? "Lab-verified baseline" : "Historical average",
      });
    }

    // Calculate recovery score from HRV + HR trend (using longitudinal baselines)
    let recoveryScore = 60; // default
    
    if (vitals.hrv !== null && vitals.hrv > 0) {
      // HRV-based recovery (primary factor)
      const hrvRecovery = Math.min(100, vitals.hrv * 1.3);
      recoveryScore = hrvRecovery;
    }
    
    // Adjust based on HR compared to baseline
    if (vitals.heartRate !== null && hrBaseline) {
      const hrDiff = vitals.heartRate - hrBaseline;
      // Lower HR relative to baseline = better recovery
      if (hrDiff < -5) {
        recoveryScore = Math.min(100, recoveryScore + 10);
      } else if (hrDiff > 10) {
        recoveryScore = Math.max(0, recoveryScore - 15);
      }
    }
    
    // SpO2 boost
    if (vitals.spo2 !== null && vitals.spo2 >= 97) {
      recoveryScore = Math.min(100, recoveryScore + 5);
    }

    // Calculate strain score from HR elevation + variability
    let strainScore = 35; // default low strain
    
    if (vitals.heartRate !== null && hrBaseline) {
      const hrElevation = Math.max(0, vitals.heartRate - hrBaseline);
      strainScore = Math.min(100, hrElevation * 3);
    }
    
    // Increase strain if HRV is low
    if (vitals.hrv !== null && vitals.hrv < 40) {
      strainScore = Math.min(100, strainScore + (40 - vitals.hrv));
    }
    
    // Respiratory rate adds strain if elevated
    if (vitals.respiratoryRate !== null && vitals.respiratoryRate > 18) {
      strainScore = Math.min(100, strainScore + (vitals.respiratoryRate - 18) * 5);
    }

    // Determine balance state
    let balanceState: TwinMemory["balanceState"] = "Balanced";
    const ratio = recoveryScore / Math.max(1, strainScore);
    if (ratio > 1.3) balanceState = "Recovering";
    else if (ratio < 0.7) balanceState = "Under Load";
    else if (ratio >= 0.9 && ratio <= 1.1) balanceState = "Balanced";
    else balanceState = "Rebalancing";

    // Calculate circadian alignment based on time of day
    const hour = new Date().getHours();
    let circadianPhase: TwinMemory["circadianPhase"] = "morning";
    if (hour >= 5 && hour < 12) circadianPhase = "morning";
    else if (hour >= 12 && hour < 17) circadianPhase = "afternoon";
    else if (hour >= 17 && hour < 21) circadianPhase = "evening";
    else circadianPhase = "night";

    // Alignment score based on vitals matching expected circadian patterns
    const expectedHRRange = {
      morning: [65, 80],
      afternoon: [70, 85],
      evening: [60, 75],
      night: [55, 70],
    };
    const range = expectedHRRange[circadianPhase];
    let circadianAlignment = 75;
    if (vitals.heartRate !== null) {
      if (vitals.heartRate >= range[0] && vitals.heartRate <= range[1]) {
        circadianAlignment = 90;
      } else {
        const diff = Math.min(
          Math.abs(vitals.heartRate - range[0]),
          Math.abs(vitals.heartRate - range[1])
        );
        circadianAlignment = Math.max(40, 90 - diff * 2);
      }
    }

    // Determine twin status
    let twinStatus: TwinMemory["twinStatus"] = "Steady";
    let statusExplanation = "Your signals are stable and within expected ranges";
    
    const effectiveHealth = healthScore ?? 75;
    
    if (effectiveHealth >= 80 && recoveryScore > strainScore) {
      twinStatus = "Steady";
      statusExplanation = "Your signals are stable and well-balanced";
    } else if (recoveryScore > strainScore * 1.2) {
      twinStatus = "Recovering";
      statusExplanation = "Your body appears to be in a recovery phase";
    } else if (strainScore > recoveryScore * 1.2) {
      twinStatus = "Under Load";
      statusExplanation = "Your signals suggest increased physiological demands";
    } else {
      twinStatus = "Rebalancing";
      statusExplanation = "Your body is adjusting between recovery and activity";
    }

    return {
      watchItems: sortedWatch,
      guidanceItems,
      recoveryScore,
      strainScore,
      balanceState,
      circadianAlignment,
      circadianPhase,
      twinStatus,
      statusExplanation,
    };
  }, [twinState, healthScore, longitudinalData]);
}
