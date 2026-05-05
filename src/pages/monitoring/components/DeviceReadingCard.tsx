import React from 'react';
import { cn } from '@/lib/utils';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { ArrowDown, ArrowUp, Check, AlertTriangle, Activity } from 'lucide-react';
import { LOINCParameter, checkThreshold, formatValue, getThresholdColor, getMonitoringFrequency } from '@/services/monitoring/loincParameterService';

interface DeviceReadingCardProps {
  parameter: LOINCParameter;
  value: number;
  timestamp?: string;
  mode: 'inpatient' | 'outpatient';
  showTrend?: boolean;
  trendDirection?: 'up' | 'down' | 'stable';
  previousValue?: number;
  className?: string;
}

export function DeviceReadingCard({
  parameter,
  value,
  timestamp,
  mode,
  showTrend,
  trendDirection,
  previousValue,
  className,
}: DeviceReadingCardProps) {
  const threshold = checkThreshold(parameter, value);
  const thresholdColor = getThresholdColor(threshold.status);
  const frequency = getMonitoringFrequency(parameter, mode);

  const getProgressValue = () => {
    if (parameter.min_normal === null || parameter.max_normal === null) return 50;
    const range = (parameter.max_normal || 100) - (parameter.min_normal || 0);
    const normalizedValue = ((value - (parameter.min_normal || 0)) / range) * 100;
    return Math.max(0, Math.min(100, normalizedValue));
  };

  const getStatusIcon = () => {
    if (threshold.isPanic || threshold.isCritical) {
      return <AlertTriangle className="h-4 w-4" />;
    }
    if (threshold.isNormal) {
      return <Check className="h-4 w-4" />;
    }
    if (threshold.status === 'high') {
      return <ArrowUp className="h-4 w-4" />;
    }
    if (threshold.status === 'low') {
      return <ArrowDown className="h-4 w-4" />;
    }
    return <Activity className="h-4 w-4" />;
  };

  const getStatusLabel = () => {
    if (threshold.isPanic) return 'PANIC';
    if (threshold.isCritical) return threshold.status.includes('high') ? '▲ CRITICAL HIGH' : '▼ CRITICAL LOW';
    if (threshold.status === 'high') return '▲ HIGH';
    if (threshold.status === 'low') return '▼ LOW';
    return 'Normal';
  };

  const getTrendIcon = () => {
    if (!showTrend || !trendDirection) return null;
    switch (trendDirection) {
      case 'up':
        return <ArrowUp className="h-3 w-3 text-orange-500" />;
      case 'down':
        return <ArrowDown className="h-3 w-3 text-blue-500" />;
      default:
        return null;
    }
  };

  return (
    <Card className={cn(
      'transition-all',
      !threshold.isNormal && 'ring-2',
      threshold.isPanic && 'ring-red-500 animate-pulse',
      threshold.isCritical && !threshold.isPanic && 'ring-orange-500',
      !threshold.isNormal && !threshold.isCritical && 'ring-yellow-500',
      className
    )}>
      <CardHeader className="pb-2">
        <div className="flex items-center justify-between">
          <CardTitle className="text-sm font-medium flex items-center gap-2">
            <span className={cn('p-1 rounded', thresholdColor)}>
              {getStatusIcon()}
            </span>
            {parameter.display_name}
          </CardTitle>
          <Badge variant={threshold.isNormal ? 'secondary' : 'destructive'}>
            {getStatusLabel()}
          </Badge>
        </div>
      </CardHeader>
      <CardContent className="space-y-3">
        {/* Main Value */}
        <div className="flex items-baseline gap-2">
          <span className={cn(
            'text-3xl font-bold',
            threshold.isPanic && 'text-red-600',
            threshold.isCritical && !threshold.isPanic && 'text-orange-600',
            !threshold.isNormal && !threshold.isCritical && 'text-yellow-600',
            threshold.isNormal && 'text-foreground'
          )}>
            {formatValue(value, parameter)}
          </span>
          <span className="text-sm text-muted-foreground">{parameter.unit}</span>
          {getTrendIcon()}
        </div>

        {/* Normal Range Bar */}
        <div className="space-y-1">
          <Progress
            value={getProgressValue()}
            className={cn(
              'h-2',
              threshold.isPanic && '[&>div]:bg-red-500',
              threshold.isCritical && !threshold.isPanic && '[&>div]:bg-orange-500',
              !threshold.isNormal && !threshold.isCritical && '[&>div]:bg-yellow-500',
              threshold.isNormal && '[&>div]:bg-green-500'
            )}
          />
          <div className="flex justify-between text-xs text-muted-foreground">
            <span>{parameter.min_normal ?? '--'}</span>
            <span>Normal Range</span>
            <span>{parameter.max_normal ?? '--'}</span>
          </div>
        </div>

        {/* Alert Message */}
        {!threshold.isNormal && (
          <div className={cn(
            'p-2 rounded-md text-xs',
            thresholdColor
          )}>
            <div className="flex items-start gap-2">
              <AlertTriangle className="h-4 w-4 flex-shrink-0 mt-0.5" />
              <span>{threshold.message}</span>
            </div>
          </div>
        )}

        {/* Monitoring Frequency */}
        <div className="flex items-center gap-2 text-xs text-muted-foreground pt-2 border-t">
          <Activity className="h-3 w-3" />
          <span>📊 Monitoring: {frequency}</span>
        </div>

        {/* Timestamp */}
        {timestamp && (
          <div className="text-xs text-muted-foreground">
            Last updated: {new Date(timestamp).toLocaleTimeString()}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
