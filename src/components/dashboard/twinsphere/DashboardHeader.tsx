/**
 * TwinSphere™ Dashboard Header
 * 
 * Displays:
 * - TwinSphere Avatar (from /digital-twin)
 * - Health Score (from /digital-twin.health_score)
 * - Real-time status band (from /vitalfusion.state)
 * - Today's Forecast message (from /digital-twin.predictions)
 */

import React from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Heart, Activity, Brain, Zap, Shield, HelpCircle } from 'lucide-react';
import { cn } from '@/lib/utils';

interface DashboardHeaderProps {
  healthScore: number | null;
  stabilityIndex: number | null;
  avatarState: 'healthy' | 'attention' | 'concern' | 'critical' | null;
  currentState: 'stable' | 'mild_deviation' | 'moderate_risk' | 'high_risk' | null;
  forecastMessage: string | null;
  userName?: string;
}

const STATE_CONFIG = {
  stable: { label: 'Stable', color: 'bg-green-500', textColor: 'text-green-700', bgLight: 'bg-green-50' },
  mild_deviation: { label: 'Mild Deviation', color: 'bg-yellow-500', textColor: 'text-yellow-700', bgLight: 'bg-yellow-50' },
  moderate_risk: { label: 'Moderate Risk', color: 'bg-orange-500', textColor: 'text-orange-700', bgLight: 'bg-orange-50' },
  high_risk: { label: 'High Risk', color: 'bg-red-500', textColor: 'text-red-700', bgLight: 'bg-red-50' },
};

const AVATAR_CONFIG = {
  healthy: { icon: Heart, color: 'text-green-500', pulse: false },
  attention: { icon: Activity, color: 'text-yellow-500', pulse: true },
  concern: { icon: Brain, color: 'text-orange-500', pulse: true },
  critical: { icon: Zap, color: 'text-red-500', pulse: true },
};

export function DashboardHeader({
  healthScore,
  stabilityIndex,
  avatarState,
  currentState,
  forecastMessage,
  userName,
}: DashboardHeaderProps) {
  const stateConfig = currentState ? STATE_CONFIG[currentState] : null;
  const avatarConfig = avatarState ? AVATAR_CONFIG[avatarState] : null;
  const AvatarIcon = avatarConfig?.icon || HelpCircle;
  
  // Determine health score color
  const getScoreColor = (score: number | null) => {
    if (score === null) return 'text-muted-foreground';
    if (score >= 80) return 'text-green-600';
    if (score >= 60) return 'text-yellow-600';
    if (score >= 40) return 'text-orange-600';
    return 'text-red-600';
  };

  return (
    <Card className="border-0 shadow-lg bg-gradient-to-r from-united-blue-muted via-white to-united-blue-muted dark:from-slate-800 dark:via-slate-900 dark:to-slate-800">
      <CardContent className="p-4 sm:p-6">
        <div className="flex flex-col lg:flex-row items-start lg:items-center gap-4 lg:gap-6">
          {/* TwinSphere Avatar */}
          <div className="flex items-center gap-4">
            <div className={cn(
              "relative w-16 h-16 sm:w-20 sm:h-20 rounded-full flex items-center justify-center",
              "bg-gradient-to-br from-united-navy/20 to-united-blue/10 border-2 border-united-navy/30",
              avatarConfig?.pulse && "animate-pulse"
            )}>
              <AvatarIcon className={cn("w-8 h-8 sm:w-10 sm:h-10", avatarConfig?.color || "text-muted-foreground")} />
              {stateConfig && (
                <div className={cn(
                  "absolute -bottom-1 -right-1 w-5 h-5 rounded-full border-2 border-background",
                  stateConfig.color
                )} />
              )}
            </div>
            
            <div>
              <h2 className="text-lg sm:text-xl font-semibold text-united-navy dark:text-white">
                {userName ? `${userName}'s` : 'Your'} TwinSphere™
              </h2>
              {stateConfig ? (
                <Badge variant="outline" className={cn("mt-1", stateConfig.textColor, stateConfig.bgLight)}>
                  {stateConfig.label}
                </Badge>
              ) : (
                <Badge variant="outline" className="mt-1 text-muted-foreground">
                  Awaiting data
                </Badge>
              )}
            </div>
          </div>

          {/* Health Scores */}
          <div className="flex gap-6 sm:gap-8 flex-wrap">
            <div className="text-center">
              <div className="flex items-center justify-center gap-1 text-[10px] text-muted-foreground mb-0.5">
                <Shield className="h-2.5 w-2.5 text-united-navy/70" />
                AI Est.
              </div>
              <div className={cn("text-3xl sm:text-4xl font-bold", getScoreColor(healthScore))}>
                {healthScore !== null ? healthScore : "--"}
              </div>
              <div className="text-xs sm:text-sm text-muted-foreground">Health Score</div>
            </div>
            
            <div className="text-center">
              <div className="flex items-center justify-center gap-1 text-[10px] text-muted-foreground mb-0.5">
                <Shield className="h-2.5 w-2.5 text-united-navy/70" />
                AI Est.
              </div>
              <div className={cn("text-3xl sm:text-4xl font-bold", getScoreColor(stabilityIndex))}>
                {stabilityIndex !== null ? stabilityIndex : "--"}
              </div>
              <div className="text-xs sm:text-sm text-muted-foreground">Stability Index</div>
            </div>
          </div>

          {/* Today's Forecast - United Airlines Style */}
          <div className="flex-1 flex items-center gap-3 lg:justify-end">
            <div className="flex items-center gap-2 px-4 py-2 rounded-lg bg-gradient-to-r from-united-blue-muted to-united-gold-muted dark:from-united-navy-light/30 dark:to-united-gold/10 border border-united-navy/20 dark:border-united-gold/30">
              <div className="flex flex-col">
                <span className="text-xs font-semibold text-united-navy dark:text-united-gold-light uppercase tracking-wide">
                  Today's Forecast
                </span>
                <p className="text-sm text-united-navy-light dark:text-slate-200 max-w-xs lg:max-w-md">
                  {forecastMessage || "Complete a scan to receive your personalized health forecast."}
                </p>
              </div>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
