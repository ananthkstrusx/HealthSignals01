/**
 * Confidence & Uncertainty Tile
 * Confidence inflation check, uncertainty-error correlation, SQI shifts
 */

import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Shield, ShieldCheck, ShieldX, Activity, AlertTriangle, CheckCircle2 } from 'lucide-react';
import { cn } from '@/lib/utils';
import { ConfidenceUncertaintyResult } from '@/types/syntheticImpactAnalyzer';

interface ConfidenceUncertaintyTileProps {
  data: ConfidenceUncertaintyResult;
}

export const ConfidenceUncertaintyTile: React.FC<ConfidenceUncertaintyTileProps> = ({ data }) => {
  const {
    confidenceInflationDetected,
    uncertaintyErrorCorrelation,
    sqiShift,
    hardRulePassed,
    hardRuleViolations,
    sqiDistributionM0,
    sqiDistributionM1,
  } = data;

  // Calculate SQI distribution stats
  const sqiM0Mean = sqiDistributionM0.reduce((a, b) => a + b, 0) / sqiDistributionM0.length;
  const sqiM1Mean = sqiDistributionM1.reduce((a, b) => a + b, 0) / sqiDistributionM1.length;

  return (
    <div className="space-y-4">
      {/* Hard Rule Status - Most prominent */}
      <Card className={cn(
        'border-2',
        hardRulePassed ? 'border-green-300 bg-green-50' : 'border-red-300 bg-red-50'
      )}>
        <CardContent className="p-4">
          <div className="flex items-center gap-4">
            {hardRulePassed ? (
              <ShieldCheck className="h-10 w-10 text-green-600" />
            ) : (
              <ShieldX className="h-10 w-10 text-red-600" />
            )}
            <div className="flex-1">
              <div className={cn(
                'text-lg font-bold',
                hardRulePassed ? 'text-green-800' : 'text-red-800'
              )}>
                Hard Rule: {hardRulePassed ? 'PASSED' : 'FAILED'}
              </div>
              <p className="text-sm text-muted-foreground">
                Synthetic training must NOT increase confidence on high-error cases
              </p>
            </div>
            <Badge 
              variant="outline" 
              className={cn(
                'text-lg px-4 py-2',
                hardRulePassed 
                  ? 'bg-green-100 text-green-700 border-green-300' 
                  : 'bg-red-100 text-red-700 border-red-300'
              )}
            >
              {hardRulePassed ? '✓ Safe' : '✗ Unsafe'}
            </Badge>
          </div>
        </CardContent>
      </Card>

      {/* Violations list if any */}
      {hardRuleViolations.length > 0 && (
        <Card className="border-red-200 bg-red-50">
          <CardHeader className="pb-2">
            <CardTitle className="text-base text-red-800 flex items-center gap-2">
              <AlertTriangle className="h-5 w-5" />
              Violations Detected ({hardRuleViolations.length})
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-0">
            <div className="space-y-2 max-h-32 overflow-y-auto">
              {hardRuleViolations.map((v, idx) => (
                <div key={idx} className="text-sm p-2 bg-red-100 rounded">
                  <span className="font-mono text-xs">{v.sampleId}</span>: {v.reason}
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Key metrics */}
      <div className="grid grid-cols-2 gap-3">
        <Card className={cn(
          'border',
          !confidenceInflationDetected ? 'border-green-200 bg-green-50' : 'border-red-200 bg-red-50'
        )}>
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              {confidenceInflationDetected ? (
                <AlertTriangle className="h-6 w-6 text-red-600" />
              ) : (
                <CheckCircle2 className="h-6 w-6 text-green-600" />
              )}
              <div>
                <div className="text-sm text-muted-foreground">Confidence Inflation</div>
                <div className={cn(
                  'text-xl font-bold',
                  !confidenceInflationDetected ? 'text-green-700' : 'text-red-700'
                )}>
                  {confidenceInflationDetected ? 'Detected' : 'None'}
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="border-border/60">
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <Activity className="h-6 w-6 text-indigo-600" />
              <div>
                <div className="text-sm text-muted-foreground">Uncertainty-Error ρ</div>
                <div className={cn(
                  'text-xl font-bold',
                  uncertaintyErrorCorrelation > 0.7 ? 'text-green-600' : 
                  uncertaintyErrorCorrelation > 0.5 ? 'text-amber-600' : 'text-red-600'
                )}>
                  {uncertaintyErrorCorrelation.toFixed(2)}
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* SQI Distribution */}
      <Card className="border-border/60">
        <CardHeader className="pb-2">
          <div className="flex items-center justify-between">
            <CardTitle className="text-base flex items-center gap-2">
              <Shield className="h-5 w-5 text-purple-600" />
              Signal Quality (SQI) Distribution
            </CardTitle>
            <Badge variant="outline" className={cn(
              sqiShift > 0 ? 'bg-green-50 text-green-700 border-green-200' : 'bg-amber-50 text-amber-700 border-amber-200'
            )}>
              Shift: {sqiShift > 0 ? '+' : ''}{(sqiShift * 100).toFixed(1)}%
            </Badge>
          </div>
        </CardHeader>
        <CardContent className="pt-0">
          <div className="grid grid-cols-2 gap-4 p-3 bg-muted/30 rounded-lg">
            <div>
              <div className="text-sm text-muted-foreground mb-2">M0 (Baseline)</div>
              <div className="h-24 flex items-end gap-1">
                {sqiDistributionM0.map((val, idx) => (
                  <div
                    key={idx}
                    className="flex-1 bg-blue-400 rounded-t"
                    style={{ height: `${val * 100}%` }}
                  />
                ))}
              </div>
              <div className="text-center mt-2">
                <span className="text-sm font-medium">Mean: {sqiM0Mean.toFixed(2)}</span>
              </div>
            </div>
            
            <div>
              <div className="text-sm text-muted-foreground mb-2">M1 (Trained)</div>
              <div className="h-24 flex items-end gap-1">
                {sqiDistributionM1.map((val, idx) => (
                  <div
                    key={idx}
                    className="flex-1 bg-purple-400 rounded-t"
                    style={{ height: `${val * 100}%` }}
                  />
                ))}
              </div>
              <div className="text-center mt-2">
                <span className="text-sm font-medium">Mean: {sqiM1Mean.toFixed(2)}</span>
              </div>
            </div>
          </div>
          
          <p className="text-xs text-muted-foreground mt-3">
            SQI distribution shows signal quality scores across test samples. 
            M1 shows {sqiShift > 0 ? 'improved' : 'slightly decreased'} average SQI.
          </p>
        </CardContent>
      </Card>
    </div>
  );
};

export default ConfidenceUncertaintyTile;
