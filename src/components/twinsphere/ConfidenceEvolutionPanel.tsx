/**
 * Confidence Evolution Panel
 * Shows confidence progression as data completeness improves
 * Read-only, data-driven only - no model-driven changes
 */

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { Badge } from '@/components/ui/badge';
import { TrendingUp, Info } from 'lucide-react';
import { useTwinBaseline } from '@/pages/ai/twinsphere/hooks/useTwinBaseline';
import { cn } from '@/lib/utils';

interface ConfidenceEvolutionPanelProps {
  className?: string;
}

export const ConfidenceEvolutionPanel = ({ className }: ConfidenceEvolutionPanelProps) => {
  const baseline = useTwinBaseline();
  
  // Simulate confidence stages based on data accumulation
  const confidenceStages = [
    { threshold: 0, label: 'Initial', description: 'First observations recorded' },
    { threshold: 20, label: 'Early', description: 'Building initial context' },
    { threshold: 40, label: 'Developing', description: 'Patterns emerging from data' },
    { threshold: 60, label: 'Established', description: 'Consistent data coverage' },
    { threshold: 80, label: 'Mature', description: 'Comprehensive historical context' },
  ];

  const currentStage = confidenceStages.reduce((prev, curr) => 
    baseline.baselineConfidence >= curr.threshold ? curr : prev
  , confidenceStages[0]);

  const nextStage = confidenceStages.find(s => s.threshold > baseline.baselineConfidence);
  const progressToNext = nextStage 
    ? ((baseline.baselineConfidence - currentStage.threshold) / (nextStage.threshold - currentStage.threshold)) * 100
    : 100;

  // Factors contributing to confidence
  const confidenceFactors = [
    { 
      label: 'Observation Count', 
      value: Math.min(100, baseline.scanCount * 10),
      description: `${baseline.scanCount} scans recorded`
    },
    { 
      label: 'Data Completeness', 
      value: baseline.hasMinimumData ? 70 + Math.min(30, baseline.scanCount * 3) : baseline.scanCount * 15,
      description: baseline.hasMinimumData ? 'Core metrics available' : 'Collecting core metrics'
    },
    { 
      label: 'Temporal Coverage', 
      value: Math.min(100, baseline.daysSinceFirstScan * 4),
      description: `${baseline.daysSinceFirstScan} days of history`
    },
  ];

  return (
    <Card className={cn("border-primary/20", className)}>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center gap-2 text-base">
          <div className="p-1.5 rounded-lg bg-primary/10">
            <TrendingUp className="h-4 w-4 text-primary" />
          </div>
          Confidence Evolution
          <Badge variant="outline" className="ml-auto text-xs font-normal">
            Data-Driven
          </Badge>
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Current Confidence Level */}
        <div className="p-3 rounded-lg bg-muted/50 space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium">Current Level: {currentStage.label}</span>
            <span className="text-lg font-bold text-primary">{baseline.baselineConfidence.toFixed(0)}%</span>
          </div>
          <Progress value={baseline.baselineConfidence} className="h-2" />
          <p className="text-xs text-muted-foreground">{currentStage.description}</p>
        </div>

        {/* Progress to Next Stage */}
        {nextStage && (
          <div className="space-y-1">
            <div className="flex items-center justify-between text-xs">
              <span className="text-muted-foreground">Progress to {nextStage.label}</span>
              <span className="font-medium">{progressToNext.toFixed(0)}%</span>
            </div>
            <Progress value={progressToNext} className="h-1.5" />
          </div>
        )}

        {/* Contributing Factors */}
        <div className="space-y-2 pt-2 border-t border-border/50">
          <p className="text-xs font-medium text-muted-foreground">Data Factors</p>
          {confidenceFactors.map((factor) => (
            <div key={factor.label} className="flex items-center justify-between text-sm">
              <span className="text-muted-foreground">{factor.label}</span>
              <div className="flex items-center gap-2">
                <Progress value={factor.value} className="w-16 h-1.5" />
                <span className="text-xs w-8 text-right">{factor.value.toFixed(0)}%</span>
              </div>
            </div>
          ))}
        </div>

        {/* Disclaimer */}
        <div className="flex items-start gap-2 p-2 rounded bg-muted/30 text-xs text-muted-foreground">
          <Info className="h-3.5 w-3.5 mt-0.5 shrink-0" />
          <span>Confidence reflects data accumulation and completeness only. No algorithmic or model updates are applied.</span>
        </div>
      </CardContent>
    </Card>
  );
};
