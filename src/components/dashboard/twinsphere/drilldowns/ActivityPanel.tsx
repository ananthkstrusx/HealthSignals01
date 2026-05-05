/**
 * Activity Drilldown Panel
 * 
 * Data Sources:
 * - vitalfusion.activity_fusion (Primary: fused metrics)
 * - healthdata.activity_history (Secondary: historical logs)
 */

import React from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Footprints, Flame, Clock, Moon, Target, TrendingUp, Watch } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { cn } from '@/lib/utils';

interface ActivityPanelProps {
  activity: {
    steps: number;
    active_minutes: number;
    calories_burned: number;
    sleep_quality: number;
  } | null;
  activityHistory: Array<{
    date: string;
    steps: number;
    active_minutes: number;
  }>;
}

const DAILY_GOALS = {
  steps: 10000,
  active_minutes: 30,
  calories_burned: 2000,
  sleep_quality: 85,
};

export function ActivityPanel({ activity, activityHistory }: ActivityPanelProps) {
  // Only use real data - no mock data generation
  const chartData = activityHistory.length > 0
    ? activityHistory.slice(0, 7).map(h => ({
        date: new Date(h.date).toLocaleDateString('en-US', { weekday: 'short' }),
        steps: h.steps,
        active: h.active_minutes,
      }))
    : [];

  if (!activity) {
    return (
      <Card>
        <CardContent className="p-6 text-center text-muted-foreground">
          No activity data available
        </CardContent>
      </Card>
    );
  }

  const metrics = [
    {
      key: 'steps',
      label: 'Steps',
      value: activity.steps,
      goal: DAILY_GOALS.steps,
      icon: Footprints,
      unit: '',
      color: 'text-blue-600',
      bgColor: 'bg-blue-100 dark:bg-blue-900/30',
    },
    {
      key: 'active_minutes',
      label: 'Active Minutes',
      value: activity.active_minutes,
      goal: DAILY_GOALS.active_minutes,
      icon: Clock,
      unit: 'min',
      color: 'text-green-600',
      bgColor: 'bg-green-100 dark:bg-green-900/30',
    },
    {
      key: 'calories_burned',
      label: 'Calories Burned',
      value: activity.calories_burned,
      goal: DAILY_GOALS.calories_burned,
      icon: Flame,
      unit: 'kcal',
      color: 'text-orange-600',
      bgColor: 'bg-orange-100 dark:bg-orange-900/30',
    },
    {
      key: 'sleep_quality',
      label: 'Sleep Quality',
      value: activity.sleep_quality,
      goal: DAILY_GOALS.sleep_quality,
      icon: Moon,
      unit: '%',
      color: 'text-united-navy dark:text-united-gold-light',
      bgColor: 'bg-united-navy/10 dark:bg-united-navy/30',
    },
  ];

  return (
    <div className="space-y-4">
      {/* Preamble */}
      <Card className="border-primary/20 bg-primary/5">
        <CardContent className="p-4">
          <h3 className="font-semibold text-sm mb-1">🏃 Activity & Lifestyle</h3>
          <p className="text-xs text-muted-foreground">
            Activity metrics fused from Forecura Vytalynx wearable integrations and Health Data Management logs.
            Track daily progress toward health goals.
          </p>
        </CardContent>
      </Card>

      {/* Today's Activity Grid */}
      <div className="grid grid-cols-2 gap-3">
        {metrics.map((metric) => {
          const Icon = metric.icon;
          const progress = Math.min((metric.value / metric.goal) * 100, 100);
          const isGoalMet = metric.value >= metric.goal;

          return (
            <Card key={metric.key} className={cn("overflow-hidden", metric.bgColor)}>
              <CardContent className="p-4">
                <div className="flex items-start justify-between mb-2">
                  <div className={cn("p-2 rounded-lg bg-background/60")}>
                    <Icon className={cn("w-5 h-5", metric.color)} />
                  </div>
                  {isGoalMet && (
                    <Badge className="bg-green-500 text-white text-[10px]">
                      <Target className="w-3 h-3 mr-1" />
                      Goal!
                    </Badge>
                  )}
                </div>
                
                <div className={cn("text-2xl font-bold", metric.color)}>
                  {metric.value.toLocaleString()}
                  {metric.unit && <span className="text-sm font-normal ml-1">{metric.unit}</span>}
                </div>
                <div className="text-xs text-muted-foreground mb-2">{metric.label}</div>
                
                <Progress value={progress} className="h-1.5" />
                <div className="flex justify-between mt-1 text-[10px] text-muted-foreground">
                  <span>{Math.round(progress)}%</span>
                  <span>Goal: {metric.goal.toLocaleString()}</span>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* Weekly Activity Chart */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-sm flex items-center gap-2">
            <TrendingUp className="w-4 h-4" />
            Weekly Activity Overview
          </CardTitle>
          <CardDescription className="text-xs">
            Daily steps and active minutes for the past week
          </CardDescription>
        </CardHeader>
        <CardContent>
          {chartData.length > 0 ? (
            <>
              <div className="h-56">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={chartData}>
                    <CartesianGrid strokeDasharray="3 3" className="opacity-30" />
                    <XAxis dataKey="date" tick={{ fontSize: 10 }} />
                    <YAxis yAxisId="steps" orientation="left" tick={{ fontSize: 10 }} />
                    <YAxis yAxisId="active" orientation="right" tick={{ fontSize: 10 }} />
                    <Tooltip contentStyle={{ fontSize: 11 }} />
                    <Bar yAxisId="steps" dataKey="steps" fill="#3b82f6" radius={[4, 4, 0, 0]} name="Steps" />
                    <Bar yAxisId="active" dataKey="active" fill="#22c55e" radius={[4, 4, 0, 0]} name="Active Min" />
                  </BarChart>
                </ResponsiveContainer>
              </div>
              <div className="flex items-center justify-center gap-6 mt-2 text-xs text-muted-foreground">
                <div className="flex items-center gap-1.5">
                  <div className="w-3 h-3 rounded bg-blue-500" />
                  <span>Steps</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <div className="w-3 h-3 rounded bg-green-500" />
                  <span>Active Minutes</span>
                </div>
              </div>
            </>
          ) : (
            <div className="text-center py-8 text-muted-foreground">
              <Watch className="h-8 w-8 mx-auto mb-2 opacity-50" />
              <p className="text-sm">No weekly activity history available</p>
              <p className="text-xs mt-1">Connect a wearable device to track activity trends</p>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Data Source Badge */}
      <div className="flex items-center justify-center gap-2">
        <Badge variant="outline" className="text-[10px]">Primary: Forecura Vytalynx</Badge>
        <Badge variant="outline" className="text-[10px]">Secondary: Health Data</Badge>
      </div>
    </div>
  );
}
