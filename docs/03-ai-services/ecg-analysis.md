# ECG Analysis

## Overview

The Forecura ECG Analysis module provides AI-powered interpretation of electrocardiogram data from multiple sources including uploaded images, live ECG feeds, and rPPG-derived cardiac signals.

---

## Capabilities

### Analysis Types
| Type | Input | Use Case |
|------|-------|----------|
| 12-Lead ECG | Image upload | Standard clinical ECG |
| Single-Lead | Wearable data | Continuous monitoring |
| rPPG-ECG Fusion | VitalFusion signals | Non-contact cardiac analysis |
| Live ECG | Real-time feed | Bedside monitoring |

### Detectable Conditions
| Condition | Detection Method | Confidence |
|-----------|-----------------|------------|
| Atrial Fibrillation | RR interval irregularity | High |
| Sinus Bradycardia | Rate analysis | High |
| Sinus Tachycardia | Rate analysis | High |
| PVC | QRS morphology | Medium |
| LBBB/RBBB | QRS width/morphology | Medium |
| ST Elevation | ST segment analysis | Medium |
| QT Prolongation | QT interval measurement | High |

---

## Architecture

```
┌─────────────┐    ┌─────────────┐    ┌─────────────┐
│   ECG       │───▶│   Signal    │───▶│   Feature   │
│   Input     │    │   Preprocessing │ │  Extraction │
└─────────────┘    └─────────────┘    └──────┬──────┘
                                              │
                                              ▼
┌─────────────┐    ┌─────────────┐    ┌─────────────┐
│   Report    │◀───│   Clinical  │◀───│   ML        │
│  Generation │    │Interpretation│   │  Analysis   │
└─────────────┘    └─────────────┘    └─────────────┘
```

---

## Implementation

### ECG Analysis Service

```typescript
// src/services/aiEcgService.ts
export const aiEcgService = {
  /**
   * Analyze ECG image
   */
  async analyzeECGImage(
    imageUrl: string,
    userId: string
  ): Promise<ECGAnalysisResult> {
    const { data, error } = await supabase.functions.invoke('ecg-ai-analysis', {
      body: {
        imageUrl,
        userId,
        analysisType: 'image'
      }
    });
    
    if (error) throw error;
    
    // Store results
    await this.storeAnalysis(userId, data);
    
    return data;
  },
  
  /**
   * Analyze rPPG-derived cardiac data
   */
  async analyzeRPPGCardiac(
    rppgData: RPPGCardiacData,
    userId: string
  ): Promise<ECGAnalysisResult> {
    const { data, error } = await supabase.functions.invoke('ecg-rppg-fusion', {
      body: {
        rppgData,
        userId
      }
    });
    
    return data;
  },
  
  /**
   * Store analysis result
   */
  async storeAnalysis(
    userId: string,
    result: ECGAnalysisResult
  ): Promise<void> {
    await supabase.from('ai_ecg_analyses').insert({
      user_id: userId,
      ecg_type: result.ecgType,
      ecg_data: result.rawData,
      heart_rate: result.heartRate,
      rhythm_classification: result.rhythm,
      pr_interval: result.intervals.pr,
      qrs_duration: result.intervals.qrs,
      qt_interval: result.intervals.qt,
      anomalies: result.anomalies,
      confidence_score: result.confidence,
      recommendations: result.recommendations,
      ai_model: result.modelVersion
    });
  }
};
```

### ECG Upload Component

```typescript
// src/components/ai-ecg/ECGUploader.tsx
const ECGUploader = () => {
  const { user } = useAuth();
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [result, setResult] = useState<ECGAnalysisResult | null>(null);
  
  const handleUpload = async (file: File) => {
    setIsAnalyzing(true);
    
    try {
      // Upload to storage
      const { data: uploadData } = await supabase.storage
        .from('ecg-images')
        .upload(`${user.id}/${Date.now()}.png`, file);
      
      const imageUrl = supabase.storage
        .from('ecg-images')
        .getPublicUrl(uploadData.path).data.publicUrl;
      
      // Analyze
      const analysisResult = await aiEcgService.analyzeECGImage(
        imageUrl,
        user.id
      );
      
      setResult(analysisResult);
    } finally {
      setIsAnalyzing(false);
    }
  };
  
  return (
    <div className="space-y-6">
      <Dropzone onDrop={handleUpload} accept={{ 'image/*': [] }}>
        {/* Dropzone UI */}
      </Dropzone>
      
      {isAnalyzing && <AnalysisProgress />}
      
      {result && <ECGResultsDisplay result={result} />}
    </div>
  );
};
```

### ECG Results Display

```typescript
// src/components/ai-ecg/ECGResultsDisplay.tsx
const ECGResultsDisplay = ({ result }: { result: ECGAnalysisResult }) => {
  return (
    <div className="space-y-6">
      {/* Rhythm Classification */}
      <Card>
        <CardHeader>
          <CardTitle>Rhythm Analysis</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex items-center gap-4">
            <Badge variant={getRhythmBadgeVariant(result.rhythm)}>
              {result.rhythm}
            </Badge>
            <span className="text-2xl font-bold">{result.heartRate} BPM</span>
          </div>
        </CardContent>
      </Card>
      
      {/* Intervals */}
      <Card>
        <CardHeader>
          <CardTitle>Interval Measurements</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-3 gap-4">
            <IntervalCard
              label="PR Interval"
              value={result.intervals.pr}
              unit="ms"
              normal={{ min: 120, max: 200 }}
            />
            <IntervalCard
              label="QRS Duration"
              value={result.intervals.qrs}
              unit="ms"
              normal={{ min: 80, max: 120 }}
            />
            <IntervalCard
              label="QT Interval"
              value={result.intervals.qt}
              unit="ms"
              normal={{ min: 350, max: 450 }}
            />
          </div>
        </CardContent>
      </Card>
      
      {/* Anomalies */}
      {result.anomalies?.length > 0 && (
        <Card className="border-destructive">
          <CardHeader>
            <CardTitle className="text-destructive">Findings</CardTitle>
          </CardHeader>
          <CardContent>
            <ul className="space-y-2">
              {result.anomalies.map((anomaly, i) => (
                <li key={i} className="flex items-start gap-2">
                  <AlertCircle className="h-5 w-5 text-destructive shrink-0" />
                  <div>
                    <p className="font-medium">{anomaly.name}</p>
                    <p className="text-sm text-muted-foreground">
                      {anomaly.description}
                    </p>
                  </div>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      )}
      
      {/* Recommendations */}
      <Card>
        <CardHeader>
          <CardTitle>Recommendations</CardTitle>
        </CardHeader>
        <CardContent>
          <ul className="space-y-2">
            {result.recommendations.map((rec, i) => (
              <li key={i} className="flex items-center gap-2">
                <CheckCircle className="h-4 w-4 text-primary" />
                {rec}
              </li>
            ))}
          </ul>
        </CardContent>
      </Card>
      
      {/* Confidence */}
      <ConfidenceIndicator score={result.confidence} />
    </div>
  );
};
```

---

## Edge Functions

### ecg-ai-analysis

Main ECG analysis engine.

```typescript
// supabase/functions/ecg-ai-analysis/index.ts
serve(async (req) => {
  const { imageUrl, userId, analysisType } = await req.json();
  
  // 1. Image preprocessing
  const processedImage = await preprocessECGImage(imageUrl);
  
  // 2. Lead extraction
  const leads = await extractLeads(processedImage);
  
  // 3. Signal analysis
  const signals = analyzeSignals(leads);
  
  // 4. Feature extraction
  const features = extractFeatures(signals);
  
  // 5. ML classification
  const classification = await classifyECG(features);
  
  // 6. Generate clinical interpretation
  const interpretation = generateInterpretation(classification);
  
  return new Response(JSON.stringify({
    ecgType: analysisType,
    heartRate: signals.heartRate,
    rhythm: classification.rhythm,
    intervals: signals.intervals,
    anomalies: classification.anomalies,
    confidence: classification.confidence,
    recommendations: interpretation.recommendations,
    modelVersion: 'ecg-v2.1'
  }));
});
```

### ecg-rppg-fusion

Fuses rPPG signals with ECG analysis.

### agentic-ecg-orchestrator

Multi-agent ECG analysis workflow.

---

## Database Schema

```sql
CREATE TABLE public.ai_ecg_analyses (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES profiles(id),
  
  -- ECG metadata
  ecg_type TEXT, -- '12-lead', 'single-lead', 'rppg-derived'
  ecg_data JSONB,
  image_url TEXT,
  
  -- Analysis results
  heart_rate INTEGER,
  rhythm_classification TEXT,
  pr_interval NUMERIC,
  qrs_duration NUMERIC,
  qt_interval NUMERIC,
  anomalies JSONB,
  
  -- AI metadata
  ai_model TEXT,
  confidence_score NUMERIC,
  recommendations TEXT[],
  detailed_analysis TEXT,
  feature_importance JSONB,
  
  -- Advanced metrics
  advanced_cardiac_metrics JSONB,
  signal_processing_results JSONB,
  
  created_at TIMESTAMPTZ DEFAULT now()
);

-- Agentic ECG workflows
CREATE TABLE public.agentic_ecg_workflows (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES profiles(id),
  ecg_analysis_id UUID REFERENCES ai_ecg_analyses(id),
  workflow_name TEXT,
  workflow_status TEXT,
  workflow_metadata JSONB,
  signal_quality_score NUMERIC,
  escalation_triggered BOOLEAN,
  escalation_reason TEXT,
  completed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT now()
);
```

---

## Routes

| Route | Component | Description |
|-------|-----------|-------------|
| `/ai/ecg` | AIECGPage | ECG analysis dashboard |
| `/ai/ecg/upload` | ECGUploadPage | Image upload |
| `/ai/ecg/live` | ECGLivePage | Live ECG monitoring |

---

## Components

| Component | Path | Purpose |
|-----------|------|---------|
| `ECGUploader` | `src/components/ai-ecg/ECGUploader.tsx` | Image upload |
| `ECGResultsDisplay` | `src/components/ai-ecg/ECGResultsDisplay.tsx` | Results view |
| `ECGWaveformViewer` | `src/components/ai-ecg/ECGWaveformViewer.tsx` | Signal display |
| `LiveECGMonitor` | `src/components/ai-ecg/LiveECGMonitor.tsx` | Real-time view |

---

## Related Documentation

- [VitalFusion AI](./vitalfusion-ai.md)
- [Cardio Bio Age](./cardio-bio-age.md)
- [Provider Modules - Patient Monitoring](../05-provider-modules/patient-monitoring.md)
