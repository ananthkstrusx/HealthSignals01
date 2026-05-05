import { Eye, BarChart3, GitBranch, FileText, Info } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { TwinSphereSectionPreamble } from "./TwinSphereSectionPreamble";

interface ExplainabilityPanelProps {
  patientId: string;
}

interface FeatureAttribution {
  feature: string;
  importance: number;
  direction: 'positive' | 'negative';
  category: string;
}

export function ExplainabilityPanel({ patientId }: ExplainabilityPanelProps) {
  // Feature attributions - would come from SHAP values
  const featureAttributions: FeatureAttribution[] = [
    { feature: 'Resting Heart Rate', importance: 0.28, direction: 'positive', category: 'Vitals' },
    { feature: 'HRV (RMSSD)', importance: 0.22, direction: 'negative', category: 'Vitals' },
    { feature: 'Sleep Quality Score', importance: 0.18, direction: 'positive', category: 'Behavioral' },
    { feature: 'Activity Level', importance: 0.15, direction: 'positive', category: 'Behavioral' },
    { feature: 'Blood Pressure Trend', importance: 0.10, direction: 'negative', category: 'Vitals' },
    { feature: 'Age', importance: 0.07, direction: 'positive', category: 'Demographics' }
  ];

  // Provenance chain
  const provenanceChain = [
    { step: 'Data Ingestion', source: 'VitalFusion AI', timestamp: '10:32:15', version: 'v2.1.0' },
    { step: 'Feature Extraction', source: 'Feature Store', timestamp: '10:32:16', version: 'v1.5.2' },
    { step: 'Model Inference', source: 'TFT Ensemble', timestamp: '10:32:17', version: 'v1.0.0' },
    { step: 'Adjudication', source: 'LightGBM Stacker', timestamp: '10:32:17', version: 'v1.2.0' },
    { step: 'Explanation', source: 'Llama 3.2', timestamp: '10:32:18', version: '8B' }
  ];

  // Attention weights visualization (simplified)
  const attentionWeights = [
    { timeStep: '-60m', weight: 0.05 },
    { timeStep: '-45m', weight: 0.08 },
    { timeStep: '-30m', weight: 0.15 },
    { timeStep: '-15m', weight: 0.32 },
    { timeStep: 'Now', weight: 0.40 }
  ];

  const llmExplanation = {
    summary: "Your cardiac health indicators suggest a stable trajectory with minor improvements expected. The primary drivers are your consistent activity patterns and improving sleep quality over the past week.",
    keyPoints: [
      "Heart rate variability shows positive trend, indicating good autonomic balance",
      "Recent exercise sessions correlate with improved cardiovascular metrics",
      "Blood pressure remains within optimal range with minimal variability"
    ],
    confidence: 0.85,
    modelUsed: "Llama 3.2 (8B)"
  };

  return (
    <div className="space-y-4 sm:space-y-6">
      <TwinSphereSectionPreamble
        title="Explainability — Transparency & Provenance"
        description="Explainability provides transparency into how predictions and recommendations are generated. View SHAP-like feature attributions, attention weights, and full provenance tracking for regulatory compliance and clinical trust."
        details="Feature Importance shows which inputs most influenced the prediction (positive = increases prediction, negative = decreases). Attention Maps reveal which time periods the model focused on. Provenance tracks the complete data flow from ingestion to final output, essential for audit trails and regulatory compliance."
        icon={<Eye className="h-4 w-4 sm:h-5 sm:w-5 text-primary" />}
      />

      {/* Feature Attribution */}
      <Card>
        <CardHeader className="pb-2 sm:pb-4">
          <CardTitle className="text-base sm:text-lg flex items-center gap-2">
            <BarChart3 className="h-4 w-4 sm:h-5 sm:w-5 text-primary" />
            Feature Attribution (SHAP Values)
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {featureAttributions.map((attr) => (
              <div key={attr.feature} className="space-y-1">
                <div className="flex items-center justify-between text-sm">
                  <div className="flex items-center gap-2">
                    <span className="font-medium">{attr.feature}</span>
                    <Badge variant="outline" className="text-xs">{attr.category}</Badge>
                  </div>
                  <span className={`font-medium ${
                    attr.direction === 'positive' 
                      ? 'text-emerald-600 dark:text-emerald-400' 
                      : 'text-amber-600 dark:text-amber-400'
                  }`}>
                    {attr.direction === 'positive' ? '+' : '-'}{Math.round(attr.importance * 100)}%
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <Progress
                    value={attr.importance * 100}
                    className={`h-2 flex-1 ${
                      attr.direction === 'positive' 
                        ? '[&>div]:bg-emerald-500' 
                        : '[&>div]:bg-amber-500'
                    }`}
                  />
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Attention Map */}
      <Card>
        <CardHeader className="pb-2 sm:pb-4">
          <CardTitle className="text-base sm:text-lg flex items-center gap-2">
            <Eye className="h-4 w-4 sm:h-5 sm:w-5 text-primary" />
            Temporal Attention Weights
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex items-end justify-between gap-1 sm:gap-2 h-24 sm:h-32">
            {attentionWeights.map((item) => (
              <div key={item.timeStep} className="flex-1 flex flex-col items-center gap-1">
                <div
                  className="w-full bg-primary/80 rounded-t transition-all"
                  style={{ height: `${item.weight * 100}%` }}
                />
                <span className="text-xs text-muted-foreground whitespace-nowrap">{item.timeStep}</span>
              </div>
            ))}
          </div>
          <p className="text-xs text-muted-foreground mt-3">
            Higher bars indicate time periods the model focused on most heavily for predictions.
          </p>
        </CardContent>
      </Card>

      {/* LLM Explanation */}
      <Card>
        <CardHeader className="pb-2 sm:pb-4">
          <CardTitle className="text-base sm:text-lg flex items-center gap-2">
            <FileText className="h-4 w-4 sm:h-5 sm:w-5 text-primary" />
            Natural Language Explanation
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="p-3 sm:p-4 rounded-lg bg-muted/50 border">
            <p className="text-sm leading-relaxed">{llmExplanation.summary}</p>
          </div>

          <div>
            <h5 className="text-sm font-medium mb-2">Key Points</h5>
            <ul className="space-y-2">
              {llmExplanation.keyPoints.map((point, i) => (
                <li key={i} className="flex items-start gap-2 text-sm text-muted-foreground">
                  <span className="text-primary font-medium">{i + 1}.</span>
                  {point}
                </li>
              ))}
            </ul>
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-2 border-t text-xs text-muted-foreground">
            <div className="flex items-center gap-1">
              <Info className="h-3.5 w-3.5" />
              Model: {llmExplanation.modelUsed}
            </div>
            <div>Confidence: {Math.round(llmExplanation.confidence * 100)}%</div>
          </div>
        </CardContent>
      </Card>

      {/* Provenance Chain */}
      <Card>
        <CardHeader className="pb-2 sm:pb-4">
          <CardTitle className="text-base sm:text-lg flex items-center gap-2">
            <GitBranch className="h-4 w-4 sm:h-5 sm:w-5 text-primary" />
            Provenance Chain
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="relative">
            {/* Vertical line */}
            <div className="absolute left-3 top-2 bottom-2 w-0.5 bg-border" />

            <div className="space-y-4">
              {provenanceChain.map((step, i) => (
                <div key={i} className="flex items-start gap-3 relative">
                  <div className="w-6 h-6 rounded-full bg-primary/20 border-2 border-primary flex items-center justify-center text-xs font-medium z-10">
                    {i + 1}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-medium text-sm">{step.step}</span>
                      <Badge variant="outline" className="text-xs">{step.version}</Badge>
                    </div>
                    <div className="flex items-center gap-2 text-xs text-muted-foreground mt-0.5">
                      <span>{step.source}</span>
                      <span>•</span>
                      <span>{step.timestamp}</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
