import React from 'react';
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  ReferenceArea,
} from 'recharts';
import { Card, CardContent } from '@/components/ui/card';
import { Activity, HelpCircle } from 'lucide-react';
import { Tooltip as UITooltip, TooltipTrigger, TooltipContent, TooltipProvider } from '@/components/ui/tooltip';
import type { IBIDataPoint } from './types';

interface VariabilityTrendChartProps {
  data: IBIDataPoint[];
}

export const VariabilityTrendChart: React.FC<VariabilityTrendChartProps> = ({ data }) => {
  // Find irregular segments for reference areas
  const irregularSegments: { start: number; end: number }[] = [];
  let segStart: number | null = null;

  data.forEach((pt, i) => {
    if (pt.irregular && segStart === null) {
      segStart = pt.time;
    } else if (!pt.irregular && segStart !== null) {
      irregularSegments.push({ start: segStart, end: data[i - 1].time });
      segStart = null;
    }
  });
  if (segStart !== null) {
    irregularSegments.push({ start: segStart, end: data[data.length - 1].time });
  }

  return (
    <Card className="border-united-navy/20 dark:border-united-navy-lighter/30 overflow-hidden">
      <div className="bg-united-navy-dark px-3 py-2.5 sm:px-4 sm:py-3 flex items-center gap-2">
        <div className="bg-united-gold/20 rounded-lg p-1.5">
          <Activity className="h-4 w-4 text-united-gold" />
        </div>
        <h3 className="text-sm sm:text-base font-semibold text-white">IBI Variability</h3>
        <TooltipProvider>
          <UITooltip>
            <TooltipTrigger asChild>
              <HelpCircle className="h-3.5 w-3.5 text-white/50 cursor-help" />
            </TooltipTrigger>
            <TooltipContent className="max-w-[280px] text-xs">
              Inter-Beat Interval (IBI) Variability measures the time differences between consecutive heartbeats. Higher variability generally indicates a healthy, adaptable heart. Irregular spikes may suggest rhythm disturbances.
            </TooltipContent>
          </UITooltip>
        </TooltipProvider>
        <span className="text-[10px] text-white/60 ml-auto">5 min window</span>
      </div>

      <CardContent className="p-2 sm:p-4">
        <div className="min-h-[200px] sm:min-h-[280px]">
          <ResponsiveContainer width="100%" height={280}>
            <AreaChart data={data} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
              <defs>
                <linearGradient id="ibiGradient" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="hsl(var(--united-navy))" stopOpacity={0.3} />
                  <stop offset="95%" stopColor="hsl(var(--united-navy))" stopOpacity={0.02} />
                </linearGradient>
              </defs>
              <XAxis
                dataKey="time"
                tickFormatter={(v) => `${v}s`}
                tick={{ fontSize: 10 }}
                className="text-muted-foreground"
                axisLine={false}
                tickLine={false}
              />
              <YAxis
                domain={['dataMin - 50', 'dataMax + 50']}
                tick={{ fontSize: 10 }}
                className="text-muted-foreground"
                axisLine={false}
                tickLine={false}
                tickFormatter={(v) => `${v}ms`}
              />
              <Tooltip
                contentStyle={{
                  backgroundColor: 'hsl(var(--united-navy-dark))',
                  border: 'none',
                  borderRadius: '8px',
                  color: 'white',
                  fontSize: '12px',
                }}
                formatter={(value: number) => [`${value} ms`, 'IBI']}
                labelFormatter={(label) => `Time: ${label}s`}
              />
              {irregularSegments.map((seg, i) => (
                <ReferenceArea
                  key={i}
                  x1={seg.start}
                  x2={seg.end}
                  fill="hsl(var(--united-gold))"
                  fillOpacity={0.15}
                  strokeOpacity={0}
                />
              ))}
              <Area
                type="monotone"
                dataKey="ibi"
                stroke="hsl(var(--united-navy))"
                strokeWidth={2}
                fill="url(#ibiGradient)"
                dot={false}
                animationDuration={800}
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
        <div className="flex items-center gap-4 mt-2 text-[10px] sm:text-xs text-muted-foreground px-2">
          <span className="flex items-center gap-1">
            <span className="h-2 w-2 rounded-full bg-united-navy" /> Normal
          </span>
          <span className="flex items-center gap-1">
            <span className="h-2 w-2 rounded-full bg-united-gold" /> Irregular Segment
          </span>
        </div>
      </CardContent>
    </Card>
  );
};
