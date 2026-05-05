# TwinSphere Digital Twin

## Overview

TwinSphere is Forecura's personal health digital twin platform that creates a comprehensive, evolving model of each user's health state. It integrates data from VitalFusion, wearables, clinical records, and lifestyle factors to provide predictive insights and personalized recommendations.

---

## Core Concepts

### Digital Twin Model

A digital twin represents a user's:
- **Current State**: Real-time health metrics and biomarkers
- **Historical Patterns**: Longitudinal health trends
- **Predictive Models**: Future health trajectory forecasting
- **Intervention Simulations**: "What-if" scenario modeling

### Confidence Maturity Model (CMM)

```typescript
interface ConfidenceMaturity {
  level: 1 | 2 | 3 | 4 | 5;
  dataPoints: number;
  timeSpan: number; // days
  diversitySources: number;
  predictionAccuracy: number;
}

// CMM Levels:
// 1 - Initial: <10 data points, limited predictions
// 2 - Developing: 10-50 points, basic patterns identified
// 3 - Defined: 50-200 points, reliable short-term predictions
// 4 - Managed: 200-500 points, medium-term forecasting
// 5 - Optimizing: 500+ points, high-accuracy long-term modeling
```

---

## Architecture

```
┌─────────────────────────────────────────────────────────────────────┐
│                      DATA INGESTION LAYER                            │
├─────────────────────────────────────────────────────────────────────┤
│  VitalFusion │ Wearables │ Clinical Records │ Lifestyle │ Genomics  │
└───────┬──────┴─────┬─────┴────────┬─────────┴─────┬─────┴─────┬─────┘
        │            │              │               │           │
        └────────────┴──────────────┼───────────────┴───────────┘
                                    │
                                    ▼
┌─────────────────────────────────────────────────────────────────────┐
│                      TWINSPHERE ENGINE                               │
├─────────────────────────────────────────────────────────────────────┤
│  ┌─────────────┐  ┌─────────────┐  ┌─────────────┐                  │
│  │   Feature   │  │   Model     │  │  Prediction │                  │
│  │  Extraction │─▶│   Update    │─▶│   Engine    │                  │
│  └─────────────┘  └─────────────┘  └─────────────┘                  │
│                                                                      │
│  ┌─────────────┐  ┌─────────────┐  ┌─────────────┐                  │
│  │  Anomaly    │  │ Simulation  │  │  Insight    │                  │
│  │  Detection  │  │   Engine    │  │  Generator  │                  │
│  └─────────────┘  └─────────────┘  └─────────────┘                  │
└─────────────────────────────────────────────────────────────────────┘
```

---

## Implementation

### TwinSphere Service

```typescript
// src/services/twinsphere/twinsphereService.ts
export class TwinSphereService {
  /**
   * Update digital twin with new data
   */
  async updateTwin(userId: string, newData: HealthDataPoint): Promise<void> {
    // 1. Validate and preprocess data
    const validated = this.validateData(newData);
    
    // 2. Update feature vectors
    await this.updateFeatureVectors(userId, validated);
    
    // 3. Recalculate predictions
    await this.recalculatePredictions(userId);
    
    // 4. Check for anomalies
    const anomalies = await this.detectAnomalies(userId, validated);
    
    // 5. Update confidence maturity
    await this.updateCMM(userId);
    
    // 6. Generate insights if needed
    if (anomalies.length > 0 || this.shouldGenerateInsights(userId)) {
      await this.generateInsights(userId);
    }
  }
  
  /**
   * Get current twin state
   */
  async getTwinState(userId: string): Promise<TwinState> {
    const { data } = await supabase
      .from('twinsphere_states')
      .select('*')
      .eq('user_id', userId)
      .single();
    
    return {
      currentMetrics: data.current_metrics,
      predictions: data.predictions,
      riskScores: data.risk_scores,
      confidenceMaturity: data.cmm,
      lastUpdated: data.updated_at
    };
  }
  
  /**
   * Run intervention simulation
   */
  async simulateIntervention(
    userId: string,
    intervention: Intervention
  ): Promise<SimulationResult> {
    const currentState = await this.getTwinState(userId);
    
    // Apply intervention model
    const projectedState = this.applyInterventionModel(
      currentState,
      intervention
    );
    
    // Calculate impact
    const impact = this.calculateImpact(currentState, projectedState);
    
    return {
      projectedMetrics: projectedState.metrics,
      timeToImpact: projectedState.timeframe,
      confidenceLevel: projectedState.confidence,
      recommendations: this.generateRecommendations(impact)
    };
  }
}
```

### Prediction Engine

```typescript
// src/services/twinsphere/predictionEngine.ts
export class PredictionEngine {
  /**
   * Generate health predictions
   */
  async generatePredictions(userId: string): Promise<Predictions> {
    const historicalData = await this.getHistoricalData(userId);
    const cmm = await this.getCMM(userId);
    
    // Prediction horizons based on CMM level
    const horizons = this.getHorizonsForCMM(cmm.level);
    
    const predictions: Predictions = {};
    
    for (const metric of PREDICTABLE_METRICS) {
      predictions[metric] = await this.predictMetric(
        historicalData,
        metric,
        horizons
      );
    }
    
    return predictions;
  }
  
  private getHorizonsForCMM(level: number): number[] {
    switch (level) {
      case 1: return [1]; // 1 day
      case 2: return [1, 7]; // 1 day, 1 week
      case 3: return [1, 7, 30]; // 1 day, 1 week, 1 month
      case 4: return [1, 7, 30, 90]; // + 3 months
      case 5: return [1, 7, 30, 90, 365]; // + 1 year
      default: return [1];
    }
  }
}
```

---

## UI Components

### TwinSphere Dashboard

```typescript
// src/components/twinsphere/TwinSphereDashboard.tsx
const TwinSphereDashboard = () => {
  const { user } = useAuth();
  const { twinState, isLoading } = useTwinState(user?.id);
  
  return (
    <div className="space-y-6">
      {/* Confidence Maturity Indicator */}
      <CMMIndicator level={twinState?.confidenceMaturity?.level} />
      
      {/* Current Health State */}
      <Card>
        <CardHeader>
          <CardTitle>Your Health Twin</CardTitle>
        </CardHeader>
        <CardContent>
          <HealthMetricsGrid metrics={twinState?.currentMetrics} />
        </CardContent>
      </Card>
      
      {/* Predictions */}
      <Card>
        <CardHeader>
          <CardTitle>Health Predictions</CardTitle>
        </CardHeader>
        <CardContent>
          <PredictionTimeline predictions={twinState?.predictions} />
        </CardContent>
      </Card>
      
      {/* Risk Scores */}
      <Card>
        <CardHeader>
          <CardTitle>Risk Assessment</CardTitle>
        </CardHeader>
        <CardContent>
          <RiskScoreCards scores={twinState?.riskScores} />
        </CardContent>
      </Card>
      
      {/* Simulation */}
      <InterventionSimulator userId={user?.id} />
    </div>
  );
};
```

### Intervention Simulator

```typescript
// src/components/twinsphere/InterventionSimulator.tsx
const InterventionSimulator = ({ userId }: { userId: string }) => {
  const [intervention, setIntervention] = useState<Intervention | null>(null);
  const [simulation, setSimulation] = useState<SimulationResult | null>(null);
  
  const runSimulation = async () => {
    if (!intervention) return;
    
    const result = await twinsphereService.simulateIntervention(
      userId,
      intervention
    );
    setSimulation(result);
  };
  
  return (
    <Card>
      <CardHeader>
        <CardTitle>What-If Simulator</CardTitle>
        <CardDescription>
          See how lifestyle changes could impact your health
        </CardDescription>
      </CardHeader>
      <CardContent>
        <InterventionSelector
          value={intervention}
          onChange={setIntervention}
        />
        
        <Button onClick={runSimulation} disabled={!intervention}>
          Run Simulation
        </Button>
        
        {simulation && (
          <SimulationResults results={simulation} />
        )}
      </CardContent>
    </Card>
  );
};
```

---

## Edge Functions

### twinsphere-engine

Main TwinSphere processing engine.

```typescript
// supabase/functions/twinsphere-engine/index.ts
serve(async (req) => {
  const { userId, action, data } = await req.json();
  
  switch (action) {
    case 'update':
      return await updateTwin(userId, data);
    case 'predict':
      return await generatePredictions(userId);
    case 'simulate':
      return await runSimulation(userId, data.intervention);
    case 'insights':
      return await generateInsights(userId);
    default:
      return new Response('Unknown action', { status: 400 });
  }
});
```

### twinsphere-predictions

Generates health trajectory predictions.

### twinsphere-simulations

Runs intervention simulations.

---

## Database Schema

```sql
-- Twin state
CREATE TABLE public.twinsphere_states (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID UNIQUE REFERENCES profiles(id),
  
  -- Current state
  current_metrics JSONB,
  feature_vectors JSONB,
  
  -- Predictions
  predictions JSONB,
  prediction_confidence JSONB,
  
  -- Risk scores
  risk_scores JSONB,
  
  -- Confidence Maturity Model
  cmm JSONB, -- {level, dataPoints, timeSpan, diversitySources, accuracy}
  
  -- Metadata
  last_data_ingestion TIMESTAMPTZ,
  last_prediction_update TIMESTAMPTZ,
  model_version TEXT,
  
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- Historical data points
CREATE TABLE public.twinsphere_data_points (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES profiles(id),
  source TEXT, -- 'vitalfusion', 'wearable', 'clinical', 'lifestyle'
  data_type TEXT,
  value JSONB,
  timestamp TIMESTAMPTZ,
  confidence NUMERIC,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- Insights
CREATE TABLE public.twinsphere_insights (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES profiles(id),
  insight_type TEXT,
  title TEXT,
  description TEXT,
  severity TEXT, -- 'info', 'warning', 'critical'
  actionable BOOLEAN,
  recommendations JSONB,
  acknowledged BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ DEFAULT now()
);
```

---

## Routes

| Route | Component | Description |
|-------|-----------|-------------|
| `/ai/twinsphere` | TwinSpherePage | Main digital twin dashboard |
| `/ai/twinsphere-ctm` | TwinSphereCTMPage | Confidence Maturity tracking |

---

## Components

| Component | Path | Purpose |
|-----------|------|---------|
| `TwinSphereDashboard` | `src/components/twinsphere/TwinSphereDashboard.tsx` | Main dashboard |
| `CMMIndicator` | `src/components/twinsphere/CMMIndicator.tsx` | Maturity level display |
| `PredictionTimeline` | `src/components/twinsphere/PredictionTimeline.tsx` | Future predictions |
| `InterventionSimulator` | `src/components/twinsphere/InterventionSimulator.tsx` | What-if analysis |
| `RiskScoreCards` | `src/components/twinsphere/RiskScoreCards.tsx` | Risk visualization |

---

## Related Documentation

- [VitalFusion AI](./vitalfusion-ai.md)
- [Disease Progression](./disease-progression.md)
- [Wellbeing Score](./wellbeing-score.md)
