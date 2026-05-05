/**
 * DataQualityPanel Component
 * Shows longitudinal data completeness and coverage metrics
 */

import { Database, CheckCircle2, AlertCircle, TrendingUp, BarChart3 } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { cn } from '@/lib/utils';
import { DataQualityMetrics } from '@/hooks/useCTMData';

interface DataQualityPanelProps {
  metrics: DataQualityMetrics[];
  className?: string;
}

const getCoverageColor = (coverage: number) => {
  if (coverage >= 90) return 'bg-emerald-500';
  if (coverage >= 70) return 'bg-blue-500';
  if (coverage >= 50) return 'bg-amber-500';
  return 'bg-red-500';
};

const getCoverageStatus = (coverage: number) => {
  if (coverage >= 90) return { label: 'Excellent', color: 'text-emerald-600' };
  if (coverage >= 70) return { label: 'Good', color: 'text-blue-600' };
  if (coverage >= 50) return { label: 'Fair', color: 'text-amber-600' };
  return { label: 'Low', color: 'text-red-600' };
};

export const DataQualityPanel = ({
  metrics,
  className,
}: DataQualityPanelProps) => {
  // Use the most recent metrics
  const latestMetrics = metrics[0];

  const coverageItems = latestMetrics ? [
    { label: 'Vitals', value: Number(latestMetrics.vitals_coverage) || 0 },
    { label: 'Biomarkers', value: Number(latestMetrics.biomarkers_coverage) || 0 },
    { label: 'Imaging', value: Number(latestMetrics.imaging_coverage) || 0 },
    { label: 'Lab Results', value: Number(latestMetrics.lab_results_coverage) || 0 },
  ] : [];

  const completeness = latestMetrics ? Number(latestMetrics.completeness_percentage) : 0;
  const adherence = latestMetrics ? Number(latestMetrics.adherence_rate) : 0;
  const qualityScore = latestMetrics ? Number(latestMetrics.quality_score) : 0;
  const missingCount = latestMetrics ? latestMetrics.missing_data_count : 0;
  const status = getCoverageStatus(completeness);

  return (
    <Card className={cn("border-border/50", className)}>
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <CardTitle className="text-sm font-medium flex items-center gap-2">
            <Database className="h-4 w-4 text-primary" />
            Data Quality & Completeness
          </CardTitle>
          {latestMetrics && (
            <Badge variant="outline" className={cn("text-xs", status.color)}>
              {status.label}
            </Badge>
          )}
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        {!latestMetrics ? (
          <div className="text-center py-6 text-muted-foreground">
            <BarChart3 className="h-8 w-8 mx-auto mb-2 opacity-50" />
            <p className="text-sm">No quality metrics available</p>
            <p className="text-xs">Metrics will appear as data is collected</p>
          </div>
        ) : (
          <>
            {/* Overall Completeness */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-sm">Longitudinal Completeness</span>
                <span className="text-lg font-bold">{completeness.toFixed(1)}%</span>
              </div>
              <Progress value={completeness} className="h-2" />
            </div>

            {/* Coverage by Modality */}
            <div className="space-y-3 pt-2">
              <p className="text-xs text-muted-foreground font-medium">Coverage by Diagnostic Modality</p>
              {coverageItems.map((item, index) => (
                <div key={index} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-muted-foreground">{item.label}</span>
                    <span className="font-medium">{item.value.toFixed(1)}%</span>
                  </div>
                  <div className="h-1.5 bg-muted rounded-full overflow-hidden">
                    <div 
                      className={cn("h-full rounded-full transition-all", getCoverageColor(item.value))}
                      style={{ width: `${item.value}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>

            {/* Indicators */}
            <div className="grid grid-cols-3 gap-2 pt-2">
              <TooltipProvider>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <div className="p-2 bg-muted/30 rounded-lg text-center">
                      <TrendingUp className="h-4 w-4 mx-auto mb-1 text-muted-foreground" />
                      <p className="text-sm font-semibold">{adherence.toFixed(1)}%</p>
                      <p className="text-xs text-muted-foreground">Adherence</p>
                    </div>
                  </TooltipTrigger>
                  <TooltipContent>
                    <p className="text-xs">Protocol adherence rate</p>
                  </TooltipContent>
                </Tooltip>
              </TooltipProvider>

              <TooltipProvider>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <div className="p-2 bg-muted/30 rounded-lg text-center">
                      <AlertCircle className={cn(
                        "h-4 w-4 mx-auto mb-1",
                        missingCount > 0 ? "text-amber-500" : "text-muted-foreground"
                      )} />
                      <p className="text-sm font-semibold">{missingCount}</p>
                      <p className="text-xs text-muted-foreground">Missing</p>
                    </div>
                  </TooltipTrigger>
                  <TooltipContent>
                    <p className="text-xs">Missing data points</p>
                  </TooltipContent>
                </Tooltip>
              </TooltipProvider>

              <TooltipProvider>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <div className="p-2 bg-muted/30 rounded-lg text-center">
                      <CheckCircle2 className="h-4 w-4 mx-auto mb-1 text-muted-foreground" />
                      <p className="text-sm font-semibold">{qualityScore.toFixed(1)}</p>
                      <p className="text-xs text-muted-foreground">Quality</p>
                    </div>
                  </TooltipTrigger>
                  <TooltipContent>
                    <p className="text-xs">Overall quality score</p>
                  </TooltipContent>
                </Tooltip>
              </TooltipProvider>
            </div>

            {/* Last Computed */}
            <div className="flex items-center justify-between pt-2 border-t border-border/30 text-xs text-muted-foreground">
              <span>Last computed</span>
              <span>{new Date(latestMetrics.computed_at).toLocaleString()}</span>
            </div>
          </>
        )}
      </CardContent>
    </Card>
  );
};

export default DataQualityPanel;
