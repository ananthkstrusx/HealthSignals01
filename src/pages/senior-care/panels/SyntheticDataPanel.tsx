import { useState } from 'react';
import { Activity, Grid3X3, BarChart3, TrendingUp, Shield, Database } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { Badge } from '@/components/ui/badge';
import { InfoBanner } from '@/pages/ai/biomarkers/components/InfoBanner';
import { 
  syntheticRPPGGenerator, 
  confidenceEngineer, 
  governanceManager,
  twinTrajectorySynthesizer,
  biomarkerFeatureSynthesizer
} from '@/services/vitalfusion/synthetic';

type PanelId = 'coverage' | 'robustness' | 'confidence' | 'stability';

const panels: { id: PanelId; label: string; icon: React.ElementType }[] = [
  { id: 'coverage', label: 'Synthetic Coverage Map', icon: Grid3X3 },
  { id: 'robustness', label: 'Signal Robustness', icon: Activity },
  { id: 'confidence', label: 'Confidence Breakdown', icon: BarChart3 },
  { id: 'stability', label: 'Twin Trajectory Stability', icon: TrendingUp },
];

export function SyntheticDataPanel() {
  const [activePanel, setActivePanel] = useState<PanelId>('coverage');
  const [isGenerating, setIsGenerating] = useState(false);
  const [generatedSamples, setGeneratedSamples] = useState(0);

  const handleGenerate = async () => {
    setIsGenerating(true);
    for (let i = 0; i < 10; i++) {
      await new Promise(r => setTimeout(r, 100));
      syntheticRPPGGenerator.generate();
      setGeneratedSamples(prev => prev + 1);
    }
    setIsGenerating(false);
  };

  const renderPanel = () => {
    switch (activePanel) {
      case 'coverage':
        return <CoverageMapPanel onGenerate={handleGenerate} isGenerating={isGenerating} samples={generatedSamples} />;
      case 'robustness':
        return <RobustnessPanel />;
      case 'confidence':
        return <ConfidenceBreakdownPanel />;
      case 'stability':
        return <TwinStabilityPanel />;
    }
  };

  return (
    <div className="space-y-6">
      <InfoBanner
        title="Forecura Vytalynx Synthetic Data Engine"
        subtitle="Production-grade synthetic data generation for confidence enhancement. Target: ≥90% confidence without inflating clinical accuracy."
        icon={Database}
        gradient="cyan"
      />
      
      <div className="flex flex-wrap gap-2">
        {panels.map(panel => (
          <Button
            key={panel.id}
            variant={activePanel === panel.id ? 'default' : 'outline'}
            onClick={() => setActivePanel(panel.id)}
            className="gap-2"
          >
            <panel.icon className="h-4 w-4" />
            {panel.label}
          </Button>
        ))}
      </div>
      
      {renderPanel()}
    </div>
  );
}

function CoverageMapPanel({ onGenerate, isGenerating, samples }: { onGenerate: () => void; isGenerating: boolean; samples: number }) {
  const coverageData = [
    { type: 'I-II', coverage: 95, samples: 3200 },
    { type: 'III-IV', coverage: 88, samples: 2800 },
    { type: 'V-VI', coverage: 72, samples: 1500 },
  ];

  return (
    <div className="grid gap-4 md:grid-cols-2">
      <Card>
        <CardHeader><CardTitle className="text-base">Fitzpatrick Coverage</CardTitle></CardHeader>
        <CardContent className="space-y-3">
          {coverageData.map(d => (
            <div key={d.type} className="space-y-1">
              <div className="flex justify-between text-sm">
                <span>Type {d.type}</span>
                <span>{d.coverage}% ({d.samples})</span>
              </div>
              <Progress value={d.coverage} />
            </div>
          ))}
        </CardContent>
      </Card>
      
      <Card>
        <CardHeader><CardTitle className="text-base">Generation Controls</CardTitle></CardHeader>
        <CardContent className="space-y-4">
          <div className="text-sm text-muted-foreground">
            Generated samples: <span className="font-bold text-foreground">{samples}</span>
          </div>
          <Button onClick={onGenerate} disabled={isGenerating} className="w-full">
            {isGenerating ? 'Generating...' : 'Generate Batch (10 samples)'}
          </Button>
          <div className="flex gap-2">
            <Badge variant="outline">Training Only</Badge>
            <Badge variant="outline">No Validation Use</Badge>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

function RobustnessPanel() {
  const conditions = [
    { name: 'Low Light (20 lux)', score: 68 },
    { name: 'Normal Light (400 lux)', score: 92 },
    { name: 'Bright Light (1200 lux)', score: 85 },
    { name: 'High Motion', score: 61 },
    { name: 'Low Motion', score: 94 },
  ];

  return (
    <Card>
      <CardHeader><CardTitle className="text-base">Signal Robustness by Condition</CardTitle></CardHeader>
      <CardContent className="space-y-3">
        {conditions.map(c => (
          <div key={c.name} className="space-y-1">
            <div className="flex justify-between text-sm">
              <span>{c.name}</span>
              <span className={c.score >= 80 ? 'text-green-500' : c.score >= 60 ? 'text-yellow-500' : 'text-red-500'}>
                {c.score}%
              </span>
            </div>
            <Progress value={c.score} className={c.score >= 80 ? '[&>div]:bg-green-500' : c.score >= 60 ? '[&>div]:bg-yellow-500' : '[&>div]:bg-red-500'} />
          </div>
        ))}
      </CardContent>
    </Card>
  );
}

function ConfidenceBreakdownPanel() {
  const confidence = confidenceEngineer.compute({
    signalQuality: { snr: 18, motionArtifact: 0.15, illuminationStability: 0.88 },
    stability: { temporalConsistency: 0.91, baselineDeviation: 0.08 },
    modelOutputs: [0.84, 0.86, 0.82, 0.85, 0.83],
    demographicFit: { fitzpatrickType: 3, ageGroup: '31-45', representationScore: 0.9 },
  });

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center justify-between text-base">
          <span>Confidence Analysis</span>
          <Badge variant={confidence.confidenceLevel === 'very_high' ? 'default' : 'secondary'}>
            {confidence.finalConfidence.toFixed(1)}%
          </Badge>
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        {confidence.breakdown.map(b => (
          <div key={b.factor} className="space-y-1">
            <div className="flex justify-between text-sm">
              <span>{b.factor}</span>
              <span>{b.contribution.toFixed(1)}%</span>
            </div>
            <Progress value={b.contribution * 4} />
            <p className="text-xs text-muted-foreground">{b.explanation}</p>
          </div>
        ))}
      </CardContent>
    </Card>
  );
}

function TwinStabilityPanel() {
  const trajectory = twinTrajectorySynthesizer.generate('stable');
  const metrics = twinTrajectorySynthesizer.calculateStabilityMetrics(trajectory);

  return (
    <Card>
      <CardHeader><CardTitle className="text-base">Twin Trajectory Stability</CardTitle></CardHeader>
      <CardContent className="space-y-4">
        <div className="grid grid-cols-3 gap-4 text-center">
          <div>
            <div className="text-2xl font-bold">{(metrics.overallStability * 100).toFixed(0)}%</div>
            <div className="text-xs text-muted-foreground">Overall Stability</div>
          </div>
          <div>
            <div className="text-2xl font-bold">{(metrics.constraintCompliance * 100).toFixed(0)}%</div>
            <div className="text-xs text-muted-foreground">Constraint Compliance</div>
          </div>
          <div>
            <div className="text-2xl font-bold capitalize">{trajectory.trendDirection}</div>
            <div className="text-xs text-muted-foreground">Trend</div>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Shield className="h-4 w-4 text-green-500" />
          <span className="text-sm">Physiological constraints enforced</span>
        </div>
      </CardContent>
    </Card>
  );
}
