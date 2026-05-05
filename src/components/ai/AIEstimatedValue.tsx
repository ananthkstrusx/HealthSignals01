/**
 * AIEstimatedValue - Platform-wide component for displaying AI-generated estimations
 * Enforces mandatory labeling, disclaimers, and prevents diagnostic language
 */

import React from 'react';
import { Shield, AlertTriangle, TrendingUp, TrendingDown, Minus } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { AI_ESTIMATION_DISCLAIMER_SHORT } from '@/types/aiEstimation';
import type { AIClassification, TrendDirection } from '@/types/aiEstimation';

interface AIEstimatedValueProps {
  /** Parameter name (e.g., "Heart Rate", "Glucose") */
  parameter: string;
  /** The numeric value to display */
  value: number | string;
  /** Unit of measurement */
  unit?: string;
  /** Classification level */
  classification?: AIClassification;
  /** Confidence score 0-1 */
  confidence?: number;
  /** Trend direction */
  trend?: TrendDirection;
  /** Baseline value for comparison */
  baseline?: number;
  /** Size variant */
  size?: 'sm' | 'md' | 'lg' | 'xl';
  /** Show inline disclaimer */
  showDisclaimer?: boolean;
  /** Is this a provider/clinician view (can show extended details) */
  isProviderView?: boolean;
  /** Custom className */
  className?: string;
  /** Icon to display */
  icon?: React.ReactNode;
}

const getClassificationColor = (classification?: AIClassification): string => {
  switch (classification) {
    case 'high': return 'text-destructive';
    case 'moderate': return 'text-amber-600 dark:text-amber-400';
    case 'low': return 'text-blue-600 dark:text-blue-400';
    case 'normal': return 'text-emerald-600 dark:text-emerald-400';
    default: return 'text-foreground';
  }
};

const getClassificationBadge = (classification?: AIClassification): { bg: string; text: string } => {
  switch (classification) {
    case 'high': return { bg: 'bg-destructive/10 border-destructive/30', text: 'text-destructive' };
    case 'moderate': return { bg: 'bg-amber-500/10 border-amber-500/30', text: 'text-amber-600 dark:text-amber-400' };
    case 'low': return { bg: 'bg-blue-500/10 border-blue-500/30', text: 'text-blue-600 dark:text-blue-400' };
    case 'normal': return { bg: 'bg-emerald-500/10 border-emerald-500/30', text: 'text-emerald-600 dark:text-emerald-400' };
    default: return { bg: 'bg-muted', text: 'text-muted-foreground' };
  }
};

const getConfidenceBadge = (confidence?: number): { bg: string; text: string; label: string } => {
  if (!confidence) return { bg: 'bg-muted', text: 'text-muted-foreground', label: '--' };
  if (confidence >= 0.8) return { bg: 'bg-emerald-500/10 border-emerald-500/30', text: 'text-emerald-600', label: `${Math.round(confidence * 100)}%` };
  if (confidence >= 0.6) return { bg: 'bg-amber-500/10 border-amber-500/30', text: 'text-amber-600', label: `${Math.round(confidence * 100)}%` };
  return { bg: 'bg-destructive/10 border-destructive/30', text: 'text-destructive', label: `${Math.round(confidence * 100)}%` };
};

const getSizeClasses = (size: 'sm' | 'md' | 'lg' | 'xl') => {
  switch (size) {
    case 'sm': return { value: 'text-lg font-semibold', unit: 'text-xs', label: 'text-[10px]' };
    case 'md': return { value: 'text-2xl font-bold', unit: 'text-sm', label: 'text-xs' };
    case 'lg': return { value: 'text-3xl font-bold', unit: 'text-sm', label: 'text-xs' };
    case 'xl': return { value: 'text-4xl font-bold', unit: 'text-base', label: 'text-sm' };
  }
};

const TrendIcon: React.FC<{ trend?: TrendDirection; className?: string }> = ({ trend, className }) => {
  switch (trend) {
    case 'improving': return <TrendingUp className={`${className} text-emerald-500`} />;
    case 'declining': return <TrendingDown className={`${className} text-destructive`} />;
    case 'stable': return <Minus className={`${className} text-muted-foreground`} />;
    default: return null;
  }
};

export const AIEstimatedValue: React.FC<AIEstimatedValueProps> = ({
  parameter,
  value,
  unit,
  classification,
  confidence,
  trend,
  baseline,
  size = 'lg',
  showDisclaimer = true,
  isProviderView = false,
  className = '',
  icon
}) => {
  const sizeClasses = getSizeClasses(size);
  const classColors = getClassificationBadge(classification);
  const confBadge = getConfidenceBadge(confidence);

  return (
    <div className={`space-y-1 ${className}`}>
      {/* AI Estimation Label */}
      <div className="flex items-center gap-1.5 flex-wrap">
        <TooltipProvider>
          <Tooltip>
            <TooltipTrigger asChild>
              <div className="flex items-center gap-1">
                <Shield className="h-3 w-3 text-primary/70" />
                <span className={`${sizeClasses.label} text-muted-foreground font-medium`}>
                  Estimated {parameter} (AI Indicator)
                </span>
              </div>
            </TooltipTrigger>
            <TooltipContent side="top" className="max-w-xs">
              <p className="text-xs">{AI_ESTIMATION_DISCLAIMER_SHORT}</p>
            </TooltipContent>
          </Tooltip>
        </TooltipProvider>
        {icon && <span className="ml-1">{icon}</span>}
      </div>

      {/* Value Display */}
      <div className="flex items-end gap-2">
        <span className={`${sizeClasses.value} ${getClassificationColor(classification)}`}>
          {typeof value === 'number' ? value.toFixed(1) : value}
        </span>
        {unit && (
          <span className={`${sizeClasses.unit} text-muted-foreground pb-1`}>{unit}</span>
        )}
        {trend && <TrendIcon trend={trend} className="h-4 w-4 mb-1" />}
      </div>

      {/* Classification & Confidence Badges */}
      <div className="flex items-center gap-2 flex-wrap">
        {classification && (
          <Badge variant="outline" className={`text-[10px] ${classColors.bg} ${classColors.text}`}>
            {classification.charAt(0).toUpperCase() + classification.slice(1)}
          </Badge>
        )}
        {confidence !== undefined && (
          <Badge variant="outline" className={`text-[10px] ${confBadge.bg} ${confBadge.text}`}>
            Conf: {confBadge.label}
          </Badge>
        )}
        {baseline !== undefined && isProviderView && (
          <Badge variant="outline" className="text-[10px] bg-muted">
            Baseline: {baseline}
          </Badge>
        )}
      </div>

      {/* Inline Disclaimer */}
      {showDisclaimer && (
        <div className="flex items-start gap-1 mt-1">
          <AlertTriangle className="h-2.5 w-2.5 text-amber-500 shrink-0 mt-0.5" />
          <p className="text-[9px] text-amber-600 dark:text-amber-400 leading-tight">
            AI estimation only. Not a diagnosis.
          </p>
        </div>
      )}
    </div>
  );
};

/**
 * Compact inline AI indicator badge for use in tables/lists
 */
export const AIIndicatorBadge: React.FC<{ className?: string }> = ({ className }) => (
  <TooltipProvider>
    <Tooltip>
      <TooltipTrigger asChild>
        <Badge variant="outline" className={`text-[9px] px-1.5 py-0 h-4 bg-primary/5 border-primary/20 ${className}`}>
          <Shield className="h-2.5 w-2.5 mr-0.5 text-primary/70" />
          AI Est.
        </Badge>
      </TooltipTrigger>
      <TooltipContent side="top" className="max-w-xs">
        <p className="text-xs">{AI_ESTIMATION_DISCLAIMER_SHORT}</p>
      </TooltipContent>
    </Tooltip>
  </TooltipProvider>
);

/**
 * Disclaimer banner component for use at section level
 */
export const AIDisclaimerBanner: React.FC<{ compact?: boolean; className?: string }> = ({ compact = false, className }) => (
  <div className={`rounded-md bg-amber-500/5 border border-amber-500/20 ${compact ? 'p-1.5' : 'p-2'} ${className}`}>
    <p className={`${compact ? 'text-[10px]' : 'text-xs'} text-amber-700 dark:text-amber-400 flex items-center gap-1`}>
      <AlertTriangle className={`${compact ? 'h-3 w-3' : 'h-3.5 w-3.5'} shrink-0`} />
      {AI_ESTIMATION_DISCLAIMER_SHORT}
    </p>
  </div>
);

export default AIEstimatedValue;
