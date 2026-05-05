/**
 * EBRA Panel - Deep Risk Banding Display
 * 
 * Emergency Biomarker Risk Assessment v2.0
 * Shows ONLY: Band, Descriptor, Trend, Confidence
 * NEVER shows: Numbers, Percentages, Medical terms, Timelines
 * 
 * Non-diagnostic, AI-estimated risk banding
 */

import React from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { AlertTriangle, Activity, Zap, Droplets, Brain, Loader2, Info } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useEBRAComputation } from '@/hooks/acuvital/useEBRAComputation';
import { 
  EBRABandBadge, 
  EBRATrendArrow, 
  EBRAConfidenceBadge,
  ComponentIndicator 
} from '@/components/acuvital/ui/EBRABandBadge';
import { AcuVitalAIEstimateTooltip } from '@/components/acuvital/ui/AcuVitalAIEstimateTooltip';

interface AcuEBRAPanelProps {
  className?: string;
}

export function AcuEBRAPanel({ className }: AcuEBRAPanelProps) {
  const { ebraResult, isLoading, error, lastUpdated } = useEBRAComputation();

  if (isLoading) {
    return (
      <Card className={cn('border-united-gold/30', className)}>
        <CardContent className="py-12 flex flex-col items-center justify-center">
          <Loader2 className="h-8 w-8 animate-spin text-united-gold mb-4" />
          <p className="text-sm text-muted-foreground">Computing EBRA...</p>
        </CardContent>
      </Card>
    );
  }

  if (error) {
    return (
      <Card className={cn('border-destructive/30', className)}>
        <CardContent className="py-8 text-center">
          <AlertTriangle className="h-8 w-8 text-destructive mx-auto mb-2" />
          <p className="text-sm text-destructive">{error}</p>
        </CardContent>
      </Card>
    );
  }

  if (!ebraResult) {
    return (
      <Card className={cn('border-muted', className)}>
        <CardContent className="py-12 text-center">
          <Activity className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
          <p className="text-muted-foreground">No EBRA data available</p>
          <p className="text-xs text-muted-foreground mt-2">
            Complete more scans to enable risk banding
          </p>
        </CardContent>
      </Card>
    );
  }

  const { band, trend, confidence, components, amplifiers, gatingReason } = ebraResult;

  return (
    <Card className={cn('border-united-gold/30', className)}>
      <CardHeader className="pb-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-lg bg-united-gold/10">
              <AlertTriangle className="h-6 w-6 text-united-gold" />
            </div>
            <div>
              <CardTitle className="text-lg text-united-navy">
                EBRA (Early Bodily Risk Awareness)
              </CardTitle>
              <CardDescription className="text-xs">
                Deep Risk Banding
              </CardDescription>
            </div>
          </div>
          <EBRAConfidenceBadge confidence={confidence} />
        </div>
      </CardHeader>

      <CardContent className="space-y-6">
        {/* Main EBRA Display */}
        <div className="flex flex-col items-center py-6 px-4 rounded-xl bg-gradient-to-br from-united-blue-muted/30 to-united-gold/5 border border-united-gold/20">
          <AcuVitalAIEstimateTooltip category="composite" showIndicator>
            <EBRABandBadge band={band} size="lg" />
          </AcuVitalAIEstimateTooltip>
          
          {/* Trend Arrow */}
          {trend && (
            <div className="mt-3">
              <EBRATrendArrow trend={trend} size="md" />
            </div>
          )}

          {/* Gating Reason (if Indeterminate) */}
          {gatingReason && (
            <div className="mt-4 px-3 py-2 rounded-lg bg-gray-100 dark:bg-gray-800 text-center">
              <p className="text-xs text-muted-foreground">{gatingReason}</p>
            </div>
          )}
        </div>

        <Separator className="bg-united-gold/20" />

        {/* Component Status Indicators */}
        {band !== 'Indeterminate' && (
          <>
            <div>
              <h4 className="text-xs font-medium text-muted-foreground mb-3 uppercase tracking-wider">
                Instability Components
              </h4>
              <div className="grid grid-cols-4 gap-2">
                <ComponentIndicator 
                  label="Magnitude" 
                  active={components.magnitude > 0.2} 
                />
                <ComponentIndicator 
                  label="Persistence" 
                  active={components.persistence > 0.2} 
                />
                <ComponentIndicator 
                  label="Coupling" 
                  active={components.coupling > 0.25} 
                />
                <ComponentIndicator 
                  label="Recovery" 
                  active={components.recovery > 0.3} 
                />
              </div>
            </div>

            <Separator className="bg-united-gold/20" />

            {/* Amplifier Status */}
            <div>
              <h4 className="text-xs font-medium text-muted-foreground mb-3 uppercase tracking-wider">
                Risk Amplifiers
              </h4>
              <div className="flex flex-wrap gap-2">
                {amplifiers.neuroApplied && (
                  <Badge 
                    variant="outline" 
                    className="flex items-center gap-1 border-purple-300 bg-purple-50 text-purple-700 dark:border-purple-700 dark:bg-purple-900/30 dark:text-purple-400"
                  >
                    <Brain className="h-3 w-3" />
                    Neuro-Weighted
                  </Badge>
                )}
                {amplifiers.electrolyteApplied && (
                  <Badge 
                    variant="outline" 
                    className="flex items-center gap-1 border-blue-300 bg-blue-50 text-blue-700 dark:border-blue-700 dark:bg-blue-900/30 dark:text-blue-400"
                  >
                    <Droplets className="h-3 w-3" />
                    Electrolyte-Amplified
                  </Badge>
                )}
                {!amplifiers.neuroApplied && !amplifiers.electrolyteApplied && (
                  <span className="text-xs text-muted-foreground">
                    No amplifiers active
                  </span>
                )}
              </div>
            </div>
          </>
        )}

        {/* Info Banner */}
        <div className="flex items-start gap-2 p-3 rounded-lg bg-united-blue-muted/20 border border-united-gold/20">
          <Info className="h-4 w-4 text-united-gold mt-0.5 flex-shrink-0" />
          <div className="text-[10px] text-muted-foreground space-y-1">
            <p>
              EBRA quantifies physiological instability depth without diagnosing disease.
            </p>
            <p>
              Neuro and electrolyte data amplify existing instability but cannot trigger EBRA alone.
            </p>
          </div>
        </div>

        {/* AI Disclaimer */}
        <p className="text-[10px] italic text-muted-foreground text-center">
          AI Estimate (Formula-based) – Not for Diagnostics
        </p>

        {/* Last Updated */}
        {lastUpdated && (
          <p className="text-[9px] text-muted-foreground text-center">
            Last computed: {lastUpdated.toLocaleTimeString()}
          </p>
        )}
      </CardContent>
    </Card>
  );
}

export default AcuEBRAPanel;
