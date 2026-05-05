/**
 * AIEstimationVitalCard - Enforced vital sign display with AI Estimation labeling
 * Wraps vital values to enforce platform-wide AI estimation rules
 */

import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Shield, AlertTriangle } from 'lucide-react';
import { cn } from '@/lib/utils';
import { 
  AIEstimationData, 
  AIClassification, 
  AI_ESTIMATION_DISCLAIMER_SHORT 
} from '@/types/aiEstimation';
import {
  formatEstimationLabel,
  getClassificationColor,
  getClassificationBgColor,
  getClassificationDisplayText,
  formatConfidence,
  canRenderEstimation
} from '@/services/aiEstimationEnforcement';

interface AIEstimationVitalCardProps {
  title: string;
  value: number;
  unit: string;
  icon: React.ReactNode;
  confidence?: number;
  referenceRange?: string;
  progressValue?: number;
  progressMax?: number;
  className?: string;
  showSparkles?: boolean;
  isProviderView?: boolean;
}

function getClassificationFromValue(value: number, type: string): AIClassification {
  // Determine classification based on parameter type and value
  switch (type.toLowerCase()) {
    case 'heart rate':
      if (value < 60) return 'low';
      if (value > 100) return 'high';
      return 'normal';
    case 'spo2':
    case 'blood oxygen':
      if (value < 94) return 'low';
      if (value >= 95) return 'normal';
      return 'moderate';
    case 'blood pressure':
      if (value >= 140) return 'high';
      if (value < 90) return 'low';
      if (value >= 120) return 'moderate';
      return 'normal';
    case 'hemoglobin':
      if (value < 12) return 'low';
      if (value > 17.5) return 'high';
      return 'normal';
    case 'hba1c':
      if (value < 5.7) return 'normal';
      if (value < 6.5) return 'moderate';
      return 'high';
    case 'glucose':
    case 'blood glucose':
      if (value < 70) return 'low';
      if (value > 100) return 'high';
      return 'normal';
    case 'cholesterol':
    case 'total cholesterol':
      if (value < 200) return 'normal';
      if (value < 240) return 'moderate';
      return 'high';
    default:
      return 'normal';
  }
}

export function AIEstimationVitalCard({
  title,
  value,
  unit,
  icon,
  confidence = 0.75,
  referenceRange,
  progressValue,
  progressMax = 100,
  className,
  showSparkles = false,
  isProviderView = false
}: AIEstimationVitalCardProps) {
  const classification = getClassificationFromValue(value, title);
  
  // Build estimation data for validation
  const estimationData: AIEstimationData = {
    parameter: title,
    value,
    unit,
    classification,
    confidence
  };

  // ENFORCEMENT: Do not render if validation fails
  if (!canRenderEstimation(estimationData)) {
    return (
      <Card className={cn('border-destructive/50 bg-destructive/5', className)}>
        <CardContent className="p-4">
          <div className="flex items-center gap-2 text-destructive">
            <AlertTriangle className="h-5 w-5" />
            <span className="text-sm">Cannot display - missing required data</span>
          </div>
        </CardContent>
      </Card>
    );
  }

  const sparkleStyles = showSparkles ? 'sparkle-container sparkle-glow' : '';
  const progress = progressValue !== undefined ? (progressValue / progressMax) * 100 : (value / progressMax) * 100;

  return (
    <Card className={cn(sparkleStyles, className)}>
      <CardHeader className="pb-2">
        <CardTitle className="text-base flex items-center justify-between">
          <span className="flex items-center gap-2">
            {icon}
            <span className="flex items-center gap-1">
              <Shield className="h-3 w-3 text-primary/60" />
              <span className="text-sm font-medium">{formatEstimationLabel(title)}</span>
            </span>
          </span>
          <Badge 
            variant="outline" 
            className={cn(
              'text-xs',
              confidence >= 0.8 && 'border-green-500/50 text-green-600 bg-green-500/10',
              confidence >= 0.5 && confidence < 0.8 && 'border-amber-500/50 text-amber-600 bg-amber-500/10',
              confidence < 0.5 && 'border-red-500/50 text-red-600 bg-red-500/10'
            )}
          >
            {formatConfidence(confidence)}
          </Badge>
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        <div className="flex items-end justify-between">
          <div>
            {isProviderView ? (
              <>
                <p className="text-3xl font-bold">{typeof value === 'number' ? value.toFixed(1) : value}</p>
                <p className="text-xs text-muted-foreground">{unit}</p>
              </>
            ) : (
              <>
                <p className={cn('text-2xl font-bold', getClassificationColor(classification))}>
                  {getClassificationDisplayText(classification)}
                </p>
                <p className="text-xs text-muted-foreground">
                  {typeof value === 'number' ? value.toFixed(1) : value} {unit}
                </p>
              </>
            )}
          </div>
          <Badge 
            variant="outline"
            className={cn(
              getClassificationBgColor(classification),
              getClassificationColor(classification),
              'border-0'
            )}
          >
            {getClassificationDisplayText(classification)}
          </Badge>
        </div>

        <Progress value={Math.min(progress, 100)} className="h-2" />
        
        {referenceRange && (
          <p className="text-xs text-muted-foreground">
            Reference: {referenceRange}
          </p>
        )}

        {/* MANDATORY Disclaimer */}
        <div className="rounded-md bg-amber-500/5 border border-amber-500/20 p-1.5">
          <p className="text-[10px] text-amber-700 dark:text-amber-400 flex items-center gap-1">
            <AlertTriangle className="h-3 w-3 shrink-0" />
            {AI_ESTIMATION_DISCLAIMER_SHORT}
          </p>
        </div>
      </CardContent>
    </Card>
  );
}

export default AIEstimationVitalCard;
