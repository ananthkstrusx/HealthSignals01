/**
 * Ablation Proof Tile
 * M1 vs M0 on real-only evaluation, no synthetic-only patterns
 */

import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { CheckCircle2, XCircle, AlertTriangle, Award, FileText, ArrowRight } from 'lucide-react';
import { cn } from '@/lib/utils';
import { AblationProofResult, CategoryComparison } from '@/types/syntheticImpactAnalyzer';

interface AblationProofTileProps {
  data: AblationProofResult;
}

const CategoryRow: React.FC<{ comparison: CategoryComparison }> = ({ comparison }) => (
  <div className="grid grid-cols-12 gap-2 items-center py-3 border-b border-border/50 last:border-0">
    <div className="col-span-12 sm:col-span-4 font-medium">{comparison.category}</div>
    <div className="col-span-4 sm:col-span-2">
      <div className="text-xs text-muted-foreground">M0</div>
      <span className="font-mono">{comparison.m0Accuracy.toFixed(1)}%</span>
    </div>
    <div className="col-span-4 sm:col-span-2">
      <div className="text-xs text-muted-foreground">M1</div>
      <span className="font-mono">{comparison.m1Accuracy.toFixed(1)}%</span>
    </div>
    <div className="col-span-4 sm:col-span-2">
      <div className="text-xs text-muted-foreground">Delta</div>
      <span className={cn(
        'font-medium',
        comparison.delta >= 0 ? 'text-green-600' : 'text-red-600'
      )}>
        {comparison.delta >= 0 ? '+' : ''}{comparison.delta.toFixed(1)}%
      </span>
    </div>
    <div className="col-span-12 sm:col-span-2 flex justify-end mt-2 sm:mt-0">
      {comparison.verdict === 'pass' ? (
        <Badge variant="outline" className="bg-green-100 text-green-700 border-green-200">
          <CheckCircle2 className="h-3 w-3 mr-1" />
          Pass
        </Badge>
      ) : (
        <Badge variant="outline" className="bg-red-100 text-red-700 border-red-200">
          <XCircle className="h-3 w-3 mr-1" />
          Fail
        </Badge>
      )}
    </div>
  </div>
);

export const AblationProofTile: React.FC<AblationProofTileProps> = ({ data }) => {
  const {
    m1MatchesM0,
    m1OutperformsM0,
    syntheticOnlyPatternsDetected,
    categoryComparisons,
    overallVerdict,
    evidenceSummary,
  } = data;

  const passCount = categoryComparisons.filter(c => c.verdict === 'pass').length;
  const totalCount = categoryComparisons.length;

  return (
    <div className="space-y-4">
      {/* Overall verdict */}
      <Card className={cn(
        'border-2',
        overallVerdict === 'pass' ? 'border-green-300 bg-green-50' : 'border-red-300 bg-red-50'
      )}>
        <CardContent className="p-4">
          <div className="flex items-center gap-4">
            {overallVerdict === 'pass' ? (
              <Award className="h-10 w-10 text-green-600" />
            ) : (
              <XCircle className="h-10 w-10 text-red-600" />
            )}
            <div className="flex-1">
              <div className={cn(
                'text-lg font-bold',
                overallVerdict === 'pass' ? 'text-green-800' : 'text-red-800'
              )}>
                Ablation Test: {overallVerdict === 'pass' ? 'PASSED' : 'FAILED'}
              </div>
              <p className="text-sm text-muted-foreground">
                {passCount}/{totalCount} categories verified
              </p>
            </div>
            <Badge 
              variant="outline" 
              className={cn(
                'text-lg px-4 py-2',
                overallVerdict === 'pass' 
                  ? 'bg-green-100 text-green-700 border-green-300' 
                  : 'bg-red-100 text-red-700 border-red-300'
              )}
            >
              {overallVerdict === 'pass' ? 'M1 ≥ M0' : 'M1 < M0'}
            </Badge>
          </div>
        </CardContent>
      </Card>

      {/* Key checks */}
      <div className="grid grid-cols-3 gap-3">
        <Card className={cn(
          'border',
          m1MatchesM0 ? 'border-green-200 bg-green-50' : 'border-red-200 bg-red-50'
        )}>
          <CardContent className="p-4 text-center">
            {m1MatchesM0 ? (
              <CheckCircle2 className="h-8 w-8 text-green-600 mx-auto mb-2" />
            ) : (
              <XCircle className="h-8 w-8 text-red-600 mx-auto mb-2" />
            )}
            <div className="text-sm font-medium">M1 ≥ M0</div>
            <div className="text-xs text-muted-foreground">Matches baseline</div>
          </CardContent>
        </Card>

        <Card className={cn(
          'border',
          m1OutperformsM0 ? 'border-green-200 bg-green-50' : 'border-muted'
        )}>
          <CardContent className="p-4 text-center">
            {m1OutperformsM0 ? (
              <Award className="h-8 w-8 text-green-600 mx-auto mb-2" />
            ) : (
              <AlertTriangle className="h-8 w-8 text-amber-600 mx-auto mb-2" />
            )}
            <div className="text-sm font-medium">M1 &gt; M0</div>
            <div className="text-xs text-muted-foreground">Outperforms baseline</div>
          </CardContent>
        </Card>

        <Card className={cn(
          'border',
          !syntheticOnlyPatternsDetected ? 'border-green-200 bg-green-50' : 'border-red-200 bg-red-50'
        )}>
          <CardContent className="p-4 text-center">
            {!syntheticOnlyPatternsDetected ? (
              <CheckCircle2 className="h-8 w-8 text-green-600 mx-auto mb-2" />
            ) : (
              <AlertTriangle className="h-8 w-8 text-red-600 mx-auto mb-2" />
            )}
            <div className="text-sm font-medium">No Artifacts</div>
            <div className="text-xs text-muted-foreground">Synthetic patterns</div>
          </CardContent>
        </Card>
      </div>

      {/* Category comparison table */}
      <Card className="border-border/60">
        <CardHeader className="pb-2">
          <CardTitle className="text-base">Category-Level Comparison (Real-Only Test Data)</CardTitle>
        </CardHeader>
        <CardContent className="pt-0">
          <div className="bg-muted/30 rounded-lg p-3">
            <div className="hidden sm:grid grid-cols-12 gap-2 text-xs text-muted-foreground uppercase tracking-wide pb-2 border-b border-border/50">
              <div className="col-span-4">Category</div>
              <div className="col-span-2">M0 Accuracy</div>
              <div className="col-span-2">M1 Accuracy</div>
              <div className="col-span-2">Delta</div>
              <div className="col-span-2 text-right">Verdict</div>
            </div>
            {categoryComparisons.map((comparison) => (
              <CategoryRow key={comparison.category} comparison={comparison} />
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Evidence summary */}
      <Card className="border-border/60">
        <CardHeader className="pb-2">
          <CardTitle className="text-base flex items-center gap-2">
            <FileText className="h-5 w-5 text-indigo-600" />
            Evidence Summary (For Regulatory)
          </CardTitle>
        </CardHeader>
        <CardContent className="pt-0">
          <div className="p-4 bg-muted/30 rounded-lg">
            <p className="text-sm">{evidenceSummary}</p>
            
            <div className="mt-4 space-y-2">
              <div className="flex items-center gap-2 text-sm">
                <ArrowRight className="h-4 w-4 text-muted-foreground" />
                <span>
                  <strong>Methodology:</strong> M1 (real+synthetic trained) evaluated on held-out real-only test set
                </span>
              </div>
              <div className="flex items-center gap-2 text-sm">
                <ArrowRight className="h-4 w-4 text-muted-foreground" />
                <span>
                  <strong>Baseline:</strong> M0 (real-only trained) provides comparison benchmark
                </span>
              </div>
              <div className="flex items-center gap-2 text-sm">
                <ArrowRight className="h-4 w-4 text-muted-foreground" />
                <span>
                  <strong>Criterion:</strong> M1 must match or exceed M0 on all category metrics
                </span>
              </div>
              <div className="flex items-center gap-2 text-sm">
                <ArrowRight className="h-4 w-4 text-muted-foreground" />
                <span>
                  <strong>Artifact Check:</strong> No synthetic-only patterns detected in feature activations
                </span>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default AblationProofTile;
