/**
 * Coefficient Status Badge
 * Visual indicator for ML coefficient deployment status
 */

import React from 'react';
import { Badge } from '@/components/ui/badge';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { Zap, AlertTriangle, Loader2 } from 'lucide-react';
import { useCoefficientDeploymentStatus } from '@/hooks/useCoefficientDeploymentStatus';

interface CoefficientStatusBadgeProps {
  userId: string | null;
  compact?: boolean;
}

export function CoefficientStatusBadge({ userId, compact = false }: CoefficientStatusBadgeProps) {
  const { isLoading, hasDeployed, isDefault, version, deployedAt, maxSubgroupDelta } = 
    useCoefficientDeploymentStatus(userId);

  if (isLoading) {
    return (
      <Badge variant="outline" className="animate-pulse">
        <Loader2 className="h-3 w-3 mr-1 animate-spin" />
        {!compact && 'Loading...'}
      </Badge>
    );
  }

  if (hasDeployed && !isDefault) {
    return (
      <TooltipProvider>
        <Tooltip>
          <TooltipTrigger asChild>
            <Badge 
              variant="outline" 
              className="bg-green-50 text-green-700 border-green-300 dark:bg-green-950 dark:text-green-300"
            >
              <Zap className="h-3 w-3 mr-1" />
              {compact ? 'ML' : 'ML Trained'}
            </Badge>
          </TooltipTrigger>
          <TooltipContent side="bottom" className="max-w-xs">
            <div className="space-y-1 text-xs">
              <div className="font-semibold text-green-600">ML Coefficients Active</div>
              <div className="text-muted-foreground">
                Version: <span className="font-mono">{version}</span>
              </div>
              {deployedAt && (
                <div className="text-muted-foreground">
                  Deployed: {new Date(deployedAt).toLocaleDateString()}
                </div>
              )}
              {maxSubgroupDelta !== null && (
                <div className="text-muted-foreground">
                  Fairness Delta: {(maxSubgroupDelta * 100).toFixed(1)}%
                </div>
              )}
            </div>
          </TooltipContent>
        </Tooltip>
      </TooltipProvider>
    );
  }

  return (
    <TooltipProvider>
      <Tooltip>
        <TooltipTrigger asChild>
          <Badge 
            variant="outline" 
            className="bg-amber-50 text-amber-700 border-amber-300 dark:bg-amber-950 dark:text-amber-300"
          >
            <AlertTriangle className="h-3 w-3 mr-1" />
            {compact ? 'Default' : 'Default Coefficients'}
          </Badge>
        </TooltipTrigger>
        <TooltipContent side="bottom" className="max-w-xs">
          <div className="space-y-1 text-xs">
            <div className="font-semibold text-amber-600">Using Default Coefficients</div>
            <div className="text-muted-foreground">
              No ML-trained coefficients deployed. Scans use baseline estimation parameters.
            </div>
            <div className="text-muted-foreground mt-1">
              Deploy trained coefficients from the Synthetic Pipeline for improved accuracy.
            </div>
          </div>
        </TooltipContent>
      </Tooltip>
    </TooltipProvider>
  );
}
