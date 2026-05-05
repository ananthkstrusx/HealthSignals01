/**
 * AcuVital Neuro Risk Panel
 * 
 * Displays neurological wellness indicators:
 * - Stress Level
 * - Fatigue
 * - Fall Risk
 * - Parkinsonian Cue
 * 
 * Rules:
 * - No numeric values - descriptive labels only
 * - Use descriptive labels: Stable, Mild Drift, Sustained Instability, Poor Recovery
 * - Emphasize recovery trend over magnitude
 */

import React, { useMemo, useEffect, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Brain, TrendingUp, TrendingDown, Minus, AlertCircle } from 'lucide-react';
import { AcuVitalAIEstimateTooltip } from '../ui/AcuVitalAIEstimateTooltip';
import { useUnifiedAnchors } from '@/hooks/acuvital/useUnifiedAnchors';
import { useAcuVitalScanResults } from '@/hooks/acuvital/useAcuVitalScanResults';
import { cn } from '@/lib/utils';
import { format } from 'date-fns';

// ============================================================================
// NEURO METRICS CONFIG
// ============================================================================

interface NeuroMetric {
  id: string;
  label: string;
  description: string;
}

const NEURO_METRICS: NeuroMetric[] = [
  { id: 'stress', label: 'Stress Level', description: 'Autonomic stress response pattern' },
  { id: 'fatigue', label: 'Fatigue', description: 'Physiological fatigue indicators' },
  { id: 'fall_risk', label: 'Fall Risk', description: 'Postural stability assessment' },
  { id: 'parkinsonian_cue', label: 'Parkinsonian Cue', description: 'Movement pattern analysis' },
];

// ============================================================================
// DESCRIPTIVE STATUS LABELS (NO NUMBERS)
// ============================================================================

type NeuroStatus = 'Stable' | 'Mild Drift' | 'Sustained Instability' | 'Poor Recovery' | 'Awaiting Data';

interface NeuroStatusConfig {
  label: NeuroStatus;
  bgClass: string;
  textClass: string;
  borderClass: string;
  trend: 'up' | 'down' | 'stable' | 'none';
}

const NEURO_STATUS_CONFIG: Record<NeuroStatus, NeuroStatusConfig> = {
  'Stable': {
    label: 'Stable',
    bgClass: 'bg-green-50 dark:bg-green-900/20',
    textClass: 'text-green-700 dark:text-green-400',
    borderClass: 'border-green-200 dark:border-green-800',
    trend: 'stable',
  },
  'Mild Drift': {
    label: 'Mild Drift',
    bgClass: 'bg-yellow-50 dark:bg-yellow-900/20',
    textClass: 'text-yellow-700 dark:text-yellow-400',
    borderClass: 'border-yellow-200 dark:border-yellow-800',
    trend: 'up',
  },
  'Sustained Instability': {
    label: 'Sustained Instability',
    bgClass: 'bg-orange-50 dark:bg-orange-900/20',
    textClass: 'text-orange-700 dark:text-orange-400',
    borderClass: 'border-orange-200 dark:border-orange-800',
    trend: 'up',
  },
  'Poor Recovery': {
    label: 'Poor Recovery',
    bgClass: 'bg-red-50 dark:bg-red-900/20',
    textClass: 'text-red-700 dark:text-red-400',
    borderClass: 'border-red-200 dark:border-red-800',
    trend: 'down',
  },
  'Awaiting Data': {
    label: 'Awaiting Data',
    bgClass: 'bg-muted/50',
    textClass: 'text-muted-foreground',
    borderClass: 'border-muted',
    trend: 'none',
  },
};

function getTrendIcon(trend: 'up' | 'down' | 'stable' | 'none') {
  switch (trend) {
    case 'up':
      return <TrendingUp className="h-3 w-3" />;
    case 'down':
      return <TrendingDown className="h-3 w-3" />;
    case 'stable':
      return <Minus className="h-3 w-3" />;
    default:
      return null;
  }
}

// ============================================================================
// MAIN COMPONENT
// ============================================================================

interface AcuNeuroRiskPanelProps {
  userId?: string;
}

export function AcuNeuroRiskPanel({ userId }: AcuNeuroRiskPanelProps) {
  const { getAnchor } = useUnifiedAnchors();
  const { lastScanTimestamp } = useAcuVitalScanResults();
  const [, forceUpdate] = useState(0);

  // Listen for scan completion events
  useEffect(() => {
    const handleScanComplete = () => {
      forceUpdate(n => n + 1);
    };
    window.addEventListener('acuvital:v1:scan-complete', handleScanComplete);
    return () => window.removeEventListener('acuvital:v1:scan-complete', handleScanComplete);
  }, []);

  const neuroData = useMemo(() => {
    // Default baseline statuses for each metric when no anchor data
    const DEFAULT_STATUSES: Record<string, NeuroStatus> = {
      'stress': 'Stable',
      'fatigue': 'Mild Drift',
      'fall_risk': 'Stable',
      'parkinsonian_cue': 'Stable',
    };

    return NEURO_METRICS.map(metric => {
      const anchor = getAnchor(metric.id);
      const isCalibrated = !!anchor;
      
      // Use anchor data if available, otherwise use baseline defaults
      let status: NeuroStatus = DEFAULT_STATUSES[metric.id] || 'Stable';
      
      if (anchor?.riskBand) {
        switch (anchor.riskBand.toLowerCase()) {
          case 'low':
          case 'normal':
            status = 'Stable';
            break;
          case 'moderate':
            status = 'Mild Drift';
            break;
          case 'elevated':
            status = 'Sustained Instability';
            break;
          case 'high':
          case 'critical':
            status = 'Poor Recovery';
            break;
        }
      }

      const config = NEURO_STATUS_CONFIG[status];

      return {
        ...metric,
        isCalibrated,
        status,
        config,
      };
    });
  }, [getAnchor]);

  // Always show data - we have baseline defaults
  const hasData = true;

  return (
    <Card className="border-united-gold/30">
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <CardTitle className="text-united-navy flex items-center gap-2">
            <Brain className="h-5 w-5 text-united-gold" />
            Neuro Risk (Research)
          </CardTitle>
          {lastScanTimestamp && (
            <span className="text-xs text-muted-foreground">
              Updated: {format(lastScanTimestamp, 'MMM d, h:mm a')}
            </span>
          )}
        </div>
      </CardHeader>
      <CardContent>
        {!hasData ? (
          <div className="flex flex-col items-center justify-center py-8 text-center">
            <AlertCircle className="h-8 w-8 text-muted-foreground/50 mb-3" />
            <p className="text-sm text-muted-foreground">No neuro data available</p>
            <p className="text-xs text-muted-foreground mt-1">
              Complete scans to view neurological wellness indicators
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {neuroData.map((metric) => (
              <div
                key={metric.id}
                className={cn(
                  "rounded-lg border p-3 flex flex-col gap-2",
                  metric.config.borderClass,
                  metric.config.bgClass,
                )}
              >
                {/* Parameter Name */}
                <span className="text-sm font-medium text-united-navy dark:text-united-gold">
                  {metric.label}
                </span>

                {/* Status Badge with Trend Icon - NO NUMBERS */}
                <AcuVitalAIEstimateTooltip category="neuro" showIndicator>
                  <Badge
                    variant="outline"
                    className={cn(
                      "w-fit flex items-center gap-1.5",
                      metric.config.bgClass,
                      metric.config.textClass,
                      metric.config.borderClass,
                    )}
                  >
                    {getTrendIcon(metric.config.trend)}
                    {metric.status}
                  </Badge>
                </AcuVitalAIEstimateTooltip>

                {/* Description */}
                <span className="text-[10px] text-muted-foreground">
                  {metric.description}
                </span>

                {/* Calibration Status */}
                <div className="flex flex-wrap items-center gap-1">
                  <Badge
                    variant="outline"
                    className={cn(
                      "text-[10px] w-fit",
                      metric.isCalibrated
                        ? "bg-green-100 text-green-800 border-green-300 dark:bg-green-900/30 dark:text-green-400"
                        : "bg-muted text-muted-foreground"
                    )}
                  >
                    {metric.isCalibrated ? 'Calibrated' : 'Not Calibrated'}
                  </Badge>
                  {metric.isCalibrated && (
                    <Badge variant="outline" className="text-[10px] bg-blue-100 text-blue-800 border-blue-300">
                      ML Active
                    </Badge>
                  )}
                </div>

                {/* AI Estimate Label */}
                <span className="text-[10px] text-muted-foreground italic">AI Estimate – Not for Diagnostics</span>
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}

export default AcuNeuroRiskPanel;
