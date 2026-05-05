/**
 * Synthetic Sensitivity Tile
 * Parameter drift vs synthetic ratio (0%-50%)
 */

import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { TrendingUp, Target, Activity, CheckCircle2, AlertTriangle } from 'lucide-react';
import { cn } from '@/lib/utils';
import { SyntheticSensitivityResult } from '@/types/syntheticImpactAnalyzer';

interface SyntheticSensitivityTileProps {
  data: SyntheticSensitivityResult;
}

export const SyntheticSensitivityTile: React.FC<SyntheticSensitivityTileProps> = ({ data }) => {
  const {
    proportionResults,
    linearDependencyDetected,
    regressionSlope,
    regressionR2,
    optimalProportion,
  } = data;

  // Find max values for scaling charts
  const maxDrift = Math.max(...proportionResults.map(p => p.parameterDrift));
  const maxAccuracy = Math.max(...proportionResults.map(p => p.accuracy));
  const minAccuracy = Math.min(...proportionResults.map(p => p.accuracy));

  return (
    <div className="space-y-4">
      {/* Dependency status */}
      <Card className={cn(
        'border',
        !linearDependencyDetected ? 'border-green-200 bg-green-50' : 'border-amber-200 bg-amber-50'
      )}>
        <CardContent className="p-4">
          <div className="flex items-center gap-4">
            {linearDependencyDetected ? (
              <AlertTriangle className="h-6 w-6 text-amber-600" />
            ) : (
              <CheckCircle2 className="h-6 w-6 text-green-600" />
            )}
            <div className="flex-1">
              <div className={cn(
                'font-semibold',
                !linearDependencyDetected ? 'text-green-800' : 'text-amber-800'
              )}>
                {linearDependencyDetected 
                  ? 'Linear Dependency Detected' 
                  : 'Non-Linear Improvement Pattern'}
              </div>
              <p className="text-sm text-muted-foreground">
                {linearDependencyDetected 
                  ? 'Performance scales linearly with synthetic proportion'
                  : 'Improvement plateaus, indicating genuine learning'}
              </p>
            </div>
            <Badge variant="outline" className="text-sm">
              R² = {regressionR2.toFixed(2)}
            </Badge>
          </div>
        </CardContent>
      </Card>

      {/* Summary metrics */}
      <div className="grid grid-cols-3 gap-3">
        <Card className="border-border/60">
          <CardContent className="p-4">
            <div className="text-sm text-muted-foreground">Optimal Ratio</div>
            <div className="text-2xl font-bold text-indigo-600">{optimalProportion}%</div>
            <div className="text-xs text-muted-foreground">Synthetic proportion</div>
          </CardContent>
        </Card>
        
        <Card className="border-border/60">
          <CardContent className="p-4">
            <div className="text-sm text-muted-foreground">Slope</div>
            <div className="text-2xl font-bold">{regressionSlope.toFixed(3)}</div>
            <div className="text-xs text-muted-foreground">Accuracy per 10%</div>
          </CardContent>
        </Card>
        
        <Card className="border-border/60">
          <CardContent className="p-4">
            <div className="text-sm text-muted-foreground">Fit Quality</div>
            <div className={cn(
              'text-2xl font-bold',
              regressionR2 > 0.9 ? 'text-green-600' : regressionR2 > 0.7 ? 'text-amber-600' : 'text-red-600'
            )}>
              {(regressionR2 * 100).toFixed(0)}%
            </div>
            <div className="text-xs text-muted-foreground">R² explained</div>
          </CardContent>
        </Card>
      </div>

      {/* Parameter drift chart */}
      <Card className="border-border/60">
        <CardHeader className="pb-2">
          <CardTitle className="text-base flex items-center gap-2">
            <TrendingUp className="h-5 w-5 text-blue-600" />
            Parameter Drift vs Synthetic Proportion
          </CardTitle>
        </CardHeader>
        <CardContent className="pt-0">
          <div className="h-40 flex items-end gap-4 p-4 bg-muted/30 rounded-lg">
            {proportionResults.map((result, idx) => (
              <div key={idx} className="flex-1 flex flex-col items-center gap-2">
                <div 
                  className="w-full bg-blue-400 rounded-t transition-all"
                  style={{ height: `${(result.parameterDrift / maxDrift) * 100}%`, minHeight: '4px' }}
                />
                <div className="text-xs text-center">
                  <div className="font-medium">{result.proportion}%</div>
                  <div className="text-muted-foreground">{result.parameterDrift.toFixed(1)}%</div>
                </div>
              </div>
            ))}
          </div>
          <div className="text-xs text-muted-foreground mt-2 text-center">
            Parameter drift increases with synthetic proportion but remains within acceptable range
          </div>
        </CardContent>
      </Card>

      {/* Accuracy curve */}
      <Card className="border-border/60">
        <CardHeader className="pb-2">
          <CardTitle className="text-base flex items-center gap-2">
            <Activity className="h-5 w-5 text-green-600" />
            Accuracy vs Synthetic Proportion
          </CardTitle>
        </CardHeader>
        <CardContent className="pt-0">
          <div className="h-40 flex items-end gap-4 p-4 bg-muted/30 rounded-lg">
            {proportionResults.map((result, idx) => {
              const normalizedHeight = ((result.accuracy - minAccuracy) / (maxAccuracy - minAccuracy)) * 80 + 20;
              const isOptimal = result.proportion === optimalProportion;
              
              return (
                <div key={idx} className="flex-1 flex flex-col items-center gap-2">
                  <div 
                    className={cn(
                      'w-full rounded-t transition-all',
                      isOptimal ? 'bg-green-500' : 'bg-green-400'
                    )}
                    style={{ height: `${normalizedHeight}%` }}
                  />
                  <div className="text-xs text-center">
                    <div className={cn('font-medium', isOptimal && 'text-green-600')}>
                      {result.proportion}%
                      {isOptimal && ' ★'}
                    </div>
                    <div className="text-muted-foreground">{result.accuracy.toFixed(1)}%</div>
                  </div>
                </div>
              );
            })}
          </div>
          <div className="text-xs text-muted-foreground mt-2 text-center">
            Accuracy improves with synthetic data up to {optimalProportion}%, then plateaus
          </div>
        </CardContent>
      </Card>

      {/* Fairness delta trend */}
      <Card className="border-border/60">
        <CardHeader className="pb-2">
          <CardTitle className="text-base flex items-center gap-2">
            <Target className="h-5 w-5 text-purple-600" />
            Fairness Delta vs Synthetic Proportion
          </CardTitle>
        </CardHeader>
        <CardContent className="pt-0">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b">
                  <th className="text-left py-2">Proportion</th>
                  <th className="text-right py-2">Fairness Δ</th>
                  <th className="text-right py-2">Status</th>
                </tr>
              </thead>
              <tbody>
                {proportionResults.map((result, idx) => (
                  <tr key={idx} className="border-b border-border/50">
                    <td className="py-2 font-medium">{result.proportion}%</td>
                    <td className="py-2 text-right font-mono">
                      {(result.fairnessDelta * 100).toFixed(2)}%
                    </td>
                    <td className="py-2 text-right">
                      <Badge 
                        variant="outline" 
                        className={cn(
                          'text-xs',
                          result.fairnessDelta < 0.025 
                            ? 'bg-green-100 text-green-700 border-green-200'
                            : result.fairnessDelta < 0.03
                            ? 'bg-amber-100 text-amber-700 border-amber-200'
                            : 'bg-red-100 text-red-700 border-red-200'
                        )}
                      >
                        {result.fairnessDelta < 0.025 ? 'Preferred' : result.fairnessDelta < 0.03 ? 'Acceptable' : 'Warning'}
                      </Badge>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="text-xs text-muted-foreground mt-2">
            Fairness delta decreases with more synthetic data, indicating improved subgroup equity.
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default SyntheticSensitivityTile;
