
import React from 'react';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { AlertCircle } from 'lucide-react';

export interface OutOfRangeIndicatorProps {
  value?: number;
  minRange?: number;
  maxRange?: number;
  message?: string;
  isVisible?: boolean;
}

const OutOfRangeIndicator: React.FC<OutOfRangeIndicatorProps> = ({
  value,
  minRange,
  maxRange,
  message = "This value is outside the normal range",
  isVisible = true
}) => {
  if (!isVisible) return null;

  // If we have explicit isVisible flag, use it
  // Otherwise, determine visibility based on range check
  const shouldShow = isVisible === true && 
    (value !== undefined && (
      (minRange !== undefined && value < minRange) ||
      (maxRange !== undefined && value > maxRange)
    ));

  if (!shouldShow) return null;

  return (
    <TooltipProvider>
      <Tooltip>
        <TooltipTrigger asChild>
          <div className="inline-flex items-center">
            <AlertCircle className="h-4 w-4 text-amber-500 ml-1" />
          </div>
        </TooltipTrigger>
        <TooltipContent>
          <p>{message}</p>
          {minRange !== undefined && maxRange !== undefined && (
            <p className="text-xs text-muted-foreground mt-1">
              Normal range: {minRange} - {maxRange}
            </p>
          )}
        </TooltipContent>
      </Tooltip>
    </TooltipProvider>
  );
};

// Export both as default and named export
export { OutOfRangeIndicator };
export default OutOfRangeIndicator;
