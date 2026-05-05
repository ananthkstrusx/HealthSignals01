/**
 * Vitals Trend Chart Component
 * 
 * Displays a visual trend graph for a single vital parameter
 * Shows numeric values on Y-axis (not risk bands)
 */

import React, { useMemo } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  ReferenceLine,
} from 'recharts';
import { format, subDays, subMonths, subYears } from 'date-fns';
import { TrendingUp, TrendingDown, Minus } from 'lucide-react';
import { cn } from '@/lib/utils';

type TimePeriod = 'week' | 'month' | 'quarter' | 'year';

interface TrendDataPoint {
  timestamp: string;
  value: number | null;
  confidence?: number | null;
}

interface VitalsTrendChartProps {
  metricId: string;
  label: string;
  unit: string;
  data: TrendDataPoint[];
  normalRange: { min: number; max: number };
  color?: string;
  period: TimePeriod;
  className?: string;
}

export function VitalsTrendChart({
  metricId,
  label,
  unit,
  data,
  normalRange,
  color = 'hsl(var(--united-gold))',
  period,
  className,
}: VitalsTrendChartProps) {
  // Filter data by selected time period
  const filteredData = useMemo(() => {
    if (!data || data.length === 0) return [];

    const now = new Date();
    let cutoffDate: Date;

    switch (period) {
      case 'week':
        cutoffDate = subDays(now, 7);
        break;
      case 'month':
        cutoffDate = subMonths(now, 1);
        break;
      case 'quarter':
        cutoffDate = subMonths(now, 3);
        break;
      case 'year':
        cutoffDate = subYears(now, 1);
        break;
    }

    return data
      .filter((d) => d.value !== null && new Date(d.timestamp) >= cutoffDate)
      .map((d) => ({
        ...d,
        formattedDate: format(
          new Date(d.timestamp),
          period === 'week' ? 'EEE' : period === 'month' ? 'MMM d' : 'MMM d, yy'
        ),
        displayValue: d.value,
      }))
      .sort((a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime());
  }, [data, period]);

  // Calculate trend direction
  const trend = useMemo(() => {
    if (filteredData.length < 2) return 'stable';
    
    const firstHalf = filteredData.slice(0, Math.floor(filteredData.length / 2));
    const secondHalf = filteredData.slice(Math.floor(filteredData.length / 2));
    
    const firstAvg = firstHalf.reduce((sum, d) => sum + (d.displayValue || 0), 0) / firstHalf.length;
    const secondAvg = secondHalf.reduce((sum, d) => sum + (d.displayValue || 0), 0) / secondHalf.length;
    
    const diff = secondAvg - firstAvg;
    const threshold = (normalRange.max - normalRange.min) * 0.05;
    
    if (diff > threshold) return 'up';
    if (diff < -threshold) return 'down';
    return 'stable';
  }, [filteredData, normalRange]);

  // Get latest value for display
  const latestValue = useMemo(() => {
    if (filteredData.length === 0) return null;
    return filteredData[filteredData.length - 1].displayValue;
  }, [filteredData]);

  // Y-axis domain with padding
  const yDomain = useMemo(() => {
    if (filteredData.length === 0) {
      return [normalRange.min * 0.9, normalRange.max * 1.1];
    }
    
    const values = filteredData.map((d) => d.displayValue || 0);
    const minValue = Math.min(...values, normalRange.min);
    const maxValue = Math.max(...values, normalRange.max);
    const padding = (maxValue - minValue) * 0.1;
    
    return [
      Math.floor(minValue - padding),
      Math.ceil(maxValue + padding),
    ];
  }, [filteredData, normalRange]);

  if (filteredData.length === 0) {
    return (
      <Card className={cn("border-muted", className)}>
        <CardContent className="py-4">
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm font-medium text-muted-foreground">{label}</span>
          </div>
          <div className="h-24 flex items-center justify-center text-sm text-muted-foreground">
            No trend data for this period
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className={cn("border-muted", className)}>
      <CardContent className="py-4">
        {/* Header with current value and trend */}
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2">
            <span className="text-sm font-medium text-united-navy dark:text-foreground">
              {label}
            </span>
            {/* Trend indicator */}
            <div className={cn(
              "flex items-center gap-1 text-xs px-1.5 py-0.5 rounded",
              trend === 'up' && "bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400",
              trend === 'down' && "bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400",
              trend === 'stable' && "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400"
            )}>
              {trend === 'up' && <TrendingUp className="h-3 w-3" />}
              {trend === 'down' && <TrendingDown className="h-3 w-3" />}
              {trend === 'stable' && <Minus className="h-3 w-3" />}
              <span className="capitalize">{trend}</span>
            </div>
          </div>
          
          {/* Latest value display */}
          {latestValue !== null && (
            <div className="text-right">
              <span className="text-lg font-bold text-united-navy dark:text-foreground">
                ~{metricId === 'temperature' ? latestValue.toFixed(1) : Math.round(latestValue)}
              </span>
              <span className="text-xs text-muted-foreground ml-1">{unit}</span>
            </div>
          )}
        </div>

        {/* Chart */}
        <div className="h-28">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={filteredData} margin={{ top: 5, right: 5, left: -15, bottom: 5 }}>
              <defs>
                <linearGradient id={`gradient-vital-${metricId}`} x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor={color} stopOpacity={0.3} />
                  <stop offset="95%" stopColor={color} stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" opacity={0.2} />
              <XAxis
                dataKey="formattedDate"
                tick={{ fontSize: 9, fill: 'hsl(var(--muted-foreground))' }}
                tickLine={false}
                axisLine={false}
              />
              <YAxis
                domain={yDomain}
                tick={{ fontSize: 9, fill: 'hsl(var(--muted-foreground))' }}
                tickLine={false}
                axisLine={false}
                width={35}
              />
              <Tooltip
                contentStyle={{
                  fontSize: 11,
                  backgroundColor: 'hsl(var(--background))',
                  border: '1px solid hsl(var(--border))',
                  borderRadius: 6,
                }}
                formatter={(value: number) => [`~${metricId === 'temperature' ? value?.toFixed(1) : Math.round(value)} ${unit}`, label]}
                labelFormatter={(labelText) => `Date: ${labelText}`}
              />
              {/* Normal range reference lines */}
              <ReferenceLine
                y={normalRange.min}
                stroke="hsl(var(--muted-foreground))"
                strokeDasharray="5 5"
                strokeOpacity={0.5}
              />
              <ReferenceLine
                y={normalRange.max}
                stroke="hsl(var(--muted-foreground))"
                strokeDasharray="5 5"
                strokeOpacity={0.5}
              />
              <Area
                type="monotone"
                dataKey="displayValue"
                stroke={color}
                strokeWidth={2}
                fill={`url(#gradient-vital-${metricId})`}
                dot={{ r: 2, fill: color }}
                activeDot={{ r: 4, fill: color }}
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>

        {/* Legend */}
        <div className="flex items-center justify-between mt-2 text-[9px] text-muted-foreground">
          <span>Normal: {normalRange.min}-{normalRange.max} {unit}</span>
          <span>{filteredData.length} readings</span>
        </div>
      </CardContent>
    </Card>
  );
}

export default VitalsTrendChart;
