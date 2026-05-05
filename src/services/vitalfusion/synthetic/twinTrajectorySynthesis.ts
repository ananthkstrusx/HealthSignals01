/**
 * Forecura VitalLynx - Module 6: Digital Twin Trajectory Synthesis
 * Generates longitudinal synthetic timelines with physiological constraints
 */

import { 
  TwinTrajectoryConfig, 
  SyntheticTwinTrajectory, 
  TwinTrajectoryPoint 
} from './types';

const DEFAULT_CONFIG: TwinTrajectoryConfig = {
  timelineLength: 30, // days
  samplesPerDay: 3,
  physiologicalDeltaConstraints: {
    maxHRChangePerDay: 10,    // bpm
    maxHRVChangePerDay: 15,   // ms
    maxBPChangePerDay: 8,     // mmHg
  },
  baselineAnchoring: true,
  trendStabilization: true,
};

// Physiological baseline ranges
const BASELINE_RANGES = {
  hr: { min: 55, max: 85 },
  hrv: { min: 25, max: 65 },
  systolic: { min: 110, max: 135 },
  diastolic: { min: 70, max: 85 },
};

export class TwinTrajectorySynthesizer {
  private config: TwinTrajectoryConfig;

  constructor(config: Partial<TwinTrajectoryConfig> = {}) {
    this.config = { ...DEFAULT_CONFIG, ...config };
  }

  generate(trendDirection?: 'improving' | 'stable' | 'declining'): SyntheticTwinTrajectory {
    const trend = trendDirection || this.selectRandomTrend();
    const baseline = this.generateBaseline();
    const timeline = this.generateTimeline(baseline, trend);
    
    return {
      id: crypto.randomUUID(),
      timeline,
      baselineAnchor: baseline,
      trendDirection: trend,
      physiologicalConstraintsEnforced: true,
      generatedAt: new Date().toISOString(),
    };
  }

  private selectRandomTrend(): 'improving' | 'stable' | 'declining' {
    const rand = Math.random();
    if (rand < 0.3) return 'improving';
    if (rand < 0.8) return 'stable';
    return 'declining';
  }

  private generateBaseline(): {
    hr: number;
    hrv: number;
    bp: { systolic: number; diastolic: number };
  } {
    return {
      hr: this.randomInRange(BASELINE_RANGES.hr.min, BASELINE_RANGES.hr.max),
      hrv: this.randomInRange(BASELINE_RANGES.hrv.min, BASELINE_RANGES.hrv.max),
      bp: {
        systolic: this.randomInRange(BASELINE_RANGES.systolic.min, BASELINE_RANGES.systolic.max),
        diastolic: this.randomInRange(BASELINE_RANGES.diastolic.min, BASELINE_RANGES.diastolic.max),
      },
    };
  }

  private generateTimeline(
    baseline: { hr: number; hrv: number; bp: { systolic: number; diastolic: number } },
    trend: 'improving' | 'stable' | 'declining'
  ): TwinTrajectoryPoint[] {
    const points: TwinTrajectoryPoint[] = [];
    const { timelineLength, samplesPerDay, physiologicalDeltaConstraints } = this.config;
    const totalSamples = timelineLength * samplesPerDay;
    
    // Trend factors (per day)
    const trendFactors = this.getTrendFactors(trend);
    
    let currentValues = { ...baseline };
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - timelineLength);
    
    for (let i = 0; i < totalSamples; i++) {
      const dayIndex = Math.floor(i / samplesPerDay);
      const sampleDate = new Date(startDate);
      sampleDate.setDate(sampleDate.getDate() + dayIndex);
      sampleDate.setHours(8 + (i % samplesPerDay) * 6); // 8am, 2pm, 8pm
      
      // Calculate constrained deltas
      const deltas = this.calculateConstrainedDeltas(
        currentValues,
        trendFactors,
        physiologicalDeltaConstraints,
        dayIndex
      );
      
      // Apply deltas
      const newValues = {
        hr: currentValues.hr + deltas.hr,
        hrv: currentValues.hrv + deltas.hrv,
        bp: {
          systolic: currentValues.bp.systolic + deltas.systolic,
          diastolic: currentValues.bp.diastolic + deltas.diastolic,
        },
      };
      
      // Enforce physiological bounds
      const boundedValues = this.enforceBounds(newValues);
      const withinConstraints = this.validateConstraints(currentValues, boundedValues);
      
      points.push({
        dayIndex,
        timestamp: sampleDate.toISOString(),
        values: boundedValues,
        deltaFromPrevious: {
          hr: boundedValues.hr - currentValues.hr,
          hrv: boundedValues.hrv - currentValues.hrv,
          bp: {
            systolic: boundedValues.bp.systolic - currentValues.bp.systolic,
            diastolic: boundedValues.bp.diastolic - currentValues.bp.diastolic,
          },
        },
        withinConstraints,
      });
      
      currentValues = boundedValues;
    }
    
    return points;
  }

  private getTrendFactors(trend: 'improving' | 'stable' | 'declining'): {
    hr: number;
    hrv: number;
    systolic: number;
    diastolic: number;
  } {
    switch (trend) {
      case 'improving':
        return {
          hr: -0.1,      // HR decreasing (good)
          hrv: 0.2,      // HRV increasing (good)
          systolic: -0.15,
          diastolic: -0.1,
        };
      case 'declining':
        return {
          hr: 0.15,
          hrv: -0.2,
          systolic: 0.2,
          diastolic: 0.15,
        };
      default: // stable
        return {
          hr: 0,
          hrv: 0,
          systolic: 0,
          diastolic: 0,
        };
    }
  }

  private calculateConstrainedDeltas(
    current: { hr: number; hrv: number; bp: { systolic: number; diastolic: number } },
    trendFactors: { hr: number; hrv: number; systolic: number; diastolic: number },
    constraints: { maxHRChangePerDay: number; maxHRVChangePerDay: number; maxBPChangePerDay: number },
    dayIndex: number
  ): { hr: number; hrv: number; systolic: number; diastolic: number } {
    // Add randomness while respecting constraints
    const noise = 0.3;
    const perSample = 1 / this.config.samplesPerDay;
    
    const hrDelta = (trendFactors.hr + (Math.random() - 0.5) * noise) * perSample;
    const hrvDelta = (trendFactors.hrv + (Math.random() - 0.5) * noise) * perSample;
    const sysDelta = (trendFactors.systolic + (Math.random() - 0.5) * noise) * perSample;
    const diaDelta = (trendFactors.diastolic + (Math.random() - 0.5) * noise * 0.7) * perSample;
    
    // Constrain deltas
    return {
      hr: Math.max(-constraints.maxHRChangePerDay * perSample,
           Math.min(constraints.maxHRChangePerDay * perSample, hrDelta)),
      hrv: Math.max(-constraints.maxHRVChangePerDay * perSample,
           Math.min(constraints.maxHRVChangePerDay * perSample, hrvDelta)),
      systolic: Math.max(-constraints.maxBPChangePerDay * perSample,
                Math.min(constraints.maxBPChangePerDay * perSample, sysDelta)),
      diastolic: Math.max(-constraints.maxBPChangePerDay * 0.7 * perSample,
                 Math.min(constraints.maxBPChangePerDay * 0.7 * perSample, diaDelta)),
    };
  }

  private enforceBounds(values: {
    hr: number;
    hrv: number;
    bp: { systolic: number; diastolic: number };
  }): typeof values {
    return {
      hr: Math.max(40, Math.min(120, values.hr)),
      hrv: Math.max(10, Math.min(100, values.hrv)),
      bp: {
        systolic: Math.max(90, Math.min(180, values.bp.systolic)),
        diastolic: Math.max(60, Math.min(110, values.bp.diastolic)),
      },
    };
  }

  private validateConstraints(
    previous: { hr: number; hrv: number; bp: { systolic: number; diastolic: number } },
    current: { hr: number; hrv: number; bp: { systolic: number; diastolic: number } }
  ): boolean {
    const { physiologicalDeltaConstraints } = this.config;
    const perSample = 1 / this.config.samplesPerDay;
    
    const hrOk = Math.abs(current.hr - previous.hr) <= physiologicalDeltaConstraints.maxHRChangePerDay * perSample;
    const hrvOk = Math.abs(current.hrv - previous.hrv) <= physiologicalDeltaConstraints.maxHRVChangePerDay * perSample;
    const bpOk = Math.abs(current.bp.systolic - previous.bp.systolic) <= physiologicalDeltaConstraints.maxBPChangePerDay * perSample;
    
    return hrOk && hrvOk && bpOk;
  }

  private randomInRange(min: number, max: number): number {
    return min + Math.random() * (max - min);
  }

  generateBatch(count: number): SyntheticTwinTrajectory[] {
    return Array.from({ length: count }, () => this.generate());
  }

  calculateStabilityMetrics(trajectory: SyntheticTwinTrajectory): {
    overallStability: number;
    constraintCompliance: number;
    trendConsistency: number;
  } {
    const { timeline } = trajectory;
    
    const constraintCompliance = timeline.filter(p => p.withinConstraints).length / timeline.length;
    
    // Calculate variance of deltas
    const hrDeltas = timeline.map(p => Math.abs(p.deltaFromPrevious.hr));
    const avgHrDelta = hrDeltas.reduce((a, b) => a + b, 0) / hrDeltas.length;
    const hrStability = 1 / (1 + avgHrDelta);
    
    const hrvDeltas = timeline.map(p => Math.abs(p.deltaFromPrevious.hrv));
    const avgHrvDelta = hrvDeltas.reduce((a, b) => a + b, 0) / hrvDeltas.length;
    const hrvStability = 1 / (1 + avgHrvDelta / 10);
    
    return {
      overallStability: (hrStability + hrvStability) / 2,
      constraintCompliance,
      trendConsistency: constraintCompliance * 0.8 + hrStability * 0.2,
    };
  }
}

export const twinTrajectorySynthesizer = new TwinTrajectorySynthesizer();
