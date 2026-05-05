/**
 * HealthScoreRing Component
 * SVG circular ring with animated fill
 * Smooth transition from previous value (no snapping)
 * Delta indicator and timestamp annotation
 */

import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { cn } from '@/lib/utils';
import { useTwinDelta, TrendDirection } from '@/hooks/useTwinDelta';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip';

interface HealthScoreRingProps {
  score: number;
  previousScore?: number;
  maxScore?: number;
  lastUpdated?: string;
  size?: number;
  strokeWidth?: number;
  className?: string;
}

const getTrendColor = (trend: TrendDirection): string => {
  switch (trend) {
    case 'improving':
      return 'text-success';
    case 'declining':
      return 'text-warning';
    default:
      return 'text-muted-foreground';
  }
};

const getScoreColor = (score: number): string => {
  if (score >= 80) return 'hsl(var(--success))';
  if (score >= 60) return 'hsl(var(--warning))';
  return 'hsl(var(--destructive))';
};

// Get risk band label for score - per clinical language spec
const getScoreRiskBand = (score: number): { band: string; color: string } => {
  if (score >= 80) return { band: 'Normal', color: 'text-success' };
  if (score >= 60) return { band: 'Attention', color: 'text-warning' };
  return { band: 'Low', color: 'text-destructive' };
};

export const HealthScoreRing = ({
  score,
  previousScore,
  maxScore = 100,
  lastUpdated,
  size = 140,
  strokeWidth = 10,
  className,
}: HealthScoreRingProps) => {
  const [displayScore, setDisplayScore] = useState(previousScore ?? score);
  const { trend, trendIcon, trendLabel } = useTwinDelta(score, previousScore);

  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const progress = (displayScore / maxScore) * 100;
  const strokeDashoffset = circumference - (progress / 100) * circumference;

  // Animate score change smoothly
  useEffect(() => {
    const duration = 1000;
    const startTime = Date.now();
    const startScore = displayScore;
    const endScore = score;

    const animate = () => {
      const elapsed = Date.now() - startTime;
      const progress = Math.min(elapsed / duration, 1);
      
      // Ease out cubic
      const eased = 1 - Math.pow(1 - progress, 3);
      const current = startScore + (endScore - startScore) * eased;
      
      setDisplayScore(Math.round(current));

      if (progress < 1) {
        requestAnimationFrame(animate);
      }
    };

    requestAnimationFrame(animate);
  }, [score]);

  return (
    <TooltipProvider>
      <div className={cn("relative flex flex-col items-center", className)}>
        {/* SVG Ring */}
        <div className="relative" style={{ width: size, height: size }}>
          <svg
            width={size}
            height={size}
            className="transform -rotate-90"
          >
            {/* Background circle */}
            <circle
              cx={size / 2}
              cy={size / 2}
              r={radius}
              fill="none"
              stroke="hsl(var(--muted))"
              strokeWidth={strokeWidth}
            />
            
            {/* Progress circle */}
            <motion.circle
              cx={size / 2}
              cy={size / 2}
              r={radius}
              fill="none"
              stroke={getScoreColor(score)}
              strokeWidth={strokeWidth}
              strokeLinecap="round"
              strokeDasharray={circumference}
              initial={{ strokeDashoffset: circumference }}
              animate={{ strokeDashoffset }}
              transition={{ duration: 1, ease: "easeOut" }}
            />
          </svg>

          {/* Center content */}
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            {/* Risk Band Label - per clinical language spec */}
            <span className={cn("text-xs font-medium", getScoreRiskBand(score).color)}>
              {getScoreRiskBand(score).band}
            </span>
            
            <motion.span
              className="text-3xl font-bold text-foreground"
              key={displayScore}
              initial={{ opacity: 0.8, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.2 }}
            >
              {displayScore}
            </motion.span>
            
            {/* Delta indicator */}
            <Tooltip>
              <TooltipTrigger asChild>
                <div className={cn(
                  "flex items-center gap-1 text-sm cursor-help",
                  getTrendColor(trend)
                )}>
                  <span>{trendIcon}</span>
                  <span className="text-xs">{trendLabel}</span>
                </div>
              </TooltipTrigger>
              <TooltipContent>
                <p className="text-xs">Compared to your recent baseline</p>
              </TooltipContent>
            </Tooltip>
          </div>
        </div>

        {/* Timestamp annotation */}
        {lastUpdated && (
          <p className="mt-2 text-xs text-muted-foreground">
            Updated {lastUpdated}
          </p>
        )}
      </div>
    </TooltipProvider>
  );
};

export default HealthScoreRing;
