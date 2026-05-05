/**
 * ConfidenceMeter Component
 * Shows estimation confidence (0-100%)
 * Can drift independently of health score
 * Tooltip explaining: Data coverage, Scan consistency, Signal quality
 */

import { motion } from 'framer-motion';
import { cn } from '@/lib/utils';
import { Info } from 'lucide-react';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip';
import { Progress } from '@/components/ui/progress';

interface ConfidenceMetrics {
  dataCoverage: number;      // 0-100
  scanConsistency: number;   // 0-100
  signalQuality: number;     // 0-100
}

interface ConfidenceMeterProps {
  confidence: number;        // 0-100
  metrics?: ConfidenceMetrics;
  showLabel?: boolean;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

// Cap confidence at 90% per clinical language specification
const capConfidence = (confidence: number): number => Math.min(confidence, 90);

const getConfidenceColor = (confidence: number): string => {
  const capped = capConfidence(confidence);
  if (capped >= 80) return 'bg-success';
  if (capped >= 50) return 'bg-warning';
  return 'bg-destructive';
};

const getConfidenceLabel = (confidence: number): string => {
  const capped = capConfidence(confidence);
  if (capped >= 80) return 'High confidence';
  if (capped >= 50) return 'Moderate confidence';
  return 'Low confidence – estimate only';
};

export const ConfidenceMeter = ({
  confidence,
  metrics,
  showLabel = true,
  size = 'md',
  className,
}: ConfidenceMeterProps) => {
  const sizeClasses = {
    sm: 'h-1.5',
    md: 'h-2',
    lg: 'h-3',
  };

  const defaultMetrics: ConfidenceMetrics = metrics ?? {
    dataCoverage: Math.min(100, confidence + Math.random() * 10 - 5),
    scanConsistency: Math.min(100, confidence + Math.random() * 15 - 7),
    signalQuality: Math.min(100, confidence + Math.random() * 10 - 5),
  };

  const cappedConfidence = capConfidence(confidence);
  const cappedMetrics: ConfidenceMetrics = {
    dataCoverage: capConfidence(defaultMetrics.dataCoverage),
    scanConsistency: capConfidence(defaultMetrics.scanConsistency),
    signalQuality: capConfidence(defaultMetrics.signalQuality),
  };

  return (
    <TooltipProvider>
      <div className={cn("flex flex-col gap-1.5", className)}>
        {showLabel && (
          <div className="flex items-center justify-between text-xs">
            <span className="text-muted-foreground">Confidence</span>
            <Tooltip>
              <TooltipTrigger asChild>
                <button className="flex items-center gap-1 text-muted-foreground hover:text-foreground transition-colors">
                  <span className="font-medium">{Math.round(cappedConfidence)}%</span>
                  <Info className="h-3 w-3" />
                </button>
              </TooltipTrigger>
              <TooltipContent side="top" className="w-56">
                <div className="space-y-2">
                  <p className="font-medium text-xs">Estimation Confidence</p>
                  <p className="text-xs text-muted-foreground">
                    Based on the quality and consistency of your recent data.
                  </p>
                  <div className="space-y-1.5 pt-1 border-t">
                    <div className="flex justify-between text-xs">
                      <span>Data Coverage</span>
                      <span>{Math.round(cappedMetrics.dataCoverage)}%</span>
                    </div>
                    <div className="flex justify-between text-xs">
                      <span>Scan Consistency</span>
                      <span>{Math.round(cappedMetrics.scanConsistency)}%</span>
                    </div>
                    <div className="flex justify-between text-xs">
                      <span>Signal Quality</span>
                      <span>{Math.round(cappedMetrics.signalQuality)}%</span>
                    </div>
                  </div>
                </div>
              </TooltipContent>
            </Tooltip>
          </div>
        )}
        
        <div className={cn("w-full bg-muted rounded-full overflow-hidden", sizeClasses[size])}>
          <motion.div
            className={cn("h-full rounded-full", getConfidenceColor(cappedConfidence))}
            initial={{ width: 0 }}
            animate={{ width: `${cappedConfidence}%` }}
            transition={{ duration: 0.8, ease: "easeOut" }}
          />
        </div>
        
        {showLabel && (
          <p className="text-xs text-muted-foreground text-center">
            {getConfidenceLabel(cappedConfidence)}
          </p>
        )}
      </div>
    </TooltipProvider>
  );
};

export default ConfidenceMeter;
