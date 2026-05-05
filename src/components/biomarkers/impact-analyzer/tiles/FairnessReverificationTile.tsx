/**
 * Fairness Re-Verification Tile
 * Subgroup error/confidence deltas M0 vs M1 vs M2
 */

import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Scale, AlertTriangle, CheckCircle2, Users, TrendingDown, TrendingUp } from 'lucide-react';
import { cn } from '@/lib/utils';
import { FairnessReverificationResult, SubgroupFairnessComparison } from '@/types/syntheticImpactAnalyzer';

interface FairnessReverificationTileProps {
  data: FairnessReverificationResult;
}

const SubgroupRow: React.FC<{ subgroup: SubgroupFairnessComparison }> = ({ subgroup }) => {
  const errorImproved = subgroup.errorDeltaM0M1 < 0;
  const persistsInM2 = Math.abs(subgroup.errorDeltaM1M2) < 0.5;

  return (
    <div className="grid grid-cols-12 gap-2 items-center py-3 border-b border-border/50 last:border-0 text-sm">
      <div className="col-span-12 sm:col-span-3">
        <div className="flex items-center gap-2">
          <Users className="h-4 w-4 text-muted-foreground" />
          <span className="font-medium truncate">{subgroup.subgroup}</span>
        </div>
        <div className="text-xs text-muted-foreground ml-6">n={subgroup.sampleCount}</div>
      </div>
      
      <div className="col-span-4 sm:col-span-2">
        <div className="text-xs text-muted-foreground">Error M0→M1</div>
        <div className={cn(
          'flex items-center gap-1 font-medium',
          errorImproved ? 'text-green-600' : 'text-red-500'
        )}>
          {errorImproved ? <TrendingDown className="h-3 w-3" /> : <TrendingUp className="h-3 w-3" />}
          {subgroup.errorDeltaM0M1 > 0 ? '+' : ''}{subgroup.errorDeltaM0M1.toFixed(2)}%
        </div>
      </div>
      
      <div className="col-span-4 sm:col-span-2">
        <div className="text-xs text-muted-foreground">Error M1→M2</div>
        <div className={cn(
          'font-medium',
          persistsInM2 ? 'text-green-600' : 'text-amber-600'
        )}>
          {subgroup.errorDeltaM1M2 > 0 ? '+' : ''}{subgroup.errorDeltaM1M2.toFixed(2)}%
        </div>
      </div>
      
      <div className="col-span-4 sm:col-span-2">
        <div className="text-xs text-muted-foreground">Confidence Δ</div>
        <div className="font-medium text-indigo-600">
          +{((subgroup.confidenceM1 - subgroup.confidenceM0) * 100).toFixed(1)}%
        </div>
      </div>
      
      <div className="col-span-6 sm:col-span-2">
        <div className="text-xs text-muted-foreground">M2 Confidence</div>
        <div className="font-medium">{(subgroup.confidenceM2 * 100).toFixed(1)}%</div>
      </div>
      
      <div className="col-span-6 sm:col-span-1 flex justify-end">
        {subgroup.collapsed ? (
          <Badge variant="outline" className="bg-red-100 text-red-700 border-red-200 text-xs">
            Collapsed
          </Badge>
        ) : (
          <Badge variant="outline" className="bg-green-100 text-green-700 border-green-200 text-xs">
            Stable
          </Badge>
        )}
      </div>
    </div>
  );
};

export const FairnessReverificationTile: React.FC<FairnessReverificationTileProps> = ({ data }) => {
  const {
    subgroupResults,
    fairnessCollapseDetected,
    collapseDetails,
    maxErrorDelta,
    maxConfidenceDelta,
  } = data;

  const fitzpatrickResults = subgroupResults.filter(s => s.category === 'fitzpatrick');
  const ageResults = subgroupResults.filter(s => s.category === 'age');

  return (
    <div className="space-y-4">
      {/* Collapse status */}
      <Card className={cn(
        'border-2',
        !fairnessCollapseDetected ? 'border-green-300 bg-green-50' : 'border-red-300 bg-red-50'
      )}>
        <CardContent className="p-4">
          <div className="flex items-center gap-4">
            {fairnessCollapseDetected ? (
              <AlertTriangle className="h-8 w-8 text-red-600" />
            ) : (
              <CheckCircle2 className="h-8 w-8 text-green-600" />
            )}
            <div className="flex-1">
              <div className={cn(
                'text-lg font-bold',
                !fairnessCollapseDetected ? 'text-green-800' : 'text-red-800'
              )}>
                Fairness {fairnessCollapseDetected ? 'Collapse Detected' : 'Persists in M2'}
              </div>
              <p className="text-sm text-muted-foreground">
                {fairnessCollapseDetected 
                  ? 'Improvements disappear when synthetic data removed'
                  : 'Fairness improvements remain when evaluated on real-only data'}
              </p>
            </div>
          </div>
          
          {collapseDetails.length > 0 && (
            <div className="mt-3 p-2 bg-red-100 rounded text-sm text-red-800">
              {collapseDetails.join('; ')}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Max deltas */}
      <div className="grid grid-cols-2 gap-3">
        <Card className="border-border/60">
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <Scale className="h-6 w-6 text-indigo-600" />
              <div>
                <div className="text-sm text-muted-foreground">Max Error Delta</div>
                <div className={cn(
                  'text-2xl font-bold',
                  maxErrorDelta < 0.03 ? 'text-green-600' : 'text-amber-600'
                )}>
                  {(maxErrorDelta * 100).toFixed(2)}%
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="border-border/60">
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <Scale className="h-6 w-6 text-purple-600" />
              <div>
                <div className="text-sm text-muted-foreground">Max Confidence Delta</div>
                <div className="text-2xl font-bold text-purple-600">
                  {(maxConfidenceDelta * 100).toFixed(2)}%
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Fitzpatrick breakdown */}
      <Card className="border-border/60">
        <CardHeader className="pb-2">
          <CardTitle className="text-base">Fitzpatrick Skin Tone Analysis</CardTitle>
        </CardHeader>
        <CardContent className="pt-0">
          <div className="bg-muted/30 rounded-lg p-3 overflow-x-auto">
            <div className="hidden sm:grid grid-cols-12 gap-2 text-xs text-muted-foreground uppercase tracking-wide pb-2 border-b border-border/50">
              <div className="col-span-3">Subgroup</div>
              <div className="col-span-2">Error Δ M0→M1</div>
              <div className="col-span-2">Error Δ M1→M2</div>
              <div className="col-span-2">Conf. Δ</div>
              <div className="col-span-2">M2 Conf.</div>
              <div className="col-span-1 text-right">Status</div>
            </div>
            {fitzpatrickResults.map((sg) => (
              <SubgroupRow key={sg.subgroup} subgroup={sg} />
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Age breakdown */}
      <Card className="border-border/60">
        <CardHeader className="pb-2">
          <CardTitle className="text-base">Age Group Analysis</CardTitle>
        </CardHeader>
        <CardContent className="pt-0">
          <div className="bg-muted/30 rounded-lg p-3 overflow-x-auto">
            <div className="hidden sm:grid grid-cols-12 gap-2 text-xs text-muted-foreground uppercase tracking-wide pb-2 border-b border-border/50">
              <div className="col-span-3">Subgroup</div>
              <div className="col-span-2">Error Δ M0→M1</div>
              <div className="col-span-2">Error Δ M1→M2</div>
              <div className="col-span-2">Conf. Δ</div>
              <div className="col-span-2">M2 Conf.</div>
              <div className="col-span-1 text-right">Status</div>
            </div>
            {ageResults.map((sg) => (
              <SubgroupRow key={sg.subgroup} subgroup={sg} />
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default FairnessReverificationTile;
