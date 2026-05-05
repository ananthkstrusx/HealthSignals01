/**
 * AcuVital Respiratory Risk Panel
 * 
 * Displays respiratory wellness indicators:
 * - Respiratory Rate (trend only)
 * - Respiratory Effort Index
 * - Cardio-Respiratory Coupling
 * 
 * Rules:
 * - Emphasize effort and coordination over rate
 * - Use descriptive labels (Smooth, Uneven, Labored)
 * - Couple confidence to EBRA amplification
 */

import React, { useMemo, useEffect, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Wind, TrendingUp, TrendingDown, Minus, AlertCircle } from 'lucide-react';
import { AcuVitalAIEstimateTooltip } from '../ui/AcuVitalAIEstimateTooltip';
import { useUnifiedAnchors } from '@/hooks/acuvital/useUnifiedAnchors';
import { useAcuVitalScanResults } from '@/hooks/acuvital/useAcuVitalScanResults';
import { cn } from '@/lib/utils';
import { format } from 'date-fns';

// ============================================================================
// RESPIRATORY METRICS CONFIG
// ============================================================================

interface RespiratoryMetric {
  id: string;
  label: string;
  description: string;
}

const RESPIRATORY_METRICS: RespiratoryMetric[] = [
  { id: 'respiratory_rate', label: 'Respiratory Rate', description: 'Breathing pattern trend' },
  { id: 'respiratory_effort', label: 'Effort Index', description: 'Breathing effort assessment' },
  { id: 'cardio_respiratory_coupling', label: 'Cardio-Respiratory Coupling', description: 'Heart-lung coordination' },
];

// ============================================================================
// DESCRIPTIVE STATUS LABELS (NO NUMBERS)
// ============================================================================

type RespiratoryStatus = 'Smooth' | 'Uneven' | 'Labored' | 'Irregular' | 'Awaiting Data';

interface RespiratoryStatusConfig {
  label: RespiratoryStatus;
  bgClass: string;
  textClass: string;
  borderClass: string;
  trend: 'up' | 'down' | 'stable' | 'none';
}

const RESPIRATORY_STATUS_CONFIG: Record<RespiratoryStatus, RespiratoryStatusConfig> = {
  'Smooth': {
    label: 'Smooth',
    bgClass: 'bg-green-50 dark:bg-green-900/20',
    textClass: 'text-green-700 dark:text-green-400',
    borderClass: 'border-green-200 dark:border-green-800',
    trend: 'stable',
  },
  'Uneven': {
    label: 'Uneven',
    bgClass: 'bg-yellow-50 dark:bg-yellow-900/20',
    textClass: 'text-yellow-700 dark:text-yellow-400',
    borderClass: 'border-yellow-200 dark:border-yellow-800',
    trend: 'up',
  },
  'Labored': {
    label: 'Labored',
    bgClass: 'bg-orange-50 dark:bg-orange-900/20',
    textClass: 'text-orange-700 dark:text-orange-400',
    borderClass: 'border-orange-200 dark:border-orange-800',
    trend: 'up',
  },
  'Irregular': {
    label: 'Irregular',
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

interface AcuRespiratoryRiskPanelProps {
  userId?: string;
}

export function AcuRespiratoryRiskPanel({ userId }: AcuRespiratoryRiskPanelProps) {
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

  const respiratoryData = useMemo(() => {
    // Default baseline statuses for each metric when no anchor data
    const DEFAULT_STATUSES: Record<string, RespiratoryStatus> = {
      'respiratory_rate': 'Smooth',
      'respiratory_effort': 'Smooth',
      'cardio_respiratory_coupling': 'Smooth',
    };

    return RESPIRATORY_METRICS.map(metric => {
      const anchor = getAnchor(metric.id);
      const isCalibrated = !!anchor;
      
      // Use anchor data if available, otherwise use baseline defaults
      let status: RespiratoryStatus = DEFAULT_STATUSES[metric.id] || 'Smooth';
      
      if (anchor?.riskBand) {
        switch (anchor.riskBand.toLowerCase()) {
          case 'low':
          case 'normal':
            status = 'Smooth';
            break;
          case 'moderate':
            status = 'Uneven';
            break;
          case 'elevated':
            status = 'Labored';
            break;
          case 'high':
          case 'critical':
            status = 'Irregular';
            break;
        }
      }

      const config = RESPIRATORY_STATUS_CONFIG[status];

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
            <Wind className="h-5 w-5 text-united-gold" />
            Respiratory Risk (Research)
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
            <p className="text-sm text-muted-foreground">No respiratory data available</p>
            <p className="text-xs text-muted-foreground mt-1">
              Complete scans to view respiratory wellness indicators
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {respiratoryData.map((metric) => (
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
                <AcuVitalAIEstimateTooltip category="respiratory" showIndicator>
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

export default AcuRespiratoryRiskPanel;
