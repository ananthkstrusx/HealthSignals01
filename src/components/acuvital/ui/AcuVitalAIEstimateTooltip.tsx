/**
 * AcuVital AI Estimate Tooltip
 * 
 * Wraps all AI-estimated values with a hover/tap tooltip displaying:
 * "AI Estimate for screening. Not for Diagnosis."
 * 
 * United Airlines styling: Navy background, Gold border
 */

import React from 'react';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip';
import { Info } from 'lucide-react';
import { cn } from '@/lib/utils';

export type AcuVitalCategory = 
  | 'vitals' 
  | 'metabolic' 
  | 'renal' 
  | 'electrolytes' 
  | 'neuro' 
  | 'respiratory' 
  | 'composite' 
  | 'default';

const ACUVITAL_DISCLAIMER_MESSAGES: Record<AcuVitalCategory, string> = {
  vitals: "AI Estimate for screening. Not for Diagnosis. HR, BP, SpO₂ are AI-derived approximations.",
  metabolic: "AI Estimate for screening. Not for Diagnosis. Blood sugar & lipid values are AI-derived approximations.",
  renal: "AI Estimate for screening. Not for Diagnosis. Kidney markers are derived from indirect physiological patterns.",
  electrolytes: "AI Estimate for screening. Not for Diagnosis. Electrolyte values are research-mode approximations.",
  neuro: "AI Estimate for screening. Not for Diagnosis. Neurological risk cues are AI-derived from video analysis.",
  respiratory: "AI Estimate for screening. Not for Diagnosis. Respiratory patterns are AI-derived approximations.",
  composite: "AI Estimate for screening. Not for Diagnosis. This index combines multiple AI-derived indicators.",
  default: "AI Estimate for screening. Not for Diagnosis."
};

interface AcuVitalAIEstimateTooltipProps {
  children: React.ReactNode;
  category?: AcuVitalCategory;
  showIndicator?: boolean;
  showIcon?: boolean;
  className?: string;
}

export const AcuVitalAIEstimateTooltip: React.FC<AcuVitalAIEstimateTooltipProps> = ({
  children,
  category = 'default',
  showIndicator = true,
  showIcon = false,
  className = '',
}) => {
  const message = ACUVITAL_DISCLAIMER_MESSAGES[category];
  
  return (
    <TooltipProvider delayDuration={200}>
      <Tooltip>
        <TooltipTrigger asChild>
          <span
            className={cn(
              "inline-flex items-center gap-1",
              showIndicator && "border-b border-dotted border-united-gold/50 cursor-help",
              !showIndicator && "cursor-help",
              className
            )}
          >
            {children}
            {showIcon && (
              <Info className="h-3 w-3 text-united-gold/60 flex-shrink-0" />
            )}
          </span>
        </TooltipTrigger>
        <TooltipContent 
          side="bottom" 
          className="max-w-xs text-center bg-united-navy text-white border-united-gold shadow-lg z-50"
        >
          <p className="text-xs">{message}</p>
        </TooltipContent>
      </Tooltip>
    </TooltipProvider>
  );
};

export default AcuVitalAIEstimateTooltip;
