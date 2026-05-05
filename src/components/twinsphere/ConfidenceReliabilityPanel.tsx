/**
 * ConfidenceReliabilityPanel Component
 * Shows confidence and reliability metrics (read-only)
 * No model training or real-time learning
 * 
 * Clinical Language Spec Compliance:
 * - Confidence capped at 90%
 * - Physician guidance shown for low confidence or stale data
 */

import { Shield, TrendingUp, Zap, Info, Stethoscope } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { cn } from '@/lib/utils';

interface ConfidenceReliabilityPanelProps {
  overallConfidence?: number; // 0-100
  signalQuality?: number; // 0-100
  consistency?: number; // 0-100
  dataRecency?: 'fresh' | 'recent' | 'aging' | 'stale';
  scanCount?: number;
  className?: string;
}

// Cap confidence at 90% per clinical language specification
const capConfidence = (value: number): number => Math.min(value, 90);

const getConfidenceBand = (confidence: number) => {
  const capped = capConfidence(confidence);
  if (capped >= 80) return { label: 'High confidence', color: 'text-emerald-600 dark:text-emerald-400' };
  if (capped >= 50) return { label: 'Moderate confidence', color: 'text-amber-600 dark:text-amber-400' };
  return { label: 'Low confidence – estimate only', color: 'text-muted-foreground' };
};

const getRecencyLabel = (recency: ConfidenceReliabilityPanelProps['dataRecency']) => {
  switch (recency) {
    case 'fresh': return { label: 'Fresh', color: 'bg-emerald-500' };
    case 'recent': return { label: 'Recent', color: 'bg-blue-500' };
    case 'aging': return { label: 'Aging', color: 'bg-amber-500' };
    case 'stale': return { label: 'Stale', color: 'bg-muted-foreground' };
    default: return { label: 'Unknown', color: 'bg-muted' };
  }
};

// Determine if physician guidance should be shown
const shouldShowPhysicianGuidance = (confidence: number, dataRecency: ConfidenceReliabilityPanelProps['dataRecency']): { show: boolean; reason: string } => {
  const capped = capConfidence(confidence);
  if (capped < 50) {
    return { show: true, reason: 'Signal quality was suboptimal.' };
  }
  if (dataRecency === 'stale') {
    return { show: true, reason: 'Data is outdated. Consider a new scan.' };
  }
  return { show: false, reason: '' };
};

export const ConfidenceReliabilityPanel = ({
  overallConfidence = 72,
  signalQuality = 78,
  consistency = 65,
  dataRecency = 'recent',
  scanCount = 24,
  className,
}: ConfidenceReliabilityPanelProps) => {
  // Apply 90% cap to all confidence values
  const cappedConfidence = capConfidence(overallConfidence);
  const cappedSignalQuality = capConfidence(signalQuality);
  const cappedConsistency = capConfidence(consistency);
  
  const band = getConfidenceBand(overallConfidence);
  const recency = getRecencyLabel(dataRecency);
  const physicianGuidance = shouldShowPhysicianGuidance(overallConfidence, dataRecency);

  const metrics = [
    { label: 'Signal Quality', value: cappedSignalQuality, icon: Zap },
    { label: 'Consistency', value: cappedConsistency, icon: TrendingUp },
  ];

  return (
    <Card className={cn("border-border/50", className)}>
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <CardTitle className="text-sm font-medium flex items-center gap-2">
            <Shield className="h-4 w-4 text-primary" />
            Confidence & Reliability
          </CardTitle>
          <Badge variant="outline" className={cn("text-xs", band.color)}>
            {band.label}
          </Badge>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Main Confidence Display */}
        <div className="flex items-center justify-center py-4">
          <div className="relative">
            <svg className="w-24 h-24 transform -rotate-90">
              <circle
                cx="48"
                cy="48"
                r="40"
                stroke="currentColor"
                strokeWidth="8"
                fill="none"
                className="text-muted/30"
              />
              <circle
                cx="48"
                cy="48"
                r="40"
                stroke="currentColor"
                strokeWidth="8"
                fill="none"
                strokeDasharray={251.2}
                strokeDashoffset={251.2 * (1 - cappedConfidence / 100)}
                className="text-primary transition-all duration-1000"
                strokeLinecap="round"
              />
            </svg>
            <div className="absolute inset-0 flex items-center justify-center">
              <span className="text-2xl font-bold">{cappedConfidence}%</span>
            </div>
          </div>
        </div>

        {/* Sub-metrics */}
        <div className="grid grid-cols-2 gap-3">
          {metrics.map((metric, index) => (
            <div key={index} className="text-center p-2 bg-muted/30 rounded-lg">
              <metric.icon className="h-4 w-4 mx-auto mb-1 text-muted-foreground" />
              <p className="text-lg font-semibold">{metric.value}%</p>
              <p className="text-xs text-muted-foreground">{metric.label}</p>
            </div>
          ))}
        </div>

        {/* Physician Guidance Note - shown for low confidence or stale data */}
        {physicianGuidance.show && (
          <div className="flex items-start gap-2 p-2.5 rounded-lg bg-amber-500/10 border border-amber-500/30">
            <Stethoscope className="h-4 w-4 text-amber-600 dark:text-amber-400 mt-0.5 flex-shrink-0" />
            <div className="text-xs">
              <p className="font-medium text-amber-700 dark:text-amber-300">Check with your physician</p>
              <p className="text-muted-foreground">{physicianGuidance.reason}</p>
            </div>
          </div>
        )}

        {/* Status Row */}
        <div className="flex items-center justify-between pt-2 border-t border-border/30">
          <div className="flex items-center gap-2">
            <div className={cn("w-2 h-2 rounded-full", recency.color)} />
            <span className="text-xs text-muted-foreground">
              Data: {recency.label}
            </span>
          </div>
          <TooltipProvider>
            <Tooltip>
              <TooltipTrigger>
                <span className="text-xs text-muted-foreground flex items-center gap-1">
                  <Info className="h-3 w-3" />
                  {scanCount} scans
                </span>
              </TooltipTrigger>
              <TooltipContent>
                <p className="text-xs">
                  Total scans contributing to baseline.<br />
                  No model training or real-time learning.
                </p>
              </TooltipContent>
            </Tooltip>
          </TooltipProvider>
        </div>

        <p className="text-xs text-muted-foreground italic">
          Read-only confidence metrics
        </p>
      </CardContent>
    </Card>
  );
};

export default ConfidenceReliabilityPanel;
