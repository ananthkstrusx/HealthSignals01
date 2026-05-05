/**
 * ABSE Quality Indicator Component
 * 
 * Displays the quality scores and stabilization status from ABSE.
 * Shows confidence, stability, coherence, and environment scores.
 */

import React from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertDescription } from '@/components/ui/alert';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip';
import {
  Shield,
  Activity,
  Brain,
  Sun,
  TrendingUp,
  AlertTriangle,
  CheckCircle2,
  Info,
} from 'lucide-react';
import type { StabilizedBiomarkerOutput } from '@/hooks/biomarkers/useABSE';

interface ABSEQualityIndicatorProps {
  result: StabilizedBiomarkerOutput | null;
  showDetailed?: boolean;
  className?: string;
}

export const ABSEQualityIndicator: React.FC<ABSEQualityIndicatorProps> = ({
  result,
  showDetailed = false,
  className = '',
}) => {
  if (!result) {
    return (
      <div className={`text-center text-muted-foreground p-4 ${className}`}>
        <Info className="h-8 w-8 mx-auto mb-2 opacity-50" />
        <p className="text-sm">No stabilization data available</p>
      </div>
    );
  }

  const { scores, corrections_applied, coherence_violations, processing_time_ms, abse_version } = result;

  const getScoreColor = (score: number) => {
    if (score >= 0.8) return 'text-green-500';
    if (score >= 0.6) return 'text-blue-500';
    if (score >= 0.4) return 'text-yellow-500';
    return 'text-red-500';
  };

  const getScoreProgressColor = (score: number) => {
    if (score >= 0.8) return 'bg-green-500';
    if (score >= 0.6) return 'bg-blue-500';
    if (score >= 0.4) return 'bg-yellow-500';
    return 'bg-red-500';
  };

  const getQualityBadge = () => {
    const score = scores.overall_quality_score;
    if (score >= 0.8) return { label: 'Excellent', variant: 'default' as const, icon: CheckCircle2 };
    if (score >= 0.6) return { label: 'Good', variant: 'secondary' as const, icon: CheckCircle2 };
    if (score >= 0.4) return { label: 'Fair', variant: 'outline' as const, icon: AlertTriangle };
    return { label: 'Poor', variant: 'destructive' as const, icon: AlertTriangle };
  };

  const qualityBadge = getQualityBadge();
  const QualityIcon = qualityBadge.icon;

  const ScoreItem = ({
    label,
    value,
    icon: Icon,
    tooltip,
  }: {
    label: string;
    value: number;
    icon: React.ElementType;
    tooltip: string;
  }) => (
    <TooltipProvider>
      <Tooltip>
        <TooltipTrigger asChild>
          <div className="space-y-1">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1.5">
                <Icon className={`h-3.5 w-3.5 ${getScoreColor(value)}`} />
                <span className="text-xs text-muted-foreground">{label}</span>
              </div>
              <span className={`text-xs font-medium ${getScoreColor(value)}`}>
                {(value * 100).toFixed(0)}%
              </span>
            </div>
            <Progress
              value={value * 100}
              className="h-1.5"
              style={{
                '--progress-foreground': getScoreProgressColor(value),
              } as React.CSSProperties}
            />
          </div>
        </TooltipTrigger>
        <TooltipContent>
          <p className="text-xs">{tooltip}</p>
        </TooltipContent>
      </Tooltip>
    </TooltipProvider>
  );

  if (!showDetailed) {
    // Compact view
    return (
      <div className={`flex items-center gap-2 ${className}`}>
        <Badge variant={qualityBadge.variant} className="gap-1">
          <QualityIcon className="h-3 w-3" />
          {qualityBadge.label}
        </Badge>
        <span className="text-xs text-muted-foreground">
          {(scores.overall_quality_score * 100).toFixed(0)}% quality
        </span>
        {coherence_violations.length > 0 && (
          <TooltipProvider>
            <Tooltip>
              <TooltipTrigger>
                <AlertTriangle className="h-4 w-4 text-yellow-500" />
              </TooltipTrigger>
              <TooltipContent>
                <p className="text-xs">
                  {coherence_violations.length} coherence {coherence_violations.length === 1 ? 'issue' : 'issues'} detected
                </p>
              </TooltipContent>
            </Tooltip>
          </TooltipProvider>
        )}
      </div>
    );
  }

  // Detailed view
  return (
    <Card className={className}>
      <CardHeader className="pb-2">
        <div className="flex items-center justify-between">
          <CardTitle className="text-sm flex items-center gap-2">
            <Shield className="h-4 w-4 text-primary" />
            ABSE Quality Analysis
          </CardTitle>
          <Badge variant={qualityBadge.variant} className="gap-1">
            <QualityIcon className="h-3 w-3" />
            {qualityBadge.label}
          </Badge>
        </div>
        <CardDescription className="text-xs">
          AI Biomarkers Stability Engine v{abse_version}
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Score Grid */}
        <div className="grid grid-cols-2 gap-3">
          <ScoreItem
            label="Confidence"
            value={scores.confidence_score}
            icon={Shield}
            tooltip="How confident the system is in the biomarker values"
          />
          <ScoreItem
            label="Stability"
            value={scores.stability_score}
            icon={Activity}
            tooltip="How stable the readings are compared to your history"
          />
          <ScoreItem
            label="Coherence"
            value={scores.coherence_score}
            icon={Brain}
            tooltip="How physiologically consistent the values are"
          />
          <ScoreItem
            label="Environment"
            value={scores.environment_score}
            icon={Sun}
            tooltip="Quality of lighting and scanning conditions"
          />
        </div>

        {/* Overall Quality */}
        <div className="space-y-1.5 pt-2 border-t">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium">Overall Quality</span>
            <span className={`text-lg font-bold ${getScoreColor(scores.overall_quality_score)}`}>
              {(scores.overall_quality_score * 100).toFixed(0)}%
            </span>
          </div>
          <Progress
            value={scores.overall_quality_score * 100}
            className="h-2"
          />
        </div>

        {/* Coherence Violations */}
        {coherence_violations.length > 0 && (
          <Alert className="py-2 border-yellow-500 bg-yellow-50 dark:bg-yellow-950">
            <AlertTriangle className="h-4 w-4" />
            <AlertDescription className="text-xs">
              <span className="font-medium">Coherence Issues:</span>
              <ul className="mt-1 list-disc list-inside">
                {coherence_violations.slice(0, 3).map((v, i) => (
                  <li key={i} className="truncate">{v}</li>
                ))}
              </ul>
            </AlertDescription>
          </Alert>
        )}

        {/* Corrections Applied */}
        {corrections_applied.length > 0 && (
          <div className="text-xs text-muted-foreground">
            <div className="flex items-center gap-1 mb-1">
              <TrendingUp className="h-3 w-3" />
              <span className="font-medium">{corrections_applied.length} corrections applied</span>
            </div>
            <div className="text-xs opacity-70">
              {corrections_applied.slice(0, 2).map((c, i) => (
                <div key={i} className="truncate">{c}</div>
              ))}
              {corrections_applied.length > 2 && (
                <div>+{corrections_applied.length - 2} more</div>
              )}
            </div>
          </div>
        )}

        {/* Processing Time */}
        <div className="text-xs text-muted-foreground text-right pt-2 border-t">
          Processed in {processing_time_ms}ms
        </div>
      </CardContent>
    </Card>
  );
};

export default ABSEQualityIndicator;
