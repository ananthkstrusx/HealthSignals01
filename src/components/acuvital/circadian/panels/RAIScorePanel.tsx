/**
 * RAI Score Panel
 * 
 * Displays Rhythm Alignment Index with gauge and trends
 * Labels only - no numeric values per compliance
 */

import React from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Sun, Moon, TrendingUp, TrendingDown, Minus, Shield, Clock } from 'lucide-react';
import { AreaChart, Area, XAxis, YAxis, ResponsiveContainer, Tooltip } from 'recharts';
import { CircadianGauge } from '../ui/CircadianGauge';
import { CircadianStatusBadge } from '../ui/CircadianStatusBadge';
import { useRAIHistory } from '@/hooks/useRAIHistory';
import { cn } from '@/lib/utils';
import type { RhythmAlignmentScore, CircadianSignatureVector } from '@/types/circadian';

interface RAIScorePanelProps {
  raiScore: RhythmAlignmentScore | null;
  csvData: CircadianSignatureVector | null;
  userId?: string;
}

function getChronotypeIcon(chronotype: string | undefined) {
  switch (chronotype) {
    case 'morning':
      return <Sun className="h-4 w-4 text-amber-500" />;
    case 'evening':
      return <Moon className="h-4 w-4 text-indigo-500" />;
    default:
      return <Clock className="h-4 w-4 text-blue-500" />;
  }
}

function getDriftTrend(drift: number) {
  if (drift > 0.2) return { icon: TrendingUp, label: 'Increasing', color: 'text-orange-500' };
  if (drift < -0.2) return { icon: TrendingDown, label: 'Decreasing', color: 'text-green-500' };
  return { icon: Minus, label: 'Stable', color: 'text-blue-500' };
}

export function RAIScorePanel({ raiScore, csvData, userId }: RAIScorePanelProps) {
  const { historyData, isLoading: historyLoading } = useRAIHistory(userId);
  
  const raiValue = raiScore?.rai_score ?? 0;
  const raiDrift = raiScore?.rai_drift ?? 0;
  const chronotype = raiScore?.chronotype_class;
  const confidence = raiScore?.confidence_score ?? 0;
  
  const driftInfo = getDriftTrend(raiDrift);
  const DriftIcon = driftInfo.icon;

  // Format chart data - remove numeric labels
  const chartData = historyData.slice(-7).map(d => ({
    date: d.date,
    value: d.raiScore / 100 // Normalize to 0-1
  }));

  return (
    <div className="space-y-4">
      {/* Main Score Card */}
      <Card className="border-united-gold/30 bg-united-blue-muted/20">
        <CardHeader className="pb-3">
          <div className="flex items-start justify-between">
            <div>
              <CardTitle className="text-lg text-united-navy flex items-center gap-2">
                <Sun className="h-5 w-5 text-united-gold" />
                Rhythm Alignment Index
              </CardTitle>
              <CardDescription className="text-xs mt-1">
                How well your rhythms align with your personal template
              </CardDescription>
            </div>
            {chronotype && (
              <Badge variant="outline" className="flex items-center gap-1.5 border-united-gold">
                {getChronotypeIcon(chronotype)}
                <span className="capitalize">{chronotype}</span>
              </Badge>
            )}
          </div>
        </CardHeader>
        <CardContent>
          <div className="flex flex-col sm:flex-row items-center gap-6">
            {/* Gauge */}
            <div className="flex flex-col items-center">
              <CircadianGauge 
                value={raiValue} 
                size={140}
                showLabel={true}
              />
              <div className="mt-2 flex items-center gap-2">
                <span className="text-xs text-muted-foreground">Confidence:</span>
                <Badge 
                  variant="outline" 
                  className={cn(
                    "text-xs",
                    confidence >= 0.7 ? "border-green-500 text-green-600" :
                    confidence >= 0.4 ? "border-amber-500 text-amber-600" :
                    "border-gray-400 text-gray-500"
                  )}
                >
                  {confidence >= 0.7 ? 'High' : confidence >= 0.4 ? 'Medium' : 'Low'}
                </Badge>
              </div>
            </div>
            
            {/* Metrics */}
            <div className="flex-1 space-y-3 w-full">
              {/* Drift Indicator */}
              <div className="flex items-center justify-between p-3 bg-white dark:bg-card rounded-lg border border-united-blue-light/50">
                <span className="text-sm text-united-navy dark:text-foreground">ΔRAI Drift</span>
                <div className={cn("flex items-center gap-1.5", driftInfo.color)}>
                  <DriftIcon className="h-4 w-4" />
                  <span className="text-sm font-medium">{driftInfo.label}</span>
                </div>
              </div>
              
              {/* Template Similarity */}
              <div className="flex items-center justify-between p-3 bg-white dark:bg-card rounded-lg border border-united-blue-light/50">
                <span className="text-sm text-united-navy dark:text-foreground">Template Match</span>
                <CircadianStatusBadge 
                  status={raiValue >= 0.7 ? 'Aligned' : raiValue >= 0.4 ? 'Mildly Misaligned' : raiValue > 0 ? 'Disrupted' : 'Insufficient Data'} 
                  size="sm"
                />
              </div>
              
              {/* Time Sparsity */}
              <div className="flex items-center justify-between p-3 bg-white dark:bg-card rounded-lg border border-united-blue-light/50">
                <span className="text-sm text-united-navy dark:text-foreground">Session Consistency</span>
                <CircadianStatusBadge 
                  status={raiScore?.time_sparsity && raiScore.time_sparsity >= 0.6 ? 'Stable' : 'Variable'} 
                  size="sm"
                />
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* 7-Day Trend Chart */}
      <Card className="border-united-blue-light/50">
        <CardHeader className="pb-2">
          <CardTitle className="text-sm text-united-navy flex items-center gap-2">
            <TrendingUp className="h-4 w-4 text-united-gold" />
            7-Day RAI Trend
          </CardTitle>
        </CardHeader>
        <CardContent>
          {historyLoading ? (
            <div className="h-32 flex items-center justify-center">
              <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-united-gold" />
            </div>
          ) : chartData.length > 0 ? (
            <div className="h-32">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={chartData}>
                  <defs>
                    <linearGradient id="raiGradient" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="hsl(45, 50%, 52%)" stopOpacity={0.3} />
                      <stop offset="95%" stopColor="hsl(45, 50%, 52%)" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <XAxis 
                    dataKey="date" 
                    tick={{ fontSize: 10 }}
                    tickLine={false}
                    axisLine={false}
                  />
                  <YAxis hide domain={[0, 1]} />
                  <Tooltip 
                    content={({ active, payload }) => {
                      if (!active || !payload?.length) return null;
                      const value = payload[0].value as number;
                      const status = value >= 0.7 ? 'Aligned' : value >= 0.4 ? 'Mildly Misaligned' : 'Disrupted';
                      return (
                        <div className="bg-white dark:bg-card p-2 rounded shadow-lg border text-xs">
                          <CircadianStatusBadge status={status} size="sm" />
                        </div>
                      );
                    }}
                  />
                  <Area
                    type="monotone"
                    dataKey="value"
                    stroke="hsl(45, 50%, 52%)"
                    fill="url(#raiGradient)"
                    strokeWidth={2}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <div className="h-32 flex items-center justify-center text-sm text-muted-foreground">
              Insufficient data for trend visualization
            </div>
          )}
        </CardContent>
      </Card>

      {/* Compliance Footer */}
      <div className="flex items-center gap-1.5 text-xs text-muted-foreground px-1">
        <Shield className="h-3 w-3" />
        <span>AI Estimate – Not for Diagnostics</span>
      </div>
    </div>
  );
}

export default RAIScorePanel;
