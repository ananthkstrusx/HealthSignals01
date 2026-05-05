/**
 * AIEstimationDisplay - Enforced component for AI-generated estimations
 * 
 * Platform-wide enforcement rules:
 * 1. All outputs labeled as "Estimated [Parameter] (AI Indicator)"
 * 2. Must display: value, classification, confidence, baseline/trend, disclaimer
 * 3. Will NOT render if classification missing or disclaimer not shown
 * 4. User alerts show classification + trend only (no raw numbers)
 * 5. Provider views show extended numeric detail
 */

import React from 'react';
import { 
  TrendingUp, 
  TrendingDown, 
  Minus, 
  HelpCircle, 
  AlertTriangle,
  Shield,
  Info
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip';
import { 
  AIEstimationData, 
  AI_ESTIMATION_DISCLAIMER,
  AI_ESTIMATION_DISCLAIMER_SHORT 
} from '@/types/aiEstimation';
import {
  validateAIEstimation,
  formatEstimationLabel,
  getClassificationDisplayText,
  getTrendDisplayText,
  getClassificationColor,
  getClassificationBgColor,
  formatConfidence,
  calculateBaselineComparison,
  canRenderEstimation
} from '@/services/aiEstimationEnforcement';
import { cn } from '@/lib/utils';

interface AIEstimationDisplayProps {
  data: AIEstimationData;
  /** Show extended provider view with confidence intervals and signal breakdown */
  isProviderView?: boolean;
  /** Compact mode for dashboard tiles */
  compact?: boolean;
  /** Custom class name */
  className?: string;
  /** Show full disclaimer or short version */
  fullDisclaimer?: boolean;
}

export function AIEstimationDisplay({
  data,
  isProviderView = false,
  compact = false,
  className,
  fullDisclaimer = false
}: AIEstimationDisplayProps) {
  // ENFORCEMENT: Do not render if validation fails
  if (!canRenderEstimation(data)) {
    const validation = validateAIEstimation(data);
    return (
      <Card className={cn('border-destructive/50 bg-destructive/5', className)}>
        <CardContent className="p-4">
          <div className="flex items-center gap-2 text-destructive">
            <AlertTriangle className="h-5 w-5" />
            <span className="font-medium">AI Estimation Cannot Be Displayed</span>
          </div>
          <ul className="mt-2 text-sm text-muted-foreground list-disc list-inside">
            {validation.errors.map((error, i) => (
              <li key={i}>{error}</li>
            ))}
          </ul>
        </CardContent>
      </Card>
    );
  }

  const TrendIcon = getTrendIconComponent(data.trend);
  const baselineChange = data.baseline 
    ? calculateBaselineComparison(data.value, data.baseline) 
    : null;

  if (compact) {
    return (
      <CompactEstimationDisplay 
        data={data} 
        className={className}
        isProviderView={isProviderView}
      />
    );
  }

  return (
    <Card className={cn('overflow-hidden', className)}>
      <CardHeader className="pb-2">
        <div className="flex items-center justify-between">
          <CardTitle className="text-base font-medium flex items-center gap-2">
            <Shield className="h-4 w-4 text-primary" />
            {formatEstimationLabel(data.parameter)}
          </CardTitle>
          <ConfidenceBadge confidence={data.confidence} />
        </div>
      </CardHeader>
      
      <CardContent className="space-y-4">
        {/* Main Value & Classification */}
        <div className="flex items-baseline justify-between">
          <div className="flex items-baseline gap-2">
            {isProviderView ? (
              <span className="text-3xl font-bold">{data.value}</span>
            ) : (
              <span className="text-3xl font-bold">
                {getClassificationDisplayText(data.classification)}
              </span>
            )}
            {isProviderView && (
              <span className="text-muted-foreground">{data.unit}</span>
            )}
          </div>
          
          <Badge 
            variant="outline" 
            className={cn(
              getClassificationBgColor(data.classification),
              getClassificationColor(data.classification),
              'border-0'
            )}
          >
            {getClassificationDisplayText(data.classification)}
          </Badge>
        </div>

        {/* Trend & Baseline Comparison */}
        {(data.trend || baselineChange !== null) && (
          <div className="flex items-center gap-4 text-sm">
            {data.trend && (
              <div className="flex items-center gap-1.5">
                <TrendIcon className={cn(
                  'h-4 w-4',
                  data.trend === 'improving' && 'text-green-500',
                  data.trend === 'declining' && 'text-red-500',
                  data.trend === 'stable' && 'text-muted-foreground'
                )} />
                <span className="text-muted-foreground">
                  {getTrendDisplayText(data.trend)}
                </span>
              </div>
            )}
            
            {baselineChange !== null && (
              <div className="text-muted-foreground">
                vs baseline: {baselineChange >= 0 ? '+' : ''}{baselineChange.toFixed(1)}%
              </div>
            )}
          </div>
        )}

        {/* Provider Extended View */}
        {isProviderView && data.providerExtended && (
          <ProviderExtendedView extended={data.providerExtended} />
        )}

        {/* Confidence Bar */}
        <div className="space-y-1">
          <div className="flex justify-between text-xs text-muted-foreground">
            <span>Confidence</span>
            <span>{formatConfidence(data.confidence)}</span>
          </div>
          <Progress 
            value={data.confidence * 100} 
            className="h-1.5"
          />
        </div>

        {/* MANDATORY Disclaimer */}
        <DisclaimerSection full={fullDisclaimer} />
      </CardContent>
    </Card>
  );
}

/** Compact display for dashboard tiles */
function CompactEstimationDisplay({
  data,
  className,
  isProviderView
}: {
  data: AIEstimationData;
  className?: string;
  isProviderView?: boolean;
}) {
  const TrendIcon = getTrendIconComponent(data.trend);

  return (
    <div className={cn(
      'rounded-lg border p-3 space-y-2',
      getClassificationBgColor(data.classification),
      className
    )}>
      <div className="flex items-center justify-between">
        <span className="text-xs font-medium text-muted-foreground flex items-center gap-1">
          <Shield className="h-3 w-3" />
          {formatEstimationLabel(data.parameter)}
        </span>
        <TooltipProvider>
          <Tooltip>
            <TooltipTrigger>
              <Badge variant="outline" className="text-xs">
                {formatConfidence(data.confidence)}
              </Badge>
            </TooltipTrigger>
            <TooltipContent>
              <p>AI Confidence Score</p>
            </TooltipContent>
          </Tooltip>
        </TooltipProvider>
      </div>

      <div className="flex items-center justify-between">
        <div className="flex items-baseline gap-1.5">
          {isProviderView ? (
            <>
              <span className="text-xl font-bold">{data.value}</span>
              <span className="text-xs text-muted-foreground">{data.unit}</span>
            </>
          ) : (
            <span className={cn('text-lg font-semibold', getClassificationColor(data.classification))}>
              {getClassificationDisplayText(data.classification)}
            </span>
          )}
        </div>

        {data.trend && (
          <TrendIcon className={cn(
            'h-4 w-4',
            data.trend === 'improving' && 'text-green-500',
            data.trend === 'declining' && 'text-red-500',
            data.trend === 'stable' && 'text-muted-foreground'
          )} />
        )}
      </div>

      {/* Compact disclaimer - always required */}
      <p className="text-[10px] text-muted-foreground/70 leading-tight">
        {AI_ESTIMATION_DISCLAIMER_SHORT}
      </p>
    </div>
  );
}

/** Provider extended data view */
function ProviderExtendedView({
  extended
}: {
  extended: NonNullable<AIEstimationData['providerExtended']>;
}) {
  return (
    <div className="rounded-md bg-muted/50 p-3 space-y-2 text-sm">
      <div className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
        <Info className="h-3 w-3" />
        Provider Extended Data
      </div>
      
      {extended.confidenceInterval && (
        <div className="flex justify-between">
          <span className="text-muted-foreground">95% CI:</span>
          <span>{extended.confidenceInterval[0].toFixed(1)} - {extended.confidenceInterval[1].toFixed(1)}</span>
        </div>
      )}
      
      {extended.rawSignalQuality !== undefined && (
        <div className="flex justify-between">
          <span className="text-muted-foreground">Signal Quality:</span>
          <span>{(extended.rawSignalQuality * 100).toFixed(0)}%</span>
        </div>
      )}
      
      {extended.signalBreakdown && (
        <div className="space-y-1">
          <span className="text-muted-foreground">Signal Breakdown:</span>
          <div className="grid grid-cols-2 gap-1 text-xs">
            {Object.entries(extended.signalBreakdown).map(([key, value]) => (
              <div key={key} className="flex justify-between">
                <span className="capitalize">{key}:</span>
                <span>{typeof value === 'number' ? value.toFixed(2) : value}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

/** Confidence badge component */
function ConfidenceBadge({ confidence }: { confidence: number }) {
  const level = confidence >= 0.8 ? 'high' : confidence >= 0.5 ? 'medium' : 'low';
  
  return (
    <TooltipProvider>
      <Tooltip>
        <TooltipTrigger>
          <Badge 
            variant="outline"
            className={cn(
              level === 'high' && 'border-green-500/50 text-green-600 bg-green-500/10',
              level === 'medium' && 'border-amber-500/50 text-amber-600 bg-amber-500/10',
              level === 'low' && 'border-red-500/50 text-red-600 bg-red-500/10'
            )}
          >
            {formatConfidence(confidence)}
          </Badge>
        </TooltipTrigger>
        <TooltipContent>
          <p>AI Confidence: {level === 'high' ? 'High' : level === 'medium' ? 'Medium' : 'Low'}</p>
        </TooltipContent>
      </Tooltip>
    </TooltipProvider>
  );
}

/** Mandatory disclaimer section */
function DisclaimerSection({ full = false }: { full?: boolean }) {
  return (
    <div className="rounded-md bg-amber-500/5 border border-amber-500/20 p-2">
      <div className="flex gap-2">
        <AlertTriangle className="h-4 w-4 text-amber-600 shrink-0 mt-0.5" />
        <p className="text-xs text-amber-700 dark:text-amber-400">
          {full ? AI_ESTIMATION_DISCLAIMER : AI_ESTIMATION_DISCLAIMER_SHORT}
        </p>
      </div>
    </div>
  );
}

/** Get trend icon component */
function getTrendIconComponent(trend?: string) {
  switch (trend) {
    case 'improving':
      return TrendingUp;
    case 'declining':
      return TrendingDown;
    case 'stable':
      return Minus;
    default:
      return HelpCircle;
  }
}

export default AIEstimationDisplay;
