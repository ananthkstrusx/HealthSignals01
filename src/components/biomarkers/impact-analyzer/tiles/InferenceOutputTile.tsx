/**
 * Inference Output Tile
 * Output score distributions, threshold changes, calibration curves
 */

import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Activity, BarChart3, CheckCircle2, AlertTriangle, TrendingDown, ArrowRight } from 'lucide-react';
import { cn } from '@/lib/utils';
import { InferenceOutputResult } from '@/types/syntheticImpactAnalyzer';

interface InferenceOutputTileProps {
  data: InferenceOutputResult;
}

export const InferenceOutputTile: React.FC<InferenceOutputTileProps> = ({ data }) => {
  const {
    outputScoreDistribution,
    thresholdCrossingCount,
    thresholdCrossingPercent,
    eceM0,
    eceM1,
    eceDelta,
    outputsChanged,
    onlyConfidenceChanged,
    explicitAnswer,
  } = data;

  const eceImproved = eceDelta < 0;

  return (
    <div className="space-y-4">
      {/* Explicit answer - prominent */}
      <Card className={cn(
        'border-2',
        outputsChanged 
          ? 'border-amber-300 bg-amber-50' 
          : 'border-green-300 bg-green-50'
      )}>
        <CardContent className="p-4">
          <div className="flex items-start gap-3">
            {outputsChanged ? (
              <AlertTriangle className="h-6 w-6 text-amber-600 mt-0.5" />
            ) : (
              <CheckCircle2 className="h-6 w-6 text-green-600 mt-0.5" />
            )}
            <div>
              <div className={cn(
                'font-semibold',
                outputsChanged ? 'text-amber-800' : 'text-green-800'
              )}>
                {outputsChanged ? 'Outputs Changed' : 'Outputs Stable'}
                {onlyConfidenceChanged && ' — Only Confidence Changed'}
              </div>
              <p className="text-sm mt-1 text-foreground">{explicitAnswer}</p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Distribution comparison */}
      <div className="grid grid-cols-2 gap-3">
        <Card className="border-border/60">
          <CardContent className="p-4">
            <div className="flex items-center gap-2 mb-3">
              <BarChart3 className="h-5 w-5 text-blue-600" />
              <span className="font-medium">M0 Distribution</span>
            </div>
            <div className="space-y-1">
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">Mean</span>
                <span className="font-mono">{outputScoreDistribution.m0Mean.toFixed(1)}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">Std Dev</span>
                <span className="font-mono">{outputScoreDistribution.m0Std.toFixed(2)}</span>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="border-border/60">
          <CardContent className="p-4">
            <div className="flex items-center gap-2 mb-3">
              <BarChart3 className="h-5 w-5 text-purple-600" />
              <span className="font-medium">M1 Distribution</span>
            </div>
            <div className="space-y-1">
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">Mean</span>
                <span className="font-mono">{outputScoreDistribution.m1Mean.toFixed(1)}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">Std Dev</span>
                <span className="font-mono">{outputScoreDistribution.m1Std.toFixed(2)}</span>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Overlap and threshold crossing */}
      <div className="grid grid-cols-2 gap-3">
        <Card className="border-border/60">
          <CardContent className="p-4">
            <div className="text-sm text-muted-foreground mb-1">Distribution Overlap</div>
            <div className="text-2xl font-bold text-green-600">
              {(outputScoreDistribution.overlap * 100).toFixed(1)}%
            </div>
            <Progress value={outputScoreDistribution.overlap * 100} className="h-2 mt-2" />
          </CardContent>
        </Card>

        <Card className={cn(
          'border',
          thresholdCrossingPercent < 1 ? 'border-green-200 bg-green-50' : 'border-amber-200 bg-amber-50'
        )}>
          <CardContent className="p-4">
            <div className="text-sm text-muted-foreground mb-1">Threshold Crossings</div>
            <div className={cn(
              'text-2xl font-bold',
              thresholdCrossingPercent < 1 ? 'text-green-700' : 'text-amber-700'
            )}>
              {thresholdCrossingCount} ({thresholdCrossingPercent.toFixed(2)}%)
            </div>
            <div className="text-xs text-muted-foreground mt-1">
              Samples that flip classification
            </div>
          </CardContent>
        </Card>
      </div>

      {/* ECE comparison */}
      <Card className="border-border/60">
        <CardHeader className="pb-2">
          <CardTitle className="text-base flex items-center gap-2">
            <Activity className="h-5 w-5 text-indigo-600" />
            Calibration (ECE) Comparison
          </CardTitle>
        </CardHeader>
        <CardContent className="pt-0">
          <div className="flex items-center gap-4 p-3 bg-muted/30 rounded-lg">
            <div className="text-center flex-1">
              <div className="text-sm text-muted-foreground">M0 (Baseline)</div>
              <div className="text-xl font-bold font-mono">{eceM0.toFixed(3)}</div>
            </div>
            
            <ArrowRight className="h-5 w-5 text-muted-foreground" />
            
            <div className="text-center flex-1">
              <div className="text-sm text-muted-foreground">M1 (Trained)</div>
              <div className="text-xl font-bold font-mono">{eceM1.toFixed(3)}</div>
            </div>
            
            <div className={cn(
              'text-center flex-1 p-2 rounded-lg',
              eceImproved ? 'bg-green-100' : 'bg-amber-100'
            )}>
              <div className="text-sm text-muted-foreground">Delta</div>
              <div className={cn(
                'text-xl font-bold flex items-center justify-center gap-1',
                eceImproved ? 'text-green-700' : 'text-amber-700'
              )}>
                {eceImproved && <TrendingDown className="h-4 w-4" />}
                {eceDelta > 0 ? '+' : ''}{eceDelta.toFixed(3)}
              </div>
            </div>
          </div>
          
          <p className="text-xs text-muted-foreground mt-3">
            Expected Calibration Error (ECE) measures alignment between predicted confidence and actual accuracy.
            Lower is better (&lt;0.05 ideal). {eceImproved ? 'Synthetic training improved calibration.' : 'Calibration slightly decreased.'}
          </p>
        </CardContent>
      </Card>
    </div>
  );
};

export default InferenceOutputTile;
