/**
 * Individual Bland-Altman Parameter Chart
 * Displays a single B-A plot with bias, LoA lines, and annotations
 */

import React from 'react';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import {
  ResponsiveContainer,
  ScatterChart,
  Scatter,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ReferenceLine,
  ReferenceArea,
} from 'recharts';
import { cn } from '@/lib/utils';
import { BlandAltmanParameterData } from '@/types/syntheticImpactAnalyzer';
import { CheckCircle, AlertTriangle, XCircle } from 'lucide-react';

interface BlandAltmanParameterChartProps {
  data: BlandAltmanParameterData;
  compact?: boolean;
  showSubgroups?: boolean;
}

const flagConfig = {
  pass: { 
    icon: CheckCircle, 
    color: 'text-green-600', 
    bgColor: 'bg-green-50 border-green-200',
    badgeClass: 'bg-green-100 text-green-700 border-green-300'
  },
  review: { 
    icon: AlertTriangle, 
    color: 'text-amber-600', 
    bgColor: 'bg-amber-50 border-amber-200',
    badgeClass: 'bg-amber-100 text-amber-700 border-amber-300'
  },
  fail: { 
    icon: XCircle, 
    color: 'text-red-600', 
    bgColor: 'bg-red-50 border-red-200',
    badgeClass: 'bg-red-100 text-red-700 border-red-300'
  },
};

const subgroupColors: Record<string, string> = {
  'Fitzpatrick I-II': '#3B82F6',
  'Fitzpatrick III-IV': '#10B981',
  'Fitzpatrick V-VI': '#8B5CF6',
  'Age 18-35': '#F59E0B',
  'Age 36-55': '#EC4899',
  'Age 56+': '#6366F1',
};

export const BlandAltmanParameterChart: React.FC<BlandAltmanParameterChartProps> = ({
  data,
  compact = false,
  showSubgroups = false,
}) => {
  const { icon: FlagIcon, color: flagColor, badgeClass } = flagConfig[data.flag];

  // Prepare data with colors
  const chartData = data.plotData.map((point, idx) => ({
    ...point,
    fill: showSubgroups && point.subgroup 
      ? subgroupColors[point.subgroup] || '#6B7280'
      : '#6366F1',
    idx,
  }));

  // Calculate axis domains with padding
  const meanValues = data.plotData.map(p => p.mean);
  const diffValues = data.plotData.map(p => p.diff);
  const meanMin = Math.min(...meanValues);
  const meanMax = Math.max(...meanValues);
  const meanPadding = (meanMax - meanMin) * 0.1;
  
  const diffAbsMax = Math.max(
    Math.abs(data.lowerLoA),
    Math.abs(data.upperLoA),
    Math.abs(Math.min(...diffValues)),
    Math.abs(Math.max(...diffValues))
  );
  const diffPadding = diffAbsMax * 0.2;

  const CustomTooltip = ({ active, payload }: any) => {
    if (active && payload && payload.length) {
      const point = payload[0].payload;
      return (
        <div className="bg-white dark:bg-card border rounded-lg shadow-lg p-2 text-xs">
          <p className="font-medium">{point.subgroup || 'Sample'}</p>
          <p>Mean: {point.mean.toFixed(2)} {data.unit}</p>
          <p>Diff: {point.diff > 0 ? '+' : ''}{point.diff.toFixed(3)} {data.unit}</p>
        </div>
      );
    }
    return null;
  };

  return (
    <Card className={cn('border', flagConfig[data.flag].bgColor, compact ? 'p-0' : '')}>
      <CardHeader className={cn('pb-2', compact ? 'p-3' : 'p-4')}>
        <div className="flex items-start justify-between gap-2">
          <div className="flex-1 min-w-0">
            <h4 className={cn('font-semibold truncate', compact ? 'text-sm' : 'text-base')}>
              {data.name}
            </h4>
            <p className="text-xs text-muted-foreground">
              n={data.sampleSize} | Threshold: ±{data.clinicalThreshold} {data.unit}
            </p>
          </div>
          <Badge variant="outline" className={cn('shrink-0 text-xs', badgeClass)}>
            <FlagIcon className={cn('h-3 w-3 mr-1', flagColor)} />
            {data.flag.toUpperCase()}
          </Badge>
        </div>
      </CardHeader>

      <CardContent className={cn(compact ? 'p-3 pt-0' : 'p-4 pt-0')}>
        {/* Metrics row */}
        <div className="grid grid-cols-3 gap-2 mb-3 text-xs">
          <div className="text-center p-1.5 bg-background/50 rounded">
            <p className="text-muted-foreground">Bias</p>
            <p className="font-semibold">
              {data.meanDifference > 0 ? '+' : ''}{data.meanDifference.toFixed(3)}
            </p>
          </div>
          <div className="text-center p-1.5 bg-background/50 rounded">
            <p className="text-muted-foreground">95% LoA</p>
            <p className="font-semibold">±{((data.upperLoA - data.lowerLoA) / 2).toFixed(3)}</p>
          </div>
          <div className="text-center p-1.5 bg-background/50 rounded">
            <p className="text-muted-foreground">r</p>
            <p className="font-semibold">{data.correlationCoefficient.toFixed(3)}</p>
          </div>
        </div>

        {/* Chart */}
        <div className={cn('w-full', compact ? 'h-48' : 'h-64')}>
          <ResponsiveContainer width="100%" height="100%">
            <ScatterChart margin={{ top: 10, right: 10, bottom: 20, left: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" opacity={0.5} />
              
              {/* LoA shaded region */}
              <ReferenceArea
                y1={data.lowerLoA}
                y2={data.upperLoA}
                fill="hsl(var(--destructive))"
                fillOpacity={0.08}
              />
              
              {/* Zero reference line */}
              <ReferenceLine y={0} stroke="hsl(var(--muted-foreground))" strokeWidth={1} />
              
              {/* Bias line */}
              <ReferenceLine 
                y={data.meanDifference} 
                stroke="hsl(var(--primary))" 
                strokeDasharray="5 5" 
                strokeWidth={2}
                label={{ value: 'Bias', position: 'right', fontSize: 10, fill: 'hsl(var(--primary))' }}
              />
              
              {/* Upper LoA */}
              <ReferenceLine 
                y={data.upperLoA} 
                stroke="hsl(var(--destructive))" 
                strokeDasharray="3 3" 
                strokeWidth={1.5}
                label={{ value: '+1.96 SD', position: 'right', fontSize: 9, fill: 'hsl(var(--destructive))' }}
              />
              
              {/* Lower LoA */}
              <ReferenceLine 
                y={data.lowerLoA} 
                stroke="hsl(var(--destructive))" 
                strokeDasharray="3 3" 
                strokeWidth={1.5}
                label={{ value: '-1.96 SD', position: 'right', fontSize: 9, fill: 'hsl(var(--destructive))' }}
              />

              {/* Trend line if heteroscedasticity detected */}
              {data.heteroscedasticityDetected && (
                <ReferenceLine
                  segment={[
                    { x: meanMin, y: data.meanDifference + data.trendSlope * (meanMin - (meanMin + meanMax) / 2) },
                    { x: meanMax, y: data.meanDifference + data.trendSlope * (meanMax - (meanMin + meanMax) / 2) },
                  ]}
                  stroke="#F97316"
                  strokeWidth={2}
                  strokeDasharray="4 2"
                />
              )}

              <XAxis 
                dataKey="mean" 
                type="number"
                domain={[meanMin - meanPadding, meanMax + meanPadding]}
                tick={{ fontSize: 10 }}
                tickFormatter={(v) => v.toFixed(0)}
                label={{ value: 'Mean', position: 'bottom', fontSize: 10, offset: 0 }}
              />
              <YAxis 
                dataKey="diff" 
                type="number"
                domain={[-diffAbsMax - diffPadding, diffAbsMax + diffPadding]}
                tick={{ fontSize: 10 }}
                tickFormatter={(v) => v.toFixed(1)}
                width={40}
              />
              
              <Tooltip content={<CustomTooltip />} />
              
              <Scatter 
                data={chartData} 
                fill="#6366F1"
                opacity={0.7}
              >
                {chartData.map((entry, index) => (
                  <circle key={`dot-${index}`} fill={entry.fill} r={3} />
                ))}
              </Scatter>
            </ScatterChart>
          </ResponsiveContainer>
        </div>

        {/* Flag reason */}
        <p className="text-xs text-muted-foreground mt-2 italic">
          {data.flagReason}
        </p>

        {/* Heteroscedasticity indicator */}
        {data.heteroscedasticityDetected && (
          <div className="mt-2 flex items-center gap-1.5 text-xs text-amber-600">
            <AlertTriangle className="h-3 w-3" />
            <span>Trend detected: slope = {data.trendSlope.toFixed(4)}</span>
          </div>
        )}
      </CardContent>
    </Card>
  );
};

export default BlandAltmanParameterChart;
