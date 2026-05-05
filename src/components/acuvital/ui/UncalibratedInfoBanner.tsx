/**
 * Uncalibrated Info Banner
 * 
 * Educational banner displayed at the top of panels when user is in
 * uncalibrated/population baseline mode. Explains what the values mean.
 */

import React from 'react';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Globe, Info, Sparkles, ChevronRight } from 'lucide-react';
import { cn } from '@/lib/utils';

interface UncalibratedInfoBannerProps {
  scanCount?: number;
  isCalibrated?: boolean;
  category?: 'vitals' | 'metabolic' | 'general';
  compact?: boolean;
  onLearnMore?: () => void;
  className?: string;
}

export function UncalibratedInfoBanner({
  scanCount = 0,
  isCalibrated = false,
  category = 'general',
  compact = false,
  onLearnMore,
  className,
}: UncalibratedInfoBannerProps) {
  // Don't show if fully calibrated
  if (isCalibrated) return null;
  
  const categoryMessages = {
    vitals: 'Vital sign ranges are based on healthy adult reference values.',
    metabolic: 'Metabolic biomarker ranges are derived from population norms.',
    general: 'Values shown are reference ranges for healthy adults.',
  };
  
  if (compact) {
    return (
      <div className={cn(
        "flex items-center gap-2 px-3 py-2 rounded-lg bg-blue-50 dark:bg-blue-950/30 border border-blue-200 dark:border-blue-800",
        className
      )}>
        <Globe className="h-4 w-4 text-blue-500 flex-shrink-0" />
        <span className="text-xs text-blue-700 dark:text-blue-300">
          Population baseline mode
        </span>
        {scanCount > 0 && scanCount < 10 && (
          <Badge variant="outline" className="text-[9px] ml-auto bg-blue-100 text-blue-700 border-blue-300">
            {scanCount}/10 scans
          </Badge>
        )}
      </div>
    );
  }
  
  return (
    <Alert className={cn(
      "bg-blue-50 dark:bg-blue-950/30 border-blue-200 dark:border-blue-800",
      className
    )}>
      <Globe className="h-4 w-4 text-blue-600 dark:text-blue-400" />
      <AlertTitle className="text-blue-900 dark:text-blue-200 flex items-center gap-2">
        Population Baseline Mode
        {scanCount > 0 && scanCount < 10 && (
          <Badge variant="outline" className="text-[10px] bg-blue-100 text-blue-700 border-blue-300 dark:bg-blue-900/50 dark:text-blue-300">
            {scanCount}/10 scans
          </Badge>
        )}
      </AlertTitle>
      <AlertDescription className="text-blue-800 dark:text-blue-300 space-y-2">
        <p className="text-sm">
          {categoryMessages[category]} Complete your first scan to begin personalization (10 scans for full calibration).
        </p>
        
        {scanCount === 0 && (
          <div className="flex items-center gap-2 text-xs text-blue-700 dark:text-blue-400">
            <Sparkles className="h-3 w-3" />
            <span>Tip: Complete your profile for more accurate baseline estimates</span>
          </div>
        )}
        
        {onLearnMore && (
          <button
            onClick={onLearnMore}
            className="flex items-center gap-1 text-xs text-blue-600 hover:text-blue-700 dark:text-blue-400 hover:underline mt-1"
          >
            <Info className="h-3 w-3" />
            Learn more about calibration
            <ChevronRight className="h-3 w-3" />
          </button>
        )}
      </AlertDescription>
    </Alert>
  );
}

/**
 * Small inline indicator for population baseline values
 */
interface PopulationBadgeProps {
  tooltip?: string;
  className?: string;
}

export function PopulationBaselineBadge({ tooltip, className }: PopulationBadgeProps) {
  return (
    <Badge 
      variant="outline" 
      className={cn(
        "text-[9px] px-1.5 py-0 bg-blue-50 text-blue-700 border-blue-300 dark:bg-blue-900/30 dark:text-blue-300",
        className
      )}
      title={tooltip || "Based on healthy adult reference ranges. Complete 10 scans to personalize."}
    >
      <Globe className="h-2.5 w-2.5 mr-0.5" />
      Population
    </Badge>
  );
}

export default UncalibratedInfoBanner;
