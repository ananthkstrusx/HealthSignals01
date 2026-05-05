# Heart Rate Calibration System - Implementation Guide

## Overview

This document describes the production-ready heart rate calibration system implemented across VitalFusion AI and Advanced AI Services.

## Architecture

### Core Components

1. **HR Calibration Service** (`src/services/vitalfusion/hrCalibration.ts`)
   - Production correction formula with VPQ/LQI integration
   - EMA smoothing with SQI-aware alpha
   - Confidence gating for low-quality signals
   - Session state management

2. **Advanced HR Calculation** (`src/components/biomarkers/advanced/rppgHRCalculation.ts`)
   - Updated to use calibration system
   - Integrates VPQ and LQI calculation
   - Passes previous HR for EMA smoothing

3. **Forecura Integrity Framework** (`src/utils/forecuraIntegrityFramework.ts`)
   - Updated HR derivation with calibration support
   - Maintains backward compatibility

4. **Display Component** (`src/components/vitalfusion/HRCalibrationDisplay.tsx`)
   - Visual feedback on calibration quality
   - VPQ/LQI indicators
   - Quality recommendations

## Correction Formula

```
HR_corr = clamp(
  α·HR_p + β + γ_M·(1 - VPQ) + γ_L·(LQI - 0.8) + γ_f·(30 - fps)/30 + γ_a·(Age-45)/50,
  30, 240
)
```

### Default Parameters (Conservative)

- α = 1.02 (multiplicative scale)
- β = 6.0 (additive offset, corrects ~7-10 bpm underestimation)
- γ_M = 8.0 (motion/VPQ correction)
- γ_L = -3.5 (lighting correction)
- γ_f = 6.0 (FPS correction)
- γ_a = 0.6 (age correction)

### Key Features

1. **VPQ (Vascular Pulse Quality)**
   - Measures: SNR, pulse amplitude, periodicity
   - Range: 0-1 (0=poor, 1=excellent)
   - Components: 40% SNR, 35% amplitude, 25% periodicity

2. **LQI (Lighting Quality Index)**
   - Measures: illumination uniformity, brightness, stability
   - Range: 0-1 (0=poor, 1=excellent)
   - Components: 40% uniformity, 35% brightness, 25% stability

3. **EMA Smoothing**
   - Formula: HR[t] = α_ema·HR_corr[t] + (1-α_ema)·HR[t-1]
   - α_ema = 0.45 × max(0.25, VPQ)
   - Quality-aware: reduces smoothing when signal is poor

4. **Confidence Gating**
   - LOW: VPQ < 0.35 or LQI < 0.3
   - OK: Medium quality
   - HIGH: VPQ ≥ 0.6 and LQI ≥ 0.6
   - Low confidence limits change to ±6 bpm per scan

## Usage Examples

### Basic Usage

```typescript
import { correctHeartRate, calculateVPQ, calculateLQI } from '@/services/vitalfusion/hrCalibration';

// Calculate signal qualities
const vpq = calculateVPQ(rppgWaveform, fps);
const lqi = calculateLQI(illuminationHistogram, brightness, stability);

// Apply calibration
const result = correctHeartRate(
  rawHR,
  previousHR,
  { VPQ: vpq, LQI: lqi, fps: 30, Age: 45 }
);

console.log(`Raw HR: ${result.hr_raw}`);
console.log(`Calibrated HR: ${result.hr_smoothed}`);
console.log(`Confidence: ${result.confidence}`);
```

### Session Management

```typescript
import { HRCalibrationSession } from '@/services/vitalfusion/hrCalibration';

const session = new HRCalibrationSession();

// Process multiple scans
for (const scan of scans) {
  const result = session.process(scan.rawHR, scan.features);
  console.log(`HR: ${result.hr_smoothed}, Confidence: ${result.confidence}`);
}

// Get statistics
const stats = session.getStatistics();
console.log(`Mean HR: ${stats.mean}, StdDev: ${stats.stdDev}`);
```

### Updating Parameters (Cohort Tuning)

```typescript
// After collecting ECG/chest-strap validation data
const session = new HRCalibrationSession({
  alpha: 1.03,  // Tuned from cohort data
  beta: 5.5,    // Reduced offset
  gamma_M: 7.5  // Adjusted motion correction
});
```

## Integration Points

### VitalFusion AI Page
- Located at: `src/pages/VitalFusionAI.tsx`
- Integrates calibration display in results
- Shows VPQ/LQI indicators

### Advanced AI Services
- Located at: Various components in `src/components/ai-cardiovascular/`
- Uses calibrated HR for all calculations
- Maintains calibration history

### Forecura Senior Care Hub
- Located at: `src/pages/ForecuraSeniorCareHub.tsx`
- Elderly-specific calibration parameters
- Enhanced monitoring for low-confidence readings

## Validation Targets

### Short-term
- Mean bias across test set ≤ 3 bpm
- Confidence distribution: 70% OK or HIGH

### Production
- MAE (Mean Absolute Error) ≤ 3 bpm
- Relative RMSE < 10% for HR
- Fairness: delta ≤ 2 bpm across Fitzpatrick bins

## Quality Thresholds

### VPQ Thresholds
- Low: < 0.35
- OK: 0.35 - 0.6
- High: ≥ 0.6

### LQI Thresholds
- Low: < 0.3
- OK: 0.3 - 0.6
- High: ≥ 0.6

### Confidence Determination
- LOW: VPQ < 0.35 OR LQI < 0.3
- HIGH: VPQ ≥ 0.6 AND LQI ≥ 0.6
- OK: Otherwise

## Monitoring & Alerting

### Key Metrics to Track
1. Mean HR bias per day/week
2. VPQ distribution (% low/ok/high)
3. LQI distribution
4. Confidence distribution
5. Correction magnitude distribution

### Alert Conditions
- Mean bias > 5 bpm for 24h
- > 30% LOW confidence readings in 24h
- VPQ or LQI consistently < 0.4

## Troubleshooting

### HR Still Low by 7-10 bpm
1. Check VPQ and LQI distributions
2. Verify FPS is correctly detected
3. Review illumination histogram data
4. Consider increasing β parameter

### High Variability Between Scans
1. Check EMA alpha value (may need reduction)
2. Review motion artifacts in video
3. Verify stable lighting conditions
4. Consider longer smoothing window

### Confidence Always LOW
1. Check camera quality and settings
2. Verify face detection stability
3. Review lighting conditions
3. Ensure adequate scan duration

## Future Enhancements

### Cohort-Based Tuning (VF-HR-006)
- Collect N≥300 paired ECG-VitalFusion samples
- Fit α, β, γ parameters using regression
- Version and deploy coefficient updates
- A/B test new parameters

### Advanced Features
- Demographic-specific parameter sets
- Time-of-day calibration adjustments
- Adaptive parameter learning per user
- Motion artifact compensation

### Clinical Validation
- Multi-center validation study
- Diverse population sampling
- Device comparison study
- Longitudinal accuracy tracking

## Engineering Tickets

Created and tracked in VF-HR-CAL-2025 epic:

1. ✅ VF-HR-001: Hotfix - Display Safety & Dampening
2. ✅ VF-HR-002: HR Calibration Layer
3. ✅ VF-HR-003: rPPG Signal Quality (VPQ) & LQI
4. ⏳ VF-HR-004: Peak Detection & fps handling
5. ✅ VF-HR-005: EMA Smoothing Layer
6. ⏳ VF-HR-006: Cohort Coefficient Estimator
7. ⏳ VF-HR-007: Monitoring & Alerting
8. ⏳ VF-HR-008: Unit & Integration Tests
9. ⏳ VF-HR-009: Clinical Validation Plan

## References

- Specification: User-provided HR calibration requirements
- VPQ Research: rPPG signal quality metrics literature
- LQI Standards: Photoplethysmography lighting guidelines
- EMA Implementation: Time-series smoothing best practices

## Support

For questions or issues:
- Technical Lead: asubramanian@trustr.ai
- Clinical Validation: Contact via platform
- Feature Requests: Create GitHub issue with [HR-CAL] prefix
