/**
 * Context Maturity Panel
 * Displays historical data accumulation and consistency indicators
 * Read-only, data-driven only - no model training
 */

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { Badge } from '@/components/ui/badge';
import { Layers, Database, CheckCircle2 } from 'lucide-react';
import { useTwinBaseline } from '@/pages/ai/twinsphere/hooks/useTwinBaseline';
import { cn } from '@/lib/utils';

interface ContextMaturityPanelProps {
  className?: string;
}

export const ContextMaturityPanel = ({ className }: ContextMaturityPanelProps) => {
  const baseline = useTwinBaseline();
  
  // Context depth based on scan count and time coverage
  const contextDepth = Math.min(100, baseline.scanCount * 8);
  const historicalCoverage = Math.min(100, baseline.daysSinceFirstScan * 3.5);
  
  // Consistency score based on data availability
  const consistencyScore = baseline.hasMinimumData 
    ? Math.min(100, 40 + baseline.baselineConfidence * 0.6)
    : baseline.baselineConfidence * 0.4;

  const getDepthLabel = (depth: number) => {
    if (depth >= 80) return 'Deep';
    if (depth >= 50) return 'Moderate';
    if (depth >= 20) return 'Shallow';
    return 'Minimal';
  };

  const getCoverageLabel = (coverage: number) => {
    if (coverage >= 80) return 'Extensive';
    if (coverage >= 50) return 'Substantial';
    if (coverage >= 20) return 'Partial';
    return 'Initial';
  };

  return (
    <Card className={cn("border-primary/20", className)}>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center gap-2 text-base">
          <div className="p-1.5 rounded-lg bg-primary/10">
            <Layers className="h-4 w-4 text-primary" />
          </div>
          Context Maturity
          <Badge variant="outline" className="ml-auto text-xs font-normal">
            Read-Only
          </Badge>
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Context Depth */}
        <div className="space-y-2">
          <div className="flex items-center justify-between text-sm">
            <span className="flex items-center gap-2 text-muted-foreground">
              <Database className="h-3.5 w-3.5" />
              Context Depth
            </span>
            <Badge variant={contextDepth >= 50 ? "default" : "secondary"} className="text-xs">
              {getDepthLabel(contextDepth)}
            </Badge>
          </div>
          <Progress value={contextDepth} className="h-2" />
          <p className="text-xs text-muted-foreground">
            {baseline.scanCount} observation{baseline.scanCount !== 1 ? 's' : ''} accumulated
          </p>
        </div>

        {/* Historical Coverage */}
        <div className="space-y-2">
          <div className="flex items-center justify-between text-sm">
            <span className="text-muted-foreground">Historical Coverage</span>
            <Badge variant={historicalCoverage >= 50 ? "default" : "secondary"} className="text-xs">
              {getCoverageLabel(historicalCoverage)}
            </Badge>
          </div>
          <Progress value={historicalCoverage} className="h-2" />
          <p className="text-xs text-muted-foreground">
            {baseline.daysSinceFirstScan} day{baseline.daysSinceFirstScan !== 1 ? 's' : ''} of longitudinal data
          </p>
        </div>

        {/* Consistency Indicator */}
        <div className="pt-2 border-t border-border/50">
          <div className="flex items-center justify-between">
            <span className="text-sm text-muted-foreground flex items-center gap-2">
              <CheckCircle2 className="h-3.5 w-3.5" />
              Data Consistency
            </span>
            <span className="text-sm font-medium">{consistencyScore.toFixed(0)}%</span>
          </div>
          <p className="text-xs text-muted-foreground mt-1">
            Based on observation frequency and completeness
          </p>
        </div>
      </CardContent>
    </Card>
  );
};
