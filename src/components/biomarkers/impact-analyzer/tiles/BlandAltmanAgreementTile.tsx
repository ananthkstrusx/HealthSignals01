/**
 * Bland-Altman Parameter Agreement Tile
 * Main dashboard for viewing all 37 parameter B-A plots across 7 categories
 */

import React, { useState, useMemo } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import {
  Activity, FlaskConical, Zap, Droplets, Moon, Brain, BarChart3,
  CheckCircle, AlertTriangle, XCircle, ChevronLeft, Table2, LayoutGrid,
  GitCompare
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { BlandAltmanAgreementResult, BlandAltmanCategory, CategoryAgreementSummary } from '@/types/syntheticImpactAnalyzer';
import BlandAltmanParameterChart from '../charts/BlandAltmanParameterChart';

interface BlandAltmanAgreementTileProps {
  data: BlandAltmanAgreementResult;
}

const categoryIcons: Record<BlandAltmanCategory, React.ElementType> = {
  vitals: Activity,
  metabolic: FlaskConical,
  electrolytes: Zap,
  renal: Droplets,
  circadian: Moon,
  neuro: Brain,
  indices: BarChart3,
};

const categoryColors: Record<BlandAltmanCategory, string> = {
  vitals: 'text-red-600 bg-red-50 border-red-200 hover:bg-red-100',
  metabolic: 'text-amber-600 bg-amber-50 border-amber-200 hover:bg-amber-100',
  electrolytes: 'text-yellow-600 bg-yellow-50 border-yellow-200 hover:bg-yellow-100',
  renal: 'text-blue-600 bg-blue-50 border-blue-200 hover:bg-blue-100',
  circadian: 'text-purple-600 bg-purple-50 border-purple-200 hover:bg-purple-100',
  neuro: 'text-pink-600 bg-pink-50 border-pink-200 hover:bg-pink-100',
  indices: 'text-indigo-600 bg-indigo-50 border-indigo-200 hover:bg-indigo-100',
};

const verdictConfig = {
  pass: { icon: CheckCircle, color: 'text-green-600', bgColor: 'bg-green-100 border-green-300' },
  review: { icon: AlertTriangle, color: 'text-amber-600', bgColor: 'bg-amber-100 border-amber-300' },
  fail: { icon: XCircle, color: 'text-red-600', bgColor: 'bg-red-100 border-red-300' },
};

export const BlandAltmanAgreementTile: React.FC<BlandAltmanAgreementTileProps> = ({ data }) => {
  const [selectedCategory, setSelectedCategory] = useState<BlandAltmanCategory | null>(null);
  const [viewMode, setViewMode] = useState<'grid' | 'table'>('grid');

  const VerdictIcon = verdictConfig[data.overallVerdict].icon;

  // Filter parameters by selected category
  const filteredParameters = useMemo(() => {
    if (!selectedCategory) return data.parameters;
    return data.parameters.filter(p => p.category === selectedCategory);
  }, [data.parameters, selectedCategory]);

  // Render category tile
  const renderCategoryTile = (summary: CategoryAgreementSummary) => {
    const Icon = categoryIcons[summary.category];
    const colorClass = categoryColors[summary.category];
    const verdict = verdictConfig[summary.verdict];
    
    return (
      <button
        key={summary.category}
        onClick={() => setSelectedCategory(summary.category)}
        className={cn(
          'flex flex-col items-center justify-center p-3 rounded-lg border-2 transition-all',
          'min-h-[90px] text-center touch-manipulation',
          'focus:outline-none focus:ring-2 focus:ring-offset-2',
          colorClass,
          selectedCategory === summary.category && 'ring-2 ring-offset-2'
        )}
      >
        <Icon className="h-5 w-5 mb-1" />
        <span className="text-xs font-semibold">{summary.label}</span>
        <span className="text-[10px] text-muted-foreground">
          {summary.parameterCount} parameters
        </span>
        <div className="flex items-center gap-1 mt-1">
          <verdict.icon className={cn('h-3 w-3', verdict.color)} />
          <span className="text-[10px] font-medium">
            {summary.passCount}/{summary.parameterCount}
          </span>
        </div>
      </button>
    );
  };

  // Render summary table row
  const renderTableRow = (param: typeof data.parameters[0]) => {
    const verdict = verdictConfig[param.flag];
    return (
      <tr key={param.key} className="border-b last:border-0">
        <td className="py-2 px-2 text-sm font-medium">{param.name}</td>
        <td className="py-2 px-2 text-sm text-center">{param.sampleSize}</td>
        <td className="py-2 px-2 text-sm text-center">
          {param.meanDifference > 0 ? '+' : ''}{param.meanDifference.toFixed(3)}
        </td>
        <td className="py-2 px-2 text-sm text-center">
          ±{((param.upperLoA - param.lowerLoA) / 2).toFixed(3)}
        </td>
        <td className="py-2 px-2 text-sm text-center">
          {param.heteroscedasticityDetected ? param.trendSlope.toFixed(3) : '–'}
        </td>
        <td className="py-2 px-2 text-sm text-center">
          {param.subgroupWidening.some(s => s.flagged) 
            ? param.subgroupWidening.find(s => s.flagged)?.subgroup.slice(0, 8) 
            : '–'}
        </td>
        <td className="py-2 px-2 text-center">
          <Badge variant="outline" className={cn('text-xs', verdict.bgColor, verdict.color)}>
            {param.flag.toUpperCase()}
          </Badge>
        </td>
      </tr>
    );
  };

  return (
    <Card className="border-indigo-200">
      <CardHeader className="pb-3">
        <div className="flex flex-col sm:flex-row sm:items-center gap-3">
          <div className="flex items-center gap-2">
            <GitCompare className="h-5 w-5 text-indigo-600" />
            <CardTitle className="text-base">Bland-Altman Parameter Agreement</CardTitle>
          </div>
          <div className="flex items-center gap-2 flex-wrap ml-auto">
            <Badge 
              variant="outline" 
              className={cn('text-sm font-bold', verdictConfig[data.overallVerdict].bgColor)}
            >
              <VerdictIcon className={cn('h-3.5 w-3.5 mr-1', verdictConfig[data.overallVerdict].color)} />
              {data.overallVerdict.toUpperCase()}
            </Badge>
            <Badge variant="outline" className="text-xs">
              {data.overallPassCount}/{data.parameters.length} PASS
            </Badge>
            {data.overallReviewCount > 0 && (
              <Badge variant="outline" className="text-xs text-amber-600 border-amber-300">
                {data.overallReviewCount} REVIEW
              </Badge>
            )}
            {data.overallFailCount > 0 && (
              <Badge variant="outline" className="text-xs text-red-600 border-red-300">
                {data.overallFailCount} FAIL
              </Badge>
            )}
          </div>
        </div>
      </CardHeader>

      <CardContent className="space-y-4">
        {/* Category navigation or back button */}
        {selectedCategory ? (
          <div className="flex items-center gap-2">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setSelectedCategory(null)}
              className="gap-1"
            >
              <ChevronLeft className="h-4 w-4" />
              Back to Categories
            </Button>
            <Badge className={cn('text-sm', categoryColors[selectedCategory])}>
              {data.categorySummaries.find(c => c.category === selectedCategory)?.label}
            </Badge>
            <div className="ml-auto flex gap-1">
              <Button
                variant={viewMode === 'grid' ? 'secondary' : 'ghost'}
                size="sm"
                onClick={() => setViewMode('grid')}
              >
                <LayoutGrid className="h-4 w-4" />
              </Button>
              <Button
                variant={viewMode === 'table' ? 'secondary' : 'ghost'}
                size="sm"
                onClick={() => setViewMode('table')}
              >
                <Table2 className="h-4 w-4" />
              </Button>
            </div>
          </div>
        ) : (
          <>
            {/* Category grid */}
            <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2">
              {data.categorySummaries.map(renderCategoryTile)}
            </div>

            {/* Quick summary */}
            <div className="bg-muted/30 rounded-lg p-3 text-sm">
              <p className="text-muted-foreground">
                <strong>37 parameters</strong> analyzed across 7 clinical domains.
                {data.overallVerdict === 'pass' && ' All parameters within clinical thresholds.'}
                {data.overallVerdict === 'review' && ` ${data.overallReviewCount} parameter(s) require review for potential bias.`}
                {data.overallVerdict === 'fail' && ` ${data.overallFailCount} parameter(s) exceed clinical bias thresholds.`}
              </p>
            </div>

            {/* View mode toggle for all parameters */}
            <div className="flex justify-end gap-1">
              <Button
                variant={viewMode === 'grid' ? 'secondary' : 'ghost'}
                size="sm"
                onClick={() => { setSelectedCategory(null); setViewMode('grid'); }}
              >
                <LayoutGrid className="h-4 w-4 mr-1" />
                Charts
              </Button>
              <Button
                variant={viewMode === 'table' ? 'secondary' : 'ghost'}
                size="sm"
                onClick={() => { setSelectedCategory(null); setViewMode('table'); }}
              >
                <Table2 className="h-4 w-4 mr-1" />
                Table
              </Button>
            </div>
          </>
        )}

        {/* Content: Grid or Table view */}
        {viewMode === 'grid' ? (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {filteredParameters.map(param => (
              <BlandAltmanParameterChart key={param.key} data={param} compact />
            ))}
          </div>
        ) : (
          <ScrollArea className="h-[500px]">
            <table className="w-full text-left">
              <thead className="sticky top-0 bg-muted/80 backdrop-blur">
                <tr className="border-b">
                  <th className="py-2 px-2 text-xs font-semibold">Parameter</th>
                  <th className="py-2 px-2 text-xs font-semibold text-center">n</th>
                  <th className="py-2 px-2 text-xs font-semibold text-center">Bias</th>
                  <th className="py-2 px-2 text-xs font-semibold text-center">95% LoA</th>
                  <th className="py-2 px-2 text-xs font-semibold text-center">Trend</th>
                  <th className="py-2 px-2 text-xs font-semibold text-center">Subgroup</th>
                  <th className="py-2 px-2 text-xs font-semibold text-center">Flag</th>
                </tr>
              </thead>
              <tbody>
                {filteredParameters.map(renderTableRow)}
              </tbody>
            </table>
          </ScrollArea>
        )}

        {/* Regulatory footer */}
        <div className="text-xs text-muted-foreground border-t pt-3 mt-4">
          <p>
            <strong>Traceability:</strong> Synthetic Proportion {(data.syntheticProportion * 100).toFixed(0)}% | 
            Phase 1: M0 vs M1 comparison | 
            Clinical thresholds based on FDA/ISO guidelines
          </p>
          <p className="mt-1 italic">
            AI Estimate – Not for Diagnostics. Used solely for parameter stability assessment.
          </p>
        </div>
      </CardContent>
    </Card>
  );
};

export default BlandAltmanAgreementTile;
