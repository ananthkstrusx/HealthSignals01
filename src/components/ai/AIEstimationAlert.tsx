/**
 * AIEstimationAlert - User-facing alert component
 * 
 * ENFORCEMENT: Shows classification and trend ONLY, no raw numbers
 * For user alerts and notifications
 */

import React from 'react';
import { AlertTriangle, TrendingUp, TrendingDown, Minus, Bell } from 'lucide-react';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { AIEstimationData, AI_ESTIMATION_DISCLAIMER_SHORT } from '@/types/aiEstimation';
import {
  formatUserAlert,
  getClassificationDisplayText,
  getTrendDisplayText,
  getClassificationColor,
  getClassificationBgColor,
  canRenderEstimation
} from '@/services/aiEstimationEnforcement';
import { cn } from '@/lib/utils';

interface AIEstimationAlertProps {
  data: AIEstimationData;
  title?: string;
  className?: string;
}

export function AIEstimationAlert({
  data,
  title = 'Health Status Update',
  className
}: AIEstimationAlertProps) {
  // ENFORCEMENT: Do not render without valid data
  if (!canRenderEstimation(data)) {
    return null;
  }

  const isElevated = data.classification === 'high' || data.classification === 'moderate';
  const alertText = formatUserAlert(data);

  return (
    <Alert 
      className={cn(
        isElevated ? 'border-amber-500/50 bg-amber-500/5' : 'border-muted',
        className
      )}
    >
      <div className="flex items-start gap-3">
        {isElevated ? (
          <AlertTriangle className="h-5 w-5 text-amber-500" />
        ) : (
          <Bell className="h-5 w-5 text-muted-foreground" />
        )}
        
        <div className="flex-1 space-y-2">
          <AlertTitle className="text-sm font-medium">
            {title}
          </AlertTitle>
          
          <AlertDescription className="space-y-2">
            {/* Classification + Trend only - NO raw numbers */}
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-sm">{data.parameter}:</span>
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
              
              {data.trend && data.trend !== 'insufficient_data' && (
                <span className="flex items-center gap-1 text-sm text-muted-foreground">
                  {data.trend === 'improving' && <TrendingUp className="h-3 w-3 text-green-500" />}
                  {data.trend === 'declining' && <TrendingDown className="h-3 w-3 text-red-500" />}
                  {data.trend === 'stable' && <Minus className="h-3 w-3" />}
                  {getTrendDisplayText(data.trend)}
                </span>
              )}
            </div>

            {/* Mandatory disclaimer */}
            <p className="text-[10px] text-muted-foreground/70">
              {AI_ESTIMATION_DISCLAIMER_SHORT}
            </p>
          </AlertDescription>
        </div>
      </div>
    </Alert>
  );
}

/** Multiple estimations alert list */
export function AIEstimationAlertList({
  estimations,
  title = 'AI Health Indicators',
  className
}: {
  estimations: AIEstimationData[];
  title?: string;
  className?: string;
}) {
  const validEstimations = estimations.filter(canRenderEstimation);
  
  if (validEstimations.length === 0) {
    return null;
  }

  const hasElevated = validEstimations.some(
    e => e.classification === 'high' || e.classification === 'moderate'
  );

  return (
    <Alert 
      className={cn(
        hasElevated ? 'border-amber-500/50 bg-amber-500/5' : 'border-muted',
        className
      )}
    >
      <div className="flex items-start gap-3">
        {hasElevated ? (
          <AlertTriangle className="h-5 w-5 text-amber-500" />
        ) : (
          <Bell className="h-5 w-5 text-muted-foreground" />
        )}
        
        <div className="flex-1 space-y-3">
          <AlertTitle className="text-sm font-medium">
            {title}
          </AlertTitle>
          
          <AlertDescription className="space-y-2">
            {validEstimations.map((estimation, index) => (
              <div key={index} className="flex items-center gap-2 flex-wrap">
                <span className="text-sm">{estimation.parameter}:</span>
                <Badge 
                  variant="outline"
                  className={cn(
                    getClassificationBgColor(estimation.classification),
                    getClassificationColor(estimation.classification),
                    'border-0 text-xs'
                  )}
                >
                  {getClassificationDisplayText(estimation.classification)}
                </Badge>
                
                {estimation.trend && estimation.trend !== 'insufficient_data' && (
                  <span className="flex items-center gap-1 text-xs text-muted-foreground">
                    {estimation.trend === 'improving' && <TrendingUp className="h-3 w-3 text-green-500" />}
                    {estimation.trend === 'declining' && <TrendingDown className="h-3 w-3 text-red-500" />}
                    {estimation.trend === 'stable' && <Minus className="h-3 w-3" />}
                    {getTrendDisplayText(estimation.trend)}
                  </span>
                )}
              </div>
            ))}

            {/* Mandatory disclaimer */}
            <p className="text-[10px] text-muted-foreground/70 pt-1">
              {AI_ESTIMATION_DISCLAIMER_SHORT}
            </p>
          </AlertDescription>
        </div>
      </div>
    </Alert>
  );
}

export default AIEstimationAlert;
