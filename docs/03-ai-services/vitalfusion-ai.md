# VitalFusion AI

## Overview

VitalFusion is Forecura's flagship AI engine that estimates vital signs and biomarkers from facial video using remote photoplethysmography (rPPG). It provides non-invasive health monitoring through smartphone cameras.

---

## Capabilities

### Vital Signs
| Measurement | Method | Accuracy Target |
|-------------|--------|-----------------|
| Heart Rate | rPPG peak detection | ±3 BPM |
| Heart Rate Variability | RR interval analysis | ±5ms RMSSD |
| Blood Pressure | PTT estimation | ±8 mmHg |
| SpO2 | Ratio of ratios | ±2% |
| Respiratory Rate | Frequency analysis | ±2 breaths/min |

### Biomarkers
| Biomarker | Method | Clinical Use |
|-----------|--------|--------------|
| Blood Glucose | Spectral analysis | Diabetes monitoring |
| HbA1c | Longitudinal glucose patterns | Glycemic control |
| Hemoglobin | Pallor detection | Anemia screening |
| Total Cholesterol | Lipid signature | Cardiovascular risk |
| Bilirubin | Skin yellowness | Liver function |

### Cognitive Metrics
| Metric | Source | Purpose |
|--------|--------|---------|
| Attention | Eye tracking, blink patterns | Focus assessment |
| Fatigue | Facial cues, HRV | Alertness monitoring |
| Mood | Facial expression analysis | Mental wellness |
| Alertness | Pupil dynamics, response time | Cognitive state |

---

## Architecture

```
┌─────────────┐    ┌─────────────┐    ┌─────────────┐    ┌─────────────┐
│   Camera    │───▶│   Face      │───▶│   ROI       │───▶│   rPPG      │
│   Input     │    │  Detection  │    │ Extraction  │    │  Signals    │
└─────────────┘    └─────────────┘    └─────────────┘    └──────┬──────┘
                                                                 │
                                                                 ▼
┌─────────────┐    ┌─────────────┐    ┌─────────────┐    ┌─────────────┐
│   Results   │◀───│   ABSE      │◀───│   Biomarker │◀───│    VFSE     │
│   Display   │    │ Stabilizer  │    │  Estimation │    │  (Signal    │
│             │    │             │    │             │    │Enhancement) │
└─────────────┘    └─────────────┘    └─────────────┘    └─────────────┘
```

---

## v2 Database Schema

The VitalFusion v2 schema consolidates all legacy tables into three core tables:

```sql
-- Core scan metadata table
CREATE TABLE public.vitalfusion_v2_scans (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL,
  scan_timestamp TIMESTAMPTZ DEFAULT now(),
  signal_quality_score NUMERIC,
  convergence_status TEXT DEFAULT 'pending',
  processing_metadata JSONB,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- Individual metric outputs with gating
CREATE TABLE public.vitalfusion_v2_outputs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  scan_id UUID REFERENCES vitalfusion_v2_scans(id) ON DELETE CASCADE,
  metric_type TEXT NOT NULL,
  value NUMERIC,
  confidence_score NUMERIC,
  display_eligibility TEXT DEFAULT 'hide', -- 'hide', 'trend_only', 'numeric'
  metadata JSONB,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- Unified calibration anchors (replaces all legacy baseline tables)
CREATE TABLE public.vitalfusion_v2_calibration (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL,
  source TEXT NOT NULL, -- 'clinical', 'device', 'finger_ppg', 'passive', 'vbse_baseline', 'abse_baseline', 'abse_device', 'profile'
  anchor_data JSONB NOT NULL,
  confidence_score NUMERIC,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT now(),
  UNIQUE(user_id, source)
);
```

### Migration from Legacy Tables

| Legacy Table | v2 Replacement |
|--------------|----------------|
| `vitalfusion_results` | `vitalfusion_v2_scans` + `vitalfusion_v2_outputs` |
| `vitalfusion_user_profiles` | `vitalfusion_v2_calibration` (source='profile') |
| `vitalfusion_ml_calibrations` | `vitalfusion_v2_calibration` (source='ml_calibration') |
| `abse_personal_baselines` | `vitalfusion_v2_calibration` (source='abse_baseline') |
| `abse_device_calibration_profiles` | `vitalfusion_v2_calibration` (source='abse_device') |
| `abse_temporal_filters` | In-memory ephemeral state |
| `abse_environment_scores` | In-memory ephemeral state |
| `abse_coherence_rules` | In-memory static rules |
| `abse_stabilized_readings` | `vitalfusion_v2_outputs` |
| `vbse_user_vital_baselines` | `vitalfusion_v2_calibration` (source='vbse_baseline') |
| `vbse_temporal_filters` | In-memory ephemeral state |
| `vbse_stabilized_vitals` | `vitalfusion_v2_outputs` |
| `vbse_coherence_rules` | In-memory static rules |

---

## Key Components

### Signal Processing Pipeline

```typescript
// src/services/vitalfusion/signalProcessing.ts
interface SignalPipeline {
  // Raw signal extraction
  extractRawSignals(frames: VideoFrame[]): RawSignals;
  
  // Signal quality assessment
  calculateSQI(signals: RawSignals): SignalQualityIndex;
  
  // Noise reduction
  applyBandpassFilter(signal: number[], fs: number): number[];
  
  // Peak detection
  detectPeaks(signal: number[]): PeakData;
}
```

### VFSE (VitalFusion Signal Enhancement)

```typescript
// src/services/vitalfusion/vfse/vfseEngine.ts
export class VFSEEngine {
  async enhanceSignals(input: VFSEInput): Promise<VFSEOutput> {
    const denoised = await this.removeMotionArtifacts(input.signals);
    const filtered = this.applyAdaptiveFilter(denoised, input.environmentScore);
    const fused = this.fuseChannels(filtered);
    
    return {
      enhancedSignals: fused,
      qualityScore: this.calculateQuality(fused),
      enhancementFactors: this.getEnhancementMetrics()
    };
  }
}
```

### ABSE (Adaptive Biomarker Stabilization Engine)

```typescript
// supabase/functions/abse-stabilize-biomarkers/index.ts
// v2: Uses vitalfusion_v2_calibration and vitalfusion_v2_outputs
// Temporal filters and environment scores are ephemeral (in-memory)
// Coherence rules are static/in-memory
```

---

## Edge Functions

### vitalfusion-fusion-engine
Main processing engine for VitalFusion analysis. Stores results in `vitalfusion_v2_scans` and `vitalfusion_v2_outputs`.

### vbse-stabilize-vitals
Vital sign stabilization using Kalman filters and EMA smoothing. Baselines stored in `vitalfusion_v2_calibration` with `source='vbse_baseline'`.

### abse-stabilize-biomarkers
Biomarker stabilization with device calibration and personal baselines. All state stored in `vitalfusion_v2_calibration` and outputs in `vitalfusion_v2_outputs`.

---

## Usage

### Basic Scan

```typescript
const VitalFusionScanner = () => {
  const { user } = useAuth();
  
  const startScan = async () => {
    const stream = await navigator.mediaDevices.getUserMedia({
      video: { facingMode: 'user', width: 640, height: 480 }
    });
    
    const frames = await collectFrames(stream, SCAN_DURATION);
    const rawResults = await vitalFusionEngine.process(frames);
    const stabilized = await abseEngine.stabilize(rawResults, user.id);
    
    // Results stored in vitalfusion_v2_scans + vitalfusion_v2_outputs
    await vitalFusionStorage.saveResult(user.id, stabilized);
  };
};
```

### Accessing Results (v2)

```typescript
export const useVitalFusionHistory = (userId: string, limit: number = 30) => {
  const [history, setHistory] = useState([]);
  
  useEffect(() => {
    const loadHistory = async () => {
      // v2: Query from vitalfusion_v2_scans with outputs
      const { data } = await supabase
        .from('vitalfusion_v2_scans')
        .select(`*, vitalfusion_v2_outputs(*)`)
        .eq('user_id', userId)
        .order('scan_timestamp', { ascending: false })
        .limit(limit);
        
      setHistory(data || []);
    };
    
    loadHistory();
  }, [userId, limit]);
  
  return { history };
};
```

---

## Circadian Integration

VitalFusion adjusts estimates based on time-of-day physiological patterns.

```typescript
export const getCircadianAdjustments = (timestamp: Date, timezone: string) => {
  const hour = getLocalHour(timestamp, timezone);
  
  return {
    cortisolFactor: getCortisolPattern(hour),
    glucoseAdjustment: getGlucoseTimeAdjustment(hour),
    hrvBaseline: getHRVTimeBaseline(hour),
    bpAdjustment: getBPCircadianFactor(hour)
  };
};
```

---

## Components

| Component | Path | Purpose |
|-----------|------|---------|
| `VitalFusionScanner` | `src/components/vitalfusion/VitalFusionScanner.tsx` | Main scanner UI |
| `ScanProgress` | `src/components/vitalfusion/ScanProgress.tsx` | Progress indicator |
| `ResultsDisplay` | `src/components/vitalfusion/ResultsDisplay.tsx` | Results visualization |
| `BiomarkerCard` | `src/components/biomarkers/BiomarkerCard.tsx` | Individual biomarker |
| `TrendChart` | `src/components/vitalfusion/TrendChart.tsx` | Historical trends |

---

## Routes

| Route | Component | Description |
|-------|-----------|-------------|
| `/ai/vitalfusion` | VitalFusionPage | Standard scanner |
| `/ai/vitalfusion-prod` | VitalFusionProdPage | Production scanner |

---

## Related Documentation

- [ABSE Documentation](./abse-stabilization.md)
- [TwinSphere Digital Twin](./twinsphere-digital-twin.md)
- [Biomarkers Reference](./biomarkers-reference.md)
