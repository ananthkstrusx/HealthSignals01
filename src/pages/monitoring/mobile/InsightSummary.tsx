/**
 * Patient Insight Summary - Mobile Screen
 * Shows stability index, insights, and weekly trends
 */

import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { 
  Activity,
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  Bell,
  Calendar,
  ChevronRight,
  Heart,
  Info,
  Lightbulb,
  Minus,
  Sparkles,
  TrendingUp
} from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { cn } from '@/lib/utils';
import { format, subDays } from 'date-fns';
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  ResponsiveContainer,
  Tooltip
} from 'recharts';

interface InsightSummaryProps {
  patientId?: string;
}

interface DailyInsight {
  id: string;
  title: string;
  description: string;
  type: 'change' | 'matter' | 'action';
  severity: 'info' | 'warning' | 'critical';
}

export const InsightSummary: React.FC<InsightSummaryProps> = ({ patientId }) => {
  const [stabilityScore, setStabilityScore] = useState<number | null>(null);
  const [trendDirection, setTrendDirection] = useState<'up' | 'down' | 'stable'>('stable');
  const [weeklyData, setWeeklyData] = useState<Array<{ day: string; score: number }>>([]);
  const [insights, setInsights] = useState<DailyInsight[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    // Simulate loading data
    setIsLoading(true);
    
    // TODO: Fetch actual weekly trend data from database
    // For now, return empty array since we don't have real historical data
    setWeeklyData([]);

    // TODO: Fetch actual insights from database
    // For now, return empty array since we don't have real insights
    setInsights([]);

    // No trend data available without real historical data
    setTrendDirection('stable');
    setStabilityScore(null);
    setIsLoading(false);
  }, [patientId]);

  const getScoreColor = (score: number | null) => {
    if (score === null) return 'text-muted-foreground';
    if (score >= 80) return 'text-green-500';
    if (score >= 60) return 'text-yellow-500';
    if (score >= 40) return 'text-orange-500';
    return 'text-destructive';
  };

  const getScoreBackground = (score: number | null) => {
    if (score === null) return 'from-muted/20 to-muted/5';
    if (score >= 80) return 'from-green-500/20 to-green-500/5';
    if (score >= 60) return 'from-yellow-500/20 to-yellow-500/5';
    if (score >= 40) return 'from-orange-500/20 to-orange-500/5';
    return 'from-red-500/20 to-red-500/5';
  };

  const getTrendIcon = () => {
    switch (trendDirection) {
      case 'up': return <ArrowUp className="h-5 w-5 text-green-500" />;
      case 'down': return <ArrowDown className="h-5 w-5 text-destructive" />;
      default: return <Minus className="h-5 w-5 text-muted-foreground" />;
    }
  };

  const getInsightIcon = (type: string) => {
    switch (type) {
      case 'change': return <TrendingUp className="h-4 w-4 text-blue-500" />;
      case 'matter': return <Info className="h-4 w-4 text-purple-500" />;
      case 'action': return <Lightbulb className="h-4 w-4 text-yellow-500" />;
      default: return <Sparkles className="h-4 w-4" />;
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background p-4 space-y-4">
        <div className="h-40 bg-muted rounded-xl animate-pulse" />
        <div className="h-48 bg-muted rounded-xl animate-pulse" />
        <div className="space-y-3">
          {[...Array(3)].map((_, i) => (
            <div key={i} className="h-24 bg-muted rounded-xl animate-pulse" />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background p-4 pb-20 safe-area-inset">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold">Health Summary</h1>
          <p className="text-muted-foreground">{format(new Date(), 'EEEE, MMMM d')}</p>
        </div>
        <Button variant="outline" size="icon" className="relative">
          <Bell className="h-5 w-5" />
          <span className="absolute -top-1 -right-1 h-3 w-3 bg-destructive rounded-full" />
        </Button>
      </div>

      {/* Stability Score Hero Card */}
      <Card className={cn(
        "mb-6 overflow-hidden bg-gradient-to-br",
        getScoreBackground(stabilityScore)
      )}>
        <CardContent className="p-6">
          <div className="text-center">
            <p className="text-sm text-muted-foreground mb-2">Today's Stability Index</p>
            <div className="flex items-center justify-center gap-3">
              <span className={cn("text-6xl font-bold", getScoreColor(stabilityScore))}>
                {stabilityScore !== null ? Math.round(stabilityScore) : "--"}
              </span>
              <div className="flex flex-col items-center">
                {getTrendIcon()}
                <span className="text-xs text-muted-foreground">
                  {trendDirection === 'up' ? 'Improving' : 
                   trendDirection === 'down' ? 'Declining' : 'Stable'}
                </span>
              </div>
            </div>
            <div className="mt-4">
              <Progress 
                value={stabilityScore ?? 0} 
                className="h-2"
              />
            </div>
            <p className="text-sm text-muted-foreground mt-3">
              {stabilityScore === null 
                ? "Complete a health scan to see your stability index."
                : stabilityScore >= 80 
                  ? "Great! Your vitals are stable and healthy." 
                  : stabilityScore >= 60 
                    ? "Your health metrics are moderate. Keep monitoring."
                    : "Some metrics need attention. Follow recommendations."}
            </p>
          </div>
        </CardContent>
      </Card>

      {/* Weekly Trend Chart */}
      <Card className="mb-6">
        <CardHeader className="py-3 px-4">
          <CardTitle className="text-sm flex items-center gap-2">
            <Calendar className="h-4 w-4" />
            Weekly Trend
          </CardTitle>
        </CardHeader>
        <CardContent className="px-2 pb-4">
          <ResponsiveContainer width="100%" height={120}>
            <AreaChart data={weeklyData}>
              <defs>
                <linearGradient id="scoreGradient" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="hsl(var(--primary))" stopOpacity={0.3}/>
                  <stop offset="95%" stopColor="hsl(var(--primary))" stopOpacity={0}/>
                </linearGradient>
              </defs>
              <XAxis 
                dataKey="day" 
                axisLine={false}
                tickLine={false}
                tick={{ fontSize: 12 }}
              />
              <YAxis 
                hide 
                domain={[50, 100]}
              />
              <Tooltip 
                content={({ active, payload }) => {
                  if (active && payload && payload.length) {
                    return (
                      <div className="bg-background border rounded-lg px-3 py-2 shadow-lg">
                        <p className="text-sm font-medium">
                          Score: {Math.round(payload[0].value as number)}
                        </p>
                      </div>
                    );
                  }
                  return null;
                }}
              />
              <Area
                type="monotone"
                dataKey="score"
                stroke="hsl(var(--primary))"
                strokeWidth={2}
                fill="url(#scoreGradient)"
              />
            </AreaChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>

      {/* Insight Sections */}
      <div className="space-y-4">
        {/* What Changed Today */}
        <div>
          <h2 className="text-lg font-semibold mb-3 flex items-center gap-2">
            <TrendingUp className="h-5 w-5 text-blue-500" />
            What Changed Today
          </h2>
          {insights.filter(i => i.type === 'change').map(insight => (
            <Card key={insight.id} className="mb-2">
              <CardContent className="p-4">
                <div className="flex items-start gap-3">
                  {getInsightIcon(insight.type)}
                  <div>
                    <h4 className="font-medium text-sm">{insight.title}</h4>
                    <p className="text-sm text-muted-foreground mt-1">{insight.description}</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>

        {/* Why It Matters */}
        <div>
          <h2 className="text-lg font-semibold mb-3 flex items-center gap-2">
            <Info className="h-5 w-5 text-purple-500" />
            Why It Matters
          </h2>
          {insights.filter(i => i.type === 'matter').map(insight => (
            <Card key={insight.id} className="mb-2">
              <CardContent className="p-4">
                <div className="flex items-start gap-3">
                  {getInsightIcon(insight.type)}
                  <div>
                    <h4 className="font-medium text-sm">{insight.title}</h4>
                    <p className="text-sm text-muted-foreground mt-1">{insight.description}</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>

        {/* Suggested Actions */}
        <div>
          <h2 className="text-lg font-semibold mb-3 flex items-center gap-2">
            <Lightbulb className="h-5 w-5 text-yellow-500" />
            Suggested Actions
          </h2>
          {insights.filter(i => i.type === 'action').map(insight => (
            <Card key={insight.id} className={cn(
              "mb-2",
              insight.severity === 'warning' && "border-yellow-500/50",
              insight.severity === 'critical' && "border-destructive/50"
            )}>
              <CardContent className="p-4">
                <div className="flex items-start gap-3">
                  {insight.severity !== 'info' && (
                    <AlertTriangle className={cn(
                      "h-4 w-4 flex-shrink-0",
                      insight.severity === 'warning' && "text-yellow-500",
                      insight.severity === 'critical' && "text-destructive"
                    )} />
                  )}
                  {insight.severity === 'info' && getInsightIcon(insight.type)}
                  <div className="flex-1">
                    <h4 className="font-medium text-sm">{insight.title}</h4>
                    <p className="text-sm text-muted-foreground mt-1">{insight.description}</p>
                    <Button variant="link" size="sm" className="p-0 h-auto mt-2">
                      Learn more <ChevronRight className="h-3 w-3 ml-1" />
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>

      {/* Quick Actions */}
      <Card className="mt-6">
        <CardContent className="p-4">
          <div className="grid grid-cols-2 gap-3">
            <Button variant="outline" className="flex-col h-auto py-4">
              <Heart className="h-6 w-6 mb-2 text-red-500" />
              <span className="text-xs">View Vitals</span>
            </Button>
            <Button variant="outline" className="flex-col h-auto py-4">
              <Activity className="h-6 w-6 mb-2 text-blue-500" />
              <span className="text-xs">Full History</span>
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default InsightSummary;
