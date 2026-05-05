import React from 'react';
import { Activity, Brain, HelpCircle } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Tooltip, TooltipTrigger, TooltipContent, TooltipProvider } from '@/components/ui/tooltip';
import type { AfibRiskLevel } from '@/components/acurhythm/types';

interface AfibRiskCardProps {
  score: number; // 0–1
  level: AfibRiskLevel;
}

const LEVEL_CONFIG: Record<AfibRiskLevel, { label: string; color: string; badgeBg: string }> = {
  LOW: { label: 'Low Risk', color: 'text-green-400', badgeBg: 'bg-green-500/20 text-green-400 border-green-500/40' },
  MODERATE: { label: 'Moderate Risk', color: 'text-yellow-400', badgeBg: 'bg-yellow-500/20 text-yellow-400 border-yellow-500/40' },
  HIGH: { label: 'High Risk', color: 'text-orange-400', badgeBg: 'bg-orange-500/20 text-orange-400 border-orange-500/40' },
  CRITICAL: { label: 'Critical Risk', color: 'text-red-400', badgeBg: 'bg-red-500/20 text-red-400 border-red-500/40' },
};

const ZONE_SEGMENTS = [
  { max: 0.25, label: 'Low', color: 'bg-green-500' },
  { max: 0.50, label: 'Mod', color: 'bg-yellow-500' },
  { max: 0.75, label: 'High', color: 'bg-orange-500' },
  { max: 1.00, label: 'Crit', color: 'bg-red-500' },
];

export const AfibRiskCard: React.FC<AfibRiskCardProps> = ({ score = 0, level = 'LOW' }) => {
  const config = LEVEL_CONFIG[level] ?? LEVEL_CONFIG.LOW;
  const pct = Math.round(score * 100);

  return (
    <Card className="border-united-navy/20 dark:border-united-navy-lighter/30 overflow-hidden">
      {/* Header */}
      <div className="bg-united-navy-dark px-4 py-3 flex items-center gap-2">
        <Activity className="h-4 w-4 text-united-gold" />
        <span className="text-sm font-semibold text-white">AFib Risk Score</span>
        <TooltipProvider>
          <Tooltip>
            <TooltipTrigger asChild>
              <HelpCircle className="h-3.5 w-3.5 text-white/50 cursor-help" />
            </TooltipTrigger>
            <TooltipContent className="max-w-[280px] text-xs">
              Atrial Fibrillation (AFib) is an irregular, often rapid heart rhythm that can lead to blood clots, stroke, and heart failure. This score estimates your risk based on heart rate variability patterns detected during your scan.
            </TooltipContent>
          </Tooltip>
        </TooltipProvider>
        <Badge variant="outline" className="ml-auto border-united-gold/40 text-united-gold-light text-[10px]">
          AI Estimate
        </Badge>
      </div>

      <CardContent className="p-4 sm:p-5 space-y-4">
        {/* Score display */}
        <div className="flex flex-col items-center gap-2">
          <span className={`text-4xl sm:text-5xl font-bold tabular-nums ${config.color}`}>
            {pct}%
          </span>
          <Badge variant="outline" className={`${config.badgeBg} text-xs px-3 py-1`}>
            {config.label}
          </Badge>
        </div>

        {/* Risk zone bar */}
        <div className="space-y-1.5">
          <div className="flex h-3 rounded-full overflow-hidden gap-0.5">
            {ZONE_SEGMENTS.map((seg) => (
              <div key={seg.label} className={`flex-1 ${seg.color} ${score < seg.max - 0.25 ? 'opacity-30' : score >= seg.max - 0.25 ? 'opacity-100' : 'opacity-30'}`} />
            ))}
          </div>
          <div className="flex justify-between px-0.5">
            {ZONE_SEGMENTS.map((seg) => (
              <span key={seg.label} className="text-[9px] text-muted-foreground">{seg.label}</span>
            ))}
          </div>
          {/* Marker */}
          <div className="relative h-1">
            <div
              className="absolute top-0 w-2 h-2 rounded-full bg-white border-2 border-foreground -translate-x-1/2 -translate-y-1"
              style={{ left: `${Math.min(100, pct)}%` }}
            />
          </div>
        </div>

        {/* Disclaimer */}
        <p className="text-[10px] text-muted-foreground flex items-center gap-1.5 pt-1">
          <Brain className="h-3 w-3 flex-shrink-0" />
          AI Estimate — Not for Diagnostics
        </p>
      </CardContent>
    </Card>
  );
};
