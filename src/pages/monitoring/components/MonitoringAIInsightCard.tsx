/**
 * MonitoringAIInsightCard – AI output card for bedside center panel
 * PRD §3: confidence badge, disabled when low SQI, explainability, gauge/sparkline/risk-band modes
 */

import React from 'react';
import { cn } from '@/lib/utils';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { Sparkles, HelpCircle, ShieldAlert } from 'lucide-react';

export type InsightMode = 'gauge' | 'sparkline' | 'risk-band';
export type RiskLevel = 'low' | 'medium' | 'high';

export interface MonitoringAIInsightCardProps {
  title: string;
  subtitle?: string;
  value?: string | number;
  confidence?: number;
  mode?: InsightMode;
  riskLevel?: RiskLevel;
  explanation?: string;
  disabled?: boolean;
  disabledReason?: string;
  className?: string;
}

const riskColors: Record<RiskLevel, string> = {
  low: 'bg-green-600 text-white',
  medium: 'bg-warning text-warning-foreground',
  high: 'bg-destructive text-destructive-foreground',
};

export function MonitoringAIInsightCard({
  title,
  subtitle,
  value,
  confidence,
  mode = 'gauge',
  riskLevel,
  explanation,
  disabled = false,
  disabledReason,
  className,
}: MonitoringAIInsightCardProps) {
  return (
    <Card className={cn(
      'p-4 border transition-all duration-200 relative',
      disabled && 'opacity-50 pointer-events-none',
      className
    )}>
      {/* Header */}
      <div className="flex items-center justify-between mb-2">
        <div className="flex items-center gap-2">
          <Sparkles className="h-4 w-4 text-ai" />
          <h4 className="text-sm font-semibold text-foreground">{title}</h4>
        </div>
        {confidence != null && (
          <Badge variant="outline" className="text-xs">
            {Math.round(confidence * 100)}% conf.
          </Badge>
        )}
      </div>

      {disabled && disabledReason && (
        <div className="flex items-center gap-2 mb-2 p-2 rounded bg-muted text-xs text-muted-foreground">
          <ShieldAlert className="h-3 w-3 shrink-0" />
          {disabledReason}
        </div>
      )}

      {/* Value display */}
      {!disabled && (
        <>
          {mode === 'gauge' && value != null && (
            <div className="text-2xl font-bold text-foreground tabular-nums">{value}</div>
          )}

          {mode === 'risk-band' && riskLevel && (
            <Badge className={cn('mt-1 px-3 py-1 text-sm', riskColors[riskLevel])}>
              {riskLevel.charAt(0).toUpperCase() + riskLevel.slice(1)} Risk
            </Badge>
          )}

          {subtitle && (
            <p className="text-xs text-muted-foreground mt-1">{subtitle}</p>
          )}
        </>
      )}

      {/* Explainability */}
      {explanation && !disabled && (
        <TooltipProvider>
          <Tooltip>
            <TooltipTrigger asChild>
              <button className="mt-2 flex items-center gap-1 text-xs text-ai hover:underline min-h-[32px]">
                <HelpCircle className="h-3 w-3" />
                Why this result?
              </button>
            </TooltipTrigger>
            <TooltipContent className="max-w-xs text-xs">{explanation}</TooltipContent>
          </Tooltip>
        </TooltipProvider>
      )}

      {/* Screening disclaimer */}
      <p className="mt-2 text-[10px] text-muted-foreground/70 italic">
        AI-generated insight for screening purposes only.
      </p>
    </Card>
  );
}

export default MonitoringAIInsightCard;
