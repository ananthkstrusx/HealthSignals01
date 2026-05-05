import { supabase } from "@/integrations/supabase/client";

/**
 * Temporal Smoothing for Biomarker Consistency
 * Reduces scan-to-scan variation by applying exponential weighted averaging
 * with recent historical scans
 */

export interface BiomarkerValues {
  hemoglobin?: number;
  hbA1c?: number;
  bilirubin?: number;
  totalCholesterol?: number;
  bloodGlucose?: number;
  systolicBP?: number;
  diastolicBP?: number;
  heartRate?: number;
}

export interface TemporalSmoothingResult {
  smoothedValues: BiomarkerValues;
  appliedSmoothing: boolean;
  historicalCount: number;
  deviationFlags: string[];
}

/**
 * Apply temporal smoothing to current scan values based on recent history
 * @param userId - User ID for historical lookup
 * @param currentValues - Current scan biomarker values
 * @param smoothingWindow - Number of recent scans to consider (default: 3)
 * @param smoothingFactor - Weight for current vs historical (0-1, default: 0.6)
 * @returns Smoothed values with metadata
 */
export async function applyTemporalSmoothing(
  userId: string,
  currentValues: BiomarkerValues,
  smoothingWindow: number = 3,
  smoothingFactor: number = 0.6
): Promise<TemporalSmoothingResult> {
  try {
    // Fetch recent scans (within last 24 hours)
    const twentyFourHoursAgo = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
    
    const { data: recentScans, error } = await supabase
      .from('ai_biomarker_readings')
      .select('biomarkers, scan_date')
      .eq('user_id', userId)
      .gte('scan_date', twentyFourHoursAgo)
      .order('scan_date', { ascending: false })
      .limit(smoothingWindow);

    if (error || !recentScans || recentScans.length === 0) {
      // No history available, return current values
      return {
        smoothedValues: currentValues,
        appliedSmoothing: false,
        historicalCount: 0,
        deviationFlags: []
      };
    }

    // Extract historical values with proper type casting
    const historicalValues: BiomarkerValues[] = recentScans.map(scan => {
      const biomarkers = scan.biomarkers as Record<string, any>;
      return {
        hemoglobin: biomarkers?.hemoglobin as number | undefined,
        hbA1c: biomarkers?.hbA1c as number | undefined,
        bilirubin: biomarkers?.bilirubin as number | undefined,
        totalCholesterol: biomarkers?.total_cholesterol as number | undefined,
        bloodGlucose: biomarkers?.blood_glucose as number | undefined,
        systolicBP: biomarkers?.systolic_bp as number | undefined,
        diastolicBP: biomarkers?.diastolic_bp as number | undefined,
        heartRate: biomarkers?.heart_rate as number | undefined
      };
    });

    // Apply exponential weighted smoothing for each biomarker
    const smoothedValues: BiomarkerValues = {};
    const deviationFlags: string[] = [];

    // Define acceptable deviation thresholds (percentage)
    const deviationThresholds = {
      hemoglobin: 0.15,      // 15% deviation
      hbA1c: 0.10,           // 10% deviation  
      bilirubin: 0.08,       // 8% deviation - tighter for bilirubin (slow-changing)
      totalCholesterol: 0.15, // 15% deviation
      bloodGlucose: 0.20,    // 20% deviation
      systolicBP: 0.12,      // 12% deviation
      diastolicBP: 0.12,     // 12% deviation
      heartRate: 0.15        // 15% deviation
    };

    // Biomarker-specific smoothing factors (higher = more weight to current, lower = more smoothing)
    const biomarkerSmoothingFactors: Record<string, number> = {
      bilirubin: 0.3,        // Strong smoothing - bilirubin changes slowly within a day
      hbA1c: 0.4,            // Strong smoothing - HbA1c is stable
      totalCholesterol: 0.45, // Moderate smoothing
      hemoglobin: 0.5,       // Moderate smoothing
      bloodGlucose: 0.65,    // Less smoothing - can vary more
      systolicBP: 0.6,       // Less smoothing - can fluctuate
      diastolicBP: 0.6,      // Less smoothing - can fluctuate
      heartRate: 0.7         // Minimal smoothing - varies naturally
    };

    for (const [key, currentValue] of Object.entries(currentValues)) {
      if (currentValue === undefined || currentValue === null) continue;

      // Calculate historical average
      const historicalAvg = calculateWeightedAverage(
        historicalValues.map(h => h[key as keyof BiomarkerValues]).filter(v => v !== undefined) as number[]
      );

      if (historicalAvg !== null) {
        // Check for excessive deviation
        const deviation = Math.abs(currentValue - historicalAvg) / historicalAvg;
        const threshold = deviationThresholds[key as keyof typeof deviationThresholds] || 0.15;

        if (deviation > threshold) {
          deviationFlags.push(`${key}: ${(deviation * 100).toFixed(1)}% deviation`);
        }

        // Use biomarker-specific smoothing factor
        const biomarkerFactor = biomarkerSmoothingFactors[key] || smoothingFactor;

        // Apply exponential smoothing: smoothed = α * current + (1-α) * historical
        smoothedValues[key as keyof BiomarkerValues] = 
          biomarkerFactor * currentValue + (1 - biomarkerFactor) * historicalAvg;
        
        // Round to appropriate precision
        if (['hemoglobin', 'hbA1c', 'bilirubin'].includes(key)) {
          smoothedValues[key as keyof BiomarkerValues] = 
            Math.round(smoothedValues[key as keyof BiomarkerValues]! * 100) / 100;
        } else {
          smoothedValues[key as keyof BiomarkerValues] = 
            Math.round(smoothedValues[key as keyof BiomarkerValues]!);
        }
      } else {
        // No historical data for this biomarker, use current value
        smoothedValues[key as keyof BiomarkerValues] = currentValue;
      }
    }

    console.log('📊 Temporal smoothing applied:', {
      historicalCount: recentScans.length,
      deviationFlags,
      original: currentValues,
      smoothed: smoothedValues
    });

    return {
      smoothedValues,
      appliedSmoothing: true,
      historicalCount: recentScans.length,
      deviationFlags
    };

  } catch (error) {
    console.error('Error applying temporal smoothing:', error);
    // Return original values on error
    return {
      smoothedValues: currentValues,
      appliedSmoothing: false,
      historicalCount: 0,
      deviationFlags: []
    };
  }
}

/**
 * Calculate weighted average with exponential decay
 * Most recent values have higher weight
 */
function calculateWeightedAverage(values: number[]): number | null {
  if (!values || values.length === 0) return null;

  let weightedSum = 0;
  let totalWeight = 0;

  // Apply exponential decay: most recent = 1.0, next = 0.7, next = 0.5, etc.
  values.forEach((value, index) => {
    const weight = Math.pow(0.7, index);
    weightedSum += value * weight;
    totalWeight += weight;
  });

  return totalWeight > 0 ? weightedSum / totalWeight : null;
}

/**
 * Reduce sensitivity of OD-based calculations
 * Apply moving average to OD signals before biomarker calculation
 */
export function smoothODSignals(ods: { 
  R: number[]; 
  G: number[]; 
  B: number[]; 
  Y: number[] 
}): { R: number[]; G: number[]; B: number[]; Y: number[] } {
  const windowSize = 5; // 5-sample moving average
  
  return {
    R: applyMovingAverage(ods.R, windowSize),
    G: applyMovingAverage(ods.G, windowSize),
    B: applyMovingAverage(ods.B, windowSize),
    Y: applyMovingAverage(ods.Y, windowSize)
  };
}

/**
 * Apply simple moving average to reduce noise
 */
function applyMovingAverage(signal: number[], windowSize: number): number[] {
  if (signal.length < windowSize) return signal;
  
  const smoothed: number[] = [];
  
  for (let i = 0; i < signal.length; i++) {
    const start = Math.max(0, i - Math.floor(windowSize / 2));
    const end = Math.min(signal.length, i + Math.ceil(windowSize / 2));
    const window = signal.slice(start, end);
    const avg = window.reduce((sum, val) => sum + val, 0) / window.length;
    smoothed.push(avg);
  }
  
  return smoothed;
}
