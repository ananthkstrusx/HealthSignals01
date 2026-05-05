/**
 * Forecura.ai - Time-Aware AI Biomarker Intelligence Layer
 * 
 * Automatically classifies all AI-estimated biomarkers and vitals according to:
 * - System time
 * - Fasting/meal state
 * - Circadian rhythm
 * - Clinically relevant context
 * 
 * Applies appropriate thresholds and interpretive logic dynamically.
 */

export interface TimeContextInput {
  systemTime: Date;
  userTimeZone: string;
  lastMealTime?: Date;
  sleepStartTime?: Date;
  wakeTime?: Date;
}

export type TimeContextType = 
  | "Fasting"
  | "Post-Prandial (Morning)"
  | "Post-Prandial (Afternoon)"
  | "Post-Prandial (Evening)"
  | "Nocturnal (Rest Phase)"
  | "Pre-Sleep";

export type FastingStatus = "Fasting" | "Post-Prandial" | "Nocturnal";

export interface TimeContext {
  timestamp: string;
  timezone: string;
  time_context: TimeContextType;
  fasting_status: FastingStatus;
  hours_since_meal?: number;
  time_phase: string;
}

export interface BiomarkerThreshold {
  threshold_type: string;
  reference_range: string;
  min?: number;
  max?: number;
}

export interface TimeAwareBiomarker {
  name: string;
  value: number;
  unit: string;
  threshold_type: string;
  status: "Normal" | "Borderline" | "High" | "Low" | "Critical";
  reference_range: string;
  time_sensitivity: "High" | "Moderate" | "Low";
  context_specific_note?: string;
}

export interface TimeAwareBiomarkerReading {
  time_context: TimeContext;
  biomarkers: TimeAwareBiomarker[];
  circadian_metadata?: {
    circadian_phase: string;
    expected_variance: number;
  };
}

/**
 * Classify time context based on system time and optional meal data
 */
export function classifyTimeContext(input: TimeContextInput): TimeContext {
  const hour = input.systemTime.getHours();
  const minute = input.systemTime.getMinutes();
  
  let timeContext: TimeContextType;
  let fastingStatus: FastingStatus;
  let timePhase: string;
  let hoursSinceMeal: number | undefined;

  // Calculate hours since last meal if provided
  if (input.lastMealTime) {
    hoursSinceMeal = (input.systemTime.getTime() - input.lastMealTime.getTime()) / (1000 * 60 * 60);
    
    if (hoursSinceMeal >= 8) {
      fastingStatus = "Fasting";
    } else if (hoursSinceMeal < 2) {
      fastingStatus = "Post-Prandial";
    } else {
      fastingStatus = "Post-Prandial";
    }
  } else {
    // Determine based on time of day
    if (hour < 9) {
      fastingStatus = "Fasting";
      timeContext = "Fasting";
      timePhase = "Morning";
    } else if (hour >= 9 && hour <= 12) {
      fastingStatus = "Post-Prandial";
      timeContext = "Post-Prandial (Morning)";
      timePhase = "Morning";
    } else if (hour > 12 && hour <= 17) {
      fastingStatus = "Post-Prandial";
      timeContext = "Post-Prandial (Afternoon)";
      timePhase = "Afternoon";
    } else if (hour > 17 && hour <= 22) {
      fastingStatus = "Post-Prandial";
      timeContext = "Post-Prandial (Evening)";
      timePhase = "Evening";
    } else {
      fastingStatus = "Nocturnal";
      timeContext = "Nocturnal (Rest Phase)";
      timePhase = "Night";
    }
  }

  // Check for pre-sleep phase
  if (input.sleepStartTime) {
    const hoursToSleep = (input.sleepStartTime.getTime() - input.systemTime.getTime()) / (1000 * 60 * 60);
    if (hoursToSleep < 1 && hoursToSleep > 0) {
      timeContext = "Pre-Sleep";
      timePhase = "Pre-Sleep";
    }
  }

  // If we didn't set timeContext yet, set it based on hour ranges
  if (!timeContext!) {
    if (hour < 9) {
      timeContext = "Fasting";
    } else if (hour >= 9 && hour <= 12) {
      timeContext = "Post-Prandial (Morning)";
    } else if (hour > 12 && hour <= 17) {
      timeContext = "Post-Prandial (Afternoon)";
    } else if (hour > 17 && hour <= 22) {
      timeContext = "Post-Prandial (Evening)";
    } else {
      timeContext = "Nocturnal (Rest Phase)";
    }
  }

  if (!timePhase!) {
    timePhase = hour < 9 ? "Morning" : hour <= 12 ? "Morning" : hour <= 17 ? "Afternoon" : hour <= 22 ? "Evening" : "Night";
  }

  return {
    timestamp: input.systemTime.toISOString(),
    timezone: input.userTimeZone,
    time_context: timeContext,
    fasting_status: fastingStatus,
    hours_since_meal: hoursSinceMeal,
    time_phase: timePhase
  };
}

/**
 * Get threshold for a biomarker based on time context
 */
export function getBiomarkerThreshold(
  biomarkerName: string,
  timeContext: TimeContext,
  value: number
): BiomarkerThreshold {
  const thresholds: Record<string, any> = {
    "Blood Glucose": {
      "Fasting": { min: 70, max: 100, range: "70-100 mg/dL (ADA 2024)" },
      "Post-Prandial": { min: 70, max: 140, range: "<140 mg/dL (ADA 2024)" },
      "Nocturnal": { min: 70, max: 120, range: "70-120 mg/dL" }
    },
    "HbA1c": {
      "Any": { min: 4.0, max: 5.6, range: "<5.7% Normal, 5.7-6.4% Pre-diabetic, ≥6.5% Diabetic (ADA)" }
    },
    "Hemoglobin": {
      "Fasting": { 
        male: { min: 13.0, max: 17.0, range: "13-17 g/dL" },
        female: { min: 12.0, max: 15.5, range: "12-15.5 g/dL" }
      },
      "Post-Prandial": {
        male: { min: 13.0, max: 17.0, range: "13-17 g/dL" },
        female: { min: 12.0, max: 15.5, range: "12-15.5 g/dL" }
      }
    },
    "Total Cholesterol": {
      "Fasting": { min: 125, max: 200, range: "125-200 mg/dL (fasting)" },
      "Post-Prandial": { min: 125, max: 220, range: "125-220 mg/dL (post-prandial)" }
    },
    "Triglycerides": {
      "Fasting": { min: 0, max: 150, range: "<150 mg/dL (fasting)" },
      "Post-Prandial": { min: 0, max: 200, range: "<200 mg/dL (post-prandial)" }
    },
    "Bilirubin": {
      "Any": { min: 0.1, max: 1.2, range: "0.1-1.2 mg/dL" }
    },
    "BP (Systolic)": {
      "Morning": { min: 90, max: 120, range: "90-120 mmHg (AHA 2024)" },
      "Afternoon": { min: 90, max: 125, range: "90-125 mmHg" },
      "Evening": { min: 85, max: 120, range: "85-120 mmHg" },
      "Nocturnal": { min: 80, max: 115, range: "80-115 mmHg (dipping)" }
    },
    "BP (Diastolic)": {
      "Morning": { min: 60, max: 80, range: "60-80 mmHg (AHA 2024)" },
      "Afternoon": { min: 60, max: 85, range: "60-85 mmHg" },
      "Evening": { min: 55, max: 80, range: "55-80 mmHg" },
      "Nocturnal": { min: 50, max: 75, range: "50-75 mmHg (dipping)" }
    },
    "Heart Rate": {
      "Fasting": { min: 60, max: 100, range: "60-100 bpm (Resting)" },
      "Post-Prandial": { min: 65, max: 110, range: "65-110 bpm (Post-meal elevation)" },
      "Nocturnal": { min: 40, max: 70, range: "40-70 bpm (Sleep)" }
    },
    "SpO2": {
      "Any": { min: 95, max: 100, range: "≥95%" }
    },
    "Respiration Rate": {
      "Fasting": { min: 12, max: 20, range: "12-20 breaths/min" },
      "Post-Prandial": { min: 14, max: 22, range: "14-22 breaths/min (slight elevation)" },
      "Nocturnal": { min: 10, max: 18, range: "10-18 breaths/min" }
    }
  };

  let threshold = thresholds[biomarkerName];
  if (!threshold) {
    return {
      threshold_type: "Standard",
      reference_range: "N/A"
    };
  }

  // Handle time-specific thresholds
  let selectedThreshold;
  if (biomarkerName === "Blood Glucose") {
    selectedThreshold = threshold[timeContext.fasting_status] || threshold["Fasting"];
  } else if (biomarkerName === "BP (Systolic)" || biomarkerName === "BP (Diastolic)" || biomarkerName === "Heart Rate" || biomarkerName === "Respiration Rate") {
    selectedThreshold = threshold[timeContext.time_phase] || threshold[timeContext.fasting_status] || threshold["Fasting"] || threshold["Any"];
  } else if (biomarkerName === "Total Cholesterol" || biomarkerName === "Triglycerides") {
    selectedThreshold = threshold[timeContext.fasting_status] || threshold["Fasting"];
  } else {
    selectedThreshold = threshold["Any"] || threshold["Fasting"] || threshold;
  }

  return {
    threshold_type: timeContext.fasting_status,
    reference_range: selectedThreshold?.range || "Standard range",
    min: selectedThreshold?.min,
    max: selectedThreshold?.max
  };
}

/**
 * Assess biomarker status based on value and threshold
 */
export function assessBiomarkerStatus(
  value: number,
  threshold: BiomarkerThreshold
): "Normal" | "Borderline" | "High" | "Low" | "Critical" {
  if (!threshold.min || !threshold.max) {
    return "Normal";
  }

  // Critical values (20% beyond normal range)
  const criticalLow = threshold.min * 0.8;
  const criticalHigh = threshold.max * 1.2;

  if (value < criticalLow) return "Critical";
  if (value > criticalHigh) return "Critical";

  // Low/High (outside normal range but not critical)
  if (value < threshold.min) return "Low";
  if (value > threshold.max) return "High";

  // Borderline (within 10% of boundary)
  const borderlineLow = threshold.min * 1.1;
  const borderlineHigh = threshold.max * 0.9;

  if (value < borderlineLow || value > borderlineHigh) return "Borderline";

  return "Normal";
}

/**
 * Process biomarker with time-aware context
 */
export function processTimeAwareBiomarker(
  name: string,
  value: number,
  unit: string,
  timeContext: TimeContext,
  timeSensitivity: "High" | "Moderate" | "Low" = "Moderate"
): TimeAwareBiomarker {
  const threshold = getBiomarkerThreshold(name, timeContext, value);
  const status = assessBiomarkerStatus(value, threshold);

  let contextNote: string | undefined;
  
  // Add context-specific notes
  if (name === "Blood Glucose" && timeContext.fasting_status === "Post-Prandial") {
    contextNote = "Post-meal reading - expect elevation";
  } else if (name === "Heart Rate" && timeContext.time_phase === "Night") {
    contextNote = "Nocturnal dip expected";
  } else if ((name === "BP (Systolic)" || name === "BP (Diastolic)") && timeContext.time_phase === "Night") {
    contextNote = "Nocturnal blood pressure dipping is normal";
  } else if (name === "Triglycerides" && timeContext.fasting_status === "Post-Prandial") {
    contextNote = "Post-prandial elevation expected";
  }

  return {
    name,
    value,
    unit,
    threshold_type: threshold.threshold_type,
    status,
    reference_range: threshold.reference_range,
    time_sensitivity: timeSensitivity,
    context_specific_note: contextNote
  };
}

/**
 * Process all biomarkers with time-aware intelligence
 */
export function processTimeAwareBiomarkers(
  biomarkerData: Record<string, number>,
  timeContextInput: TimeContextInput
): TimeAwareBiomarkerReading {
  const timeContext = classifyTimeContext(timeContextInput);
  const biomarkers: TimeAwareBiomarker[] = [];

  // Vitals - High time sensitivity
  if (biomarkerData.heart_rate) {
    biomarkers.push(processTimeAwareBiomarker("Heart Rate", biomarkerData.heart_rate, "bpm", timeContext, "High"));
  }
  if (biomarkerData.systolic_bp) {
    biomarkers.push(processTimeAwareBiomarker("BP (Systolic)", biomarkerData.systolic_bp, "mmHg", timeContext, "High"));
  }
  if (biomarkerData.diastolic_bp) {
    biomarkers.push(processTimeAwareBiomarker("BP (Diastolic)", biomarkerData.diastolic_bp, "mmHg", timeContext, "High"));
  }
  if (biomarkerData.respiration_rate) {
    biomarkers.push(processTimeAwareBiomarker("Respiration Rate", biomarkerData.respiration_rate, "breaths/min", timeContext, "Moderate"));
  }
  if (biomarkerData.oxygen_saturation || biomarkerData.spO2) {
    biomarkers.push(processTimeAwareBiomarker("SpO2", biomarkerData.oxygen_saturation || biomarkerData.spO2, "%", timeContext, "Low"));
  }

  // Biomarkers
  if (biomarkerData.blood_glucose) {
    biomarkers.push(processTimeAwareBiomarker("Blood Glucose", biomarkerData.blood_glucose, "mg/dL", timeContext, "High"));
  }
  if (biomarkerData.hemoglobin) {
    biomarkers.push(processTimeAwareBiomarker("Hemoglobin", biomarkerData.hemoglobin, "g/dL", timeContext, "Moderate"));
  }
  if (biomarkerData.hbA1c) {
    biomarkers.push(processTimeAwareBiomarker("HbA1c", biomarkerData.hbA1c, "%", timeContext, "Low"));
  }
  if (biomarkerData.total_cholesterol) {
    biomarkers.push(processTimeAwareBiomarker("Total Cholesterol", biomarkerData.total_cholesterol, "mg/dL", timeContext, "High"));
  }
  if (biomarkerData.triglycerides) {
    biomarkers.push(processTimeAwareBiomarker("Triglycerides", biomarkerData.triglycerides, "mg/dL", timeContext, "High"));
  }
  if (biomarkerData.bilirubin) {
    biomarkers.push(processTimeAwareBiomarker("Bilirubin", biomarkerData.bilirubin, "mg/dL", timeContext, "Moderate"));
  }

  // Calculate circadian phase
  const hour = timeContextInput.systemTime.getHours();
  let circadianPhase: string;
  if (hour >= 6 && hour < 12) {
    circadianPhase = "Morning Rise";
  } else if (hour >= 12 && hour < 18) {
    circadianPhase = "Afternoon Peak";
  } else if (hour >= 18 && hour < 22) {
    circadianPhase = "Evening Decline";
  } else {
    circadianPhase = "Nocturnal Nadir";
  }

  return {
    time_context: timeContext,
    biomarkers,
    circadian_metadata: {
      circadian_phase: circadianPhase,
      expected_variance: 10 // 10% expected variance due to circadian rhythm
    }
  };
}

/**
 * Get color cue for time context (for UI)
 */
export function getTimeContextColorCue(timeContext: TimeContextType): string {
  switch (timeContext) {
    case "Fasting":
      return "🔵"; // Blue
    case "Post-Prandial (Morning)":
    case "Post-Prandial (Afternoon)":
    case "Post-Prandial (Evening)":
      return "🟠"; // Orange
    case "Nocturnal (Rest Phase)":
    case "Pre-Sleep":
      return "🌙"; // Moon
    default:
      return "⚪"; // White
  }
}
