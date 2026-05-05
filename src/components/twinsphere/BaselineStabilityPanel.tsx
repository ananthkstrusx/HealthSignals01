/**
 * Baseline Stability Panel
 * Displays baseline variance over time and stabilization trends
 * Read-only, data-driven only - no model updates
 */

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { TrendingDown, TrendingUp, Minus, Activity } from 'lucide-react';
import { useTwinBaseline } from '@/pages/ai/twinsphere/hooks/useTwinBaseline';
import { cn } from '@/lib/utils';

interface BaselineStabilityPanelProps {
  className?: string;
}

interface StabilityMetric {
  label: string;
  value: number | null;
  unit: string;
  variance: 'low' | 'moderate' | 'high' | 'insufficient';
  trend: 'stabilizing' | 'variable' | 'stable' | 'unknown';
}

export const BaselineStabilityPanel = ({ className }: BaselineStabilityPanelProps) => {
  const baseline = useTwinBaseline();
  
  // Derive stability metrics from baseline data
  const getVarianceLevel = (hasData: boolean, confidence: number): StabilityMetric['variance'] => {
    if (!hasData) return 'insufficient';
    if (confidence >= 70) return 'low';
    if (confidence >= 40) return 'moderate';
    return 'high';
  };

  const getTrend = (hasData: boolean, confidence: number): StabilityMetric['trend'] => {
    if (!hasData) return 'unknown';
    if (confidence >= 80) return 'stable';
    if (confidence >= 50) return 'stabilizing';
    return 'variable';
  };

  const metrics: StabilityMetric[] = [
    {
      label: 'Heart Rate',
      value: baseline.baselineHR,
      unit: 'bpm',
      variance: getVarianceLevel(baseline.baselineHR !== null, baseline.baselineConfidence),
      trend: getTrend(baseline.baselineHR !== null, baseline.baselineConfidence),
    },
    {
      label: 'SpO₂',
      value: baseline.baselineSPO2,
      unit: '%',
      variance: getVarianceLevel(baseline.baselineSPO2 !== null, baseline.baselineConfidence),
      trend: getTrend(baseline.baselineSPO2 !== null, baseline.baselineConfidence),
    },
    {
      label: 'Blood Pressure',
      value: baseline.baselineBPSystolic,
      unit: 'mmHg',
      variance: getVarianceLevel(baseline.baselineBPSystolic !== null, baseline.baselineConfidence),
      trend: getTrend(baseline.baselineBPSystolic !== null, baseline.baselineConfidence),
    },
  ];

  const getTrendIcon = (trend: StabilityMetric['trend']) => {
    switch (trend) {
      case 'stable': return <Minus className="h-3.5 w-3.5 text-green-500" />;
      case 'stabilizing': return <TrendingDown className="h-3.5 w-3.5 text-blue-500" />;
      case 'variable': return <TrendingUp className="h-3.5 w-3.5 text-amber-500" />;
      default: return <Minus className="h-3.5 w-3.5 text-muted-foreground" />;
    }
  };

  const getVarianceBadge = (variance: StabilityMetric['variance']) => {
    switch (variance) {
      case 'low': return <Badge className="text-xs bg-green-500/10 text-green-600 border-green-500/20">Low Variance</Badge>;
      case 'moderate': return <Badge className="text-xs bg-amber-500/10 text-amber-600 border-amber-500/20">Moderate</Badge>;
      case 'high': return <Badge className="text-xs bg-red-500/10 text-red-600 border-red-500/20">High Variance</Badge>;
      default: return <Badge variant="secondary" className="text-xs">Insufficient Data</Badge>;
    }
  };

  const overallStability = baseline.hasMinimumData
    ? baseline.baselineConfidence >= 70 ? 'Stable' : baseline.baselineConfidence >= 40 ? 'Stabilizing' : 'Accumulating'
    : 'Initializing';

  return (
    <Card className={cn("border-primary/20", className)}>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center gap-2 text-base">
          <div className="p-1.5 rounded-lg bg-primary/10">
            <Activity className="h-4 w-4 text-primary" />
          </div>
          Baseline Stability
          <Badge variant="outline" className="ml-auto text-xs font-normal">
            {overallStability}
          </Badge>
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        {metrics.map((metric) => (
          <div key={metric.label} className="flex items-center justify-between py-2 border-b border-border/30 last:border-0">
            <div className="flex items-center gap-2">
              {getTrendIcon(metric.trend)}
              <div>
                <p className="text-sm font-medium">{metric.label}</p>
                <p className="text-xs text-muted-foreground">
                  {metric.value !== null ? `${metric.value} ${metric.unit}` : 'Awaiting data'}
                </p>
              </div>
            </div>
            {getVarianceBadge(metric.variance)}
          </div>
        ))}

        <p className="text-xs text-muted-foreground pt-2">
          Stability trends reflect data consistency over time. No algorithmic adjustments are applied.
        </p>
      </CardContent>
    </Card>
  );
};
