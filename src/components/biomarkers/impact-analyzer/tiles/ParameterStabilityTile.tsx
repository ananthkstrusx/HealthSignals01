/**
 * Parameter Stability Tile
 * Distribution shifts, KS distance, embedding overlap analysis
 */

import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { AlertTriangle, CheckCircle2, TrendingUp, TrendingDown, Minus } from 'lucide-react';
import { cn } from '@/lib/utils';
import { ParameterStabilityResult, ParameterComparison } from '@/types/syntheticImpactAnalyzer';

interface ParameterStabilityTileProps {
  data: ParameterStabilityResult;
}

const FlagBadge: React.FC<{ flag: ParameterComparison['flag'] }> = ({ flag }) => {
  const config = {
    'normal': { label: 'Stable', className: 'bg-green-100 text-green-700 border-green-200' },
    'drift': { label: 'Drift', className: 'bg-amber-100 text-amber-700 border-amber-200' },
    'severe-drift': { label: 'Severe', className: 'bg-red-100 text-red-700 border-red-200' },
  };

  return (
    <Badge variant="outline" className={cn('text-xs', config[flag].className)}>
      {config[flag].label}
    </Badge>
  );
};

const DeltaIndicator: React.FC<{ value: number }> = ({ value }) => {
  const Icon = value > 0 ? TrendingUp : value < 0 ? TrendingDown : Minus;
  const color = Math.abs(value) > 15 ? 'text-red-500' : Math.abs(value) > 10 ? 'text-amber-500' : 'text-green-500';

  return (
    <div className={cn('flex items-center gap-1 text-sm font-medium', color)}>
      <Icon className="h-3 w-3" />
      <span>{value > 0 ? '+' : ''}{value.toFixed(1)}%</span>
    </div>
  );
};

const ParameterRow: React.FC<{ param: ParameterComparison }> = ({ param }) => (
  <div className="grid grid-cols-12 gap-2 items-center py-2 border-b border-border/50 last:border-0 text-sm">
    <div className="col-span-12 sm:col-span-3 font-medium truncate">{param.name}</div>
    <div className="col-span-4 sm:col-span-2 text-muted-foreground">
      {param.m0Value.toFixed(2)} → {param.m1Value.toFixed(2)}
    </div>
    <div className="col-span-4 sm:col-span-2">
      <DeltaIndicator value={param.deltaPercent} />
    </div>
    <div className="col-span-4 sm:col-span-2">
      <div className="flex items-center gap-2">
        <Progress value={(1 - param.ksDistance) * 100} className="h-2 flex-1" />
        <span className="text-xs text-muted-foreground">{param.ksDistance.toFixed(2)}</span>
      </div>
    </div>
    <div className="col-span-6 sm:col-span-2 text-muted-foreground text-xs">
      p={param.ksPValue.toFixed(2)}
    </div>
    <div className="col-span-6 sm:col-span-1 flex justify-end">
      <FlagBadge flag={param.flag} />
    </div>
  </div>
);

export const ParameterStabilityTile: React.FC<ParameterStabilityTileProps> = ({ data }) => {
  const { 
    parameters, 
    systematicDriftDetected, 
    subgroupDriftDetected, 
    overallKSDistance,
    embeddingOverlapScore 
  } = data;

  return (
    <div className="space-y-4">
      {/* Status cards */}
      <div className="grid grid-cols-2 gap-3">
        <Card className={cn(
          'border',
          systematicDriftDetected ? 'border-red-200 bg-red-50' : 'border-green-200 bg-green-50'
        )}>
          <CardContent className="p-3">
            <div className="flex items-center gap-2">
              {systematicDriftDetected ? (
                <AlertTriangle className="h-5 w-5 text-red-600" />
              ) : (
                <CheckCircle2 className="h-5 w-5 text-green-600" />
              )}
              <div>
                <div className="text-sm font-medium">Systematic Drift</div>
                <div className={cn('text-lg font-bold', systematicDriftDetected ? 'text-red-700' : 'text-green-700')}>
                  {systematicDriftDetected ? 'Detected' : 'None'}
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className={cn(
          'border',
          subgroupDriftDetected ? 'border-amber-200 bg-amber-50' : 'border-green-200 bg-green-50'
        )}>
          <CardContent className="p-3">
            <div className="flex items-center gap-2">
              {subgroupDriftDetected ? (
                <AlertTriangle className="h-5 w-5 text-amber-600" />
              ) : (
                <CheckCircle2 className="h-5 w-5 text-green-600" />
              )}
              <div>
                <div className="text-sm font-medium">Subgroup Drift</div>
                <div className={cn('text-lg font-bold', subgroupDriftDetected ? 'text-amber-700' : 'text-green-700')}>
                  {subgroupDriftDetected ? 'Detected' : 'None'}
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Summary metrics */}
      <div className="grid grid-cols-2 gap-3">
        <Card className="border-border/60">
          <CardContent className="p-3">
            <div className="text-sm text-muted-foreground">Overall KS Distance</div>
            <div className="text-2xl font-bold">{overallKSDistance.toFixed(3)}</div>
            <div className="text-xs text-muted-foreground">Lower is better (&lt;0.1 ideal)</div>
          </CardContent>
        </Card>
        <Card className="border-border/60">
          <CardContent className="p-3">
            <div className="text-sm text-muted-foreground">Embedding Overlap</div>
            <div className="text-2xl font-bold text-green-600">{(embeddingOverlapScore * 100).toFixed(1)}%</div>
            <div className="text-xs text-muted-foreground">Higher is better (&gt;80% ideal)</div>
          </CardContent>
        </Card>
      </div>

      {/* Parameter comparison table */}
      <Card className="border-border/60">
        <CardHeader className="pb-2">
          <CardTitle className="text-base">Parameter Comparison (M0 → M1)</CardTitle>
        </CardHeader>
        <CardContent className="pt-0">
          <div className="bg-muted/30 rounded-lg p-3 overflow-x-auto">
            <div className="hidden sm:grid grid-cols-12 gap-2 text-xs text-muted-foreground uppercase tracking-wide pb-2 border-b border-border/50">
              <div className="col-span-3">Parameter</div>
              <div className="col-span-2">M0 → M1</div>
              <div className="col-span-2">Delta</div>
              <div className="col-span-2">KS Dist</div>
              <div className="col-span-2">p-value</div>
              <div className="col-span-1 text-right">Flag</div>
            </div>
            {parameters.map((param) => (
              <ParameterRow key={param.key} param={param} />
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default ParameterStabilityTile;
