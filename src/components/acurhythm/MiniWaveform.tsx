import React from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Waves, HelpCircle } from 'lucide-react';
import { Tooltip, TooltipTrigger, TooltipContent, TooltipProvider } from '@/components/ui/tooltip';
import type { WaveformPoint } from './types';

interface MiniWaveformProps {
  data: WaveformPoint[];
}

export const MiniWaveform: React.FC<MiniWaveformProps> = ({ data }) => {
  if (data.length < 2) return null;

  const viewBoxWidth = data.length;
  const viewBoxHeight = 100;
  const polyline = data.map((pt) => `${pt.x},${pt.y}`).join(' ');
  const peaks = data.filter((pt) => pt.isPeak);

  return (
    <Card className="border-united-navy/20 dark:border-united-navy-lighter/30 overflow-hidden">
      <div className="bg-united-navy-dark px-3 py-2.5 sm:px-4 sm:py-3 flex items-center gap-2">
        <div className="bg-united-gold/20 rounded-lg p-1.5">
          <Waves className="h-4 w-4 text-united-gold" />
        </div>
        <h3 className="text-sm sm:text-base font-semibold text-white">PPG Waveform</h3>
        <TooltipProvider>
          <Tooltip>
            <TooltipTrigger asChild>
              <HelpCircle className="h-3.5 w-3.5 text-white/50 cursor-help" />
            </TooltipTrigger>
            <TooltipContent className="max-w-[280px] text-xs">
              Photoplethysmography (PPG) measures blood volume changes in skin tissue using light. This waveform visualizes your pulse wave pattern. Yellow dots mark detected heartbeats.
            </TooltipContent>
          </Tooltip>
        </TooltipProvider>
      </div>

      <CardContent className="p-2 sm:p-4">
        <div className="min-h-[100px] sm:min-h-[140px]">
          <svg
            viewBox={`0 0 ${viewBoxWidth} ${viewBoxHeight}`}
            preserveAspectRatio="none"
            className="w-full h-[100px] sm:h-[140px]"
          >
            {/* Grid lines */}
            {[25, 50, 75].map((y) => (
              <line
                key={y}
                x1={0}
                y1={y}
                x2={viewBoxWidth}
                y2={y}
                className="stroke-muted"
                strokeWidth={0.3}
                strokeDasharray="2,4"
              />
            ))}

            {/* Waveform */}
            <polyline
              points={polyline}
              fill="none"
              className="stroke-united-navy dark:stroke-united-blue"
              strokeWidth={1}
              strokeLinejoin="round"
            />

            {/* Beat markers */}
            {peaks.map((pt, i) => (
              <circle
                key={i}
                cx={pt.x}
                cy={pt.y}
                r={2}
                className="fill-united-gold"
              />
            ))}
          </svg>
        </div>
        <div className="flex items-center gap-4 mt-1 text-[10px] sm:text-xs text-muted-foreground px-2">
          <span className="flex items-center gap-1">
            <span className="h-1.5 w-1.5 rounded-full bg-united-gold" /> Detected Beat
          </span>
        </div>
      </CardContent>
    </Card>
  );
};
