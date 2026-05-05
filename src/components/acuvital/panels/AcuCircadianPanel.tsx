/**
 * AcuVital Circadian Panel
 * 
 * Displays circadian rhythm wellness indicators:
 * - Rhythm Alignment (RAI Score)
 * - Chronotype
 * - Session Summary
 * 
 * Rules:
 * - Pulls real data from CircadianRhythmProvider / useCircadianRhythm
 * - Labels only - no numeric point estimates
 * - Category visible only if ≥5 sessions
 */

import React, { useMemo, useEffect, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Moon, Sun, Clock, AlertCircle, TrendingUp, Activity, User } from 'lucide-react';
import { AcuVitalAIEstimateTooltip } from '../ui/AcuVitalAIEstimateTooltip';
import { useCircadianRhythm } from '@/hooks/useCircadianRhythm';
import { cn } from '@/lib/utils';
import { format } from 'date-fns';

// ============================================================================
// DESCRIPTIVE STATUS LABELS (NO NUMBERS)
// ============================================================================

type CircadianStatus = 'Aligned' | 'Moderate Drift' | 'Disrupted' | 'Stable' | 'Variable' | 'Insufficient Data' | 'Awaiting Data';

interface CircadianStatusConfig {
  label: CircadianStatus;
  bgClass: string;
  textClass: string;
  borderClass: string;
}

const CIRCADIAN_STATUS_CONFIG: Record<CircadianStatus, CircadianStatusConfig> = {
  'Aligned': {
    label: 'Aligned',
    bgClass: 'bg-green-50 dark:bg-green-900/20',
    textClass: 'text-green-700 dark:text-green-400',
    borderClass: 'border-green-200 dark:border-green-800',
  },
  'Stable': {
    label: 'Stable',
    bgClass: 'bg-green-50 dark:bg-green-900/20',
    textClass: 'text-green-700 dark:text-green-400',
    borderClass: 'border-green-200 dark:border-green-800',
  },
  'Moderate Drift': {
    label: 'Moderate Drift',
    bgClass: 'bg-yellow-50 dark:bg-yellow-900/20',
    textClass: 'text-yellow-700 dark:text-yellow-400',
    borderClass: 'border-yellow-200 dark:border-yellow-800',
  },
  'Variable': {
    label: 'Variable',
    bgClass: 'bg-yellow-50 dark:bg-yellow-900/20',
    textClass: 'text-yellow-700 dark:text-yellow-400',
    borderClass: 'border-yellow-200 dark:border-yellow-800',
  },
  'Disrupted': {
    label: 'Disrupted',
    bgClass: 'bg-orange-50 dark:bg-orange-900/20',
    textClass: 'text-orange-700 dark:text-orange-400',
    borderClass: 'border-orange-200 dark:border-orange-800',
  },
  'Insufficient Data': {
    label: 'Insufficient Data',
    bgClass: 'bg-blue-50 dark:bg-blue-900/20',
    textClass: 'text-blue-700 dark:text-blue-400',
    borderClass: 'border-blue-200 dark:border-blue-800',
  },
  'Awaiting Data': {
    label: 'Awaiting Data',
    bgClass: 'bg-muted/50',
    textClass: 'text-muted-foreground',
    borderClass: 'border-muted',
  },
};

// ============================================================================
// HELPER FUNCTIONS
// ============================================================================

function getRAIStatusLabel(raiScore: number | undefined, raiDrift: number | undefined): CircadianStatus {
  if (raiScore === undefined) return 'Awaiting Data';
  
  // RAI Score 0-1, higher is better
  if (raiScore >= 0.7 && (raiDrift ?? 0) < 0.2) return 'Aligned';
  if (raiScore >= 0.5 && (raiDrift ?? 0) < 0.4) return 'Moderate Drift';
  if (raiScore >= 0.3) return 'Variable';
  return 'Disrupted';
}

function getChronotypeLabel(chronotypeClass: string | undefined): string {
  if (!chronotypeClass) return 'Not Assessed';
  switch (chronotypeClass) {
    case 'morning': return 'Morning Lark';
    case 'evening': return 'Night Owl';
    case 'intermediate': return 'Intermediate';
    default: return chronotypeClass;
  }
}

function getSessionSufficiencyStatus(sessionCount: number, amCount: number, pmCount: number): CircadianStatus {
  if (sessionCount >= 5 && amCount >= 1 && pmCount >= 1) return 'Stable';
  if (sessionCount >= 3) return 'Variable';
  return 'Insufficient Data';
}

// ============================================================================
// MAIN COMPONENT
// ============================================================================

interface AcuCircadianPanelProps {
  userId?: string;
}

export function AcuCircadianPanel({ userId }: AcuCircadianPanelProps) {
  const { 
    raiScore, 
    chronotype, 
    sessions, 
    csvData,
    isLoading,
    refreshData
  } = useCircadianRhythm();
  
  const [, forceUpdate] = useState(0);

  // Listen for scan completion events
  useEffect(() => {
    const handleScanComplete = () => {
      forceUpdate(n => n + 1);
      refreshData();
    };
    window.addEventListener('acuvital:v1:scan-complete', handleScanComplete);
    return () => window.removeEventListener('acuvital:v1:scan-complete', handleScanComplete);
  }, [refreshData]);

  // Compute session breakdown
  const sessionMetrics = useMemo(() => {
    const amSessions = sessions.filter(s => s.session_type === 'morning').length;
    const pmSessions = sessions.filter(s => 
      s.session_type === 'evening' || s.session_type === 'midday'
    ).length;
    return { total: sessions.length, am: amSessions, pm: pmSessions };
  }, [sessions]);

  // Check sufficiency gate: ≥5 sessions with AM/PM mix
  const hasSufficientData = sessionMetrics.total >= 5 && sessionMetrics.am >= 1 && sessionMetrics.pm >= 1;

  // Derive display data
  const circadianMetrics = useMemo(() => {
    const raiStatus = getRAIStatusLabel(raiScore?.rai_score, raiScore?.rai_drift);
    const sessionStatus = getSessionSufficiencyStatus(sessionMetrics.total, sessionMetrics.am, sessionMetrics.pm);
    
    return [
      {
        id: 'rai-score',
        icon: TrendingUp,
        label: 'Rhythm Alignment',
        description: 'Sleep-wake cycle consistency based on RAI',
        status: hasSufficientData ? raiStatus : 'Insufficient Data',
        hasData: !!raiScore,
        detail: hasSufficientData && raiScore ? 
          `Confidence: ${(raiScore.confidence_score * 100).toFixed(0)}%` : undefined
      },
      {
        id: 'chronotype',
        icon: User,
        label: 'Chronotype',
        description: 'Your natural sleep-wake preference',
        status: chronotype ? 'Stable' : 'Awaiting Data',
        hasData: !!chronotype,
        detail: getChronotypeLabel(chronotype?.chronotype_class)
      },
      {
        id: 'session-quality',
        icon: Activity,
        label: 'Data Quality',
        description: 'Session coverage for accurate assessment',
        status: sessionStatus,
        hasData: sessionMetrics.total > 0,
        detail: `${sessionMetrics.total} sessions (${sessionMetrics.am} AM, ${sessionMetrics.pm} PM)`
      }
    ];
  }, [raiScore, chronotype, sessionMetrics, hasSufficientData]);

  // Get latest session timestamp
  const lastSessionDate = useMemo(() => {
    if (sessions.length === 0) return null;
    const sorted = [...sessions].sort((a, b) => 
      new Date(b.session_timestamp).getTime() - new Date(a.session_timestamp).getTime()
    );
    return new Date(sorted[0].session_timestamp);
  }, [sessions]);

  // Check if we have any meaningful data
  const hasData = circadianMetrics.some(m => m.hasData);

  if (isLoading) {
    return (
      <Card className="border-united-gold/30">
        <CardHeader className="pb-3">
          <CardTitle className="text-united-navy flex items-center gap-2">
            <Moon className="h-5 w-5 text-united-gold" />
            Circadian (Research)
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex items-center justify-center py-8">
            <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-united-gold" />
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="border-united-gold/30">
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <CardTitle className="text-united-navy flex items-center gap-2">
            <Moon className="h-5 w-5 text-united-gold" />
            Circadian (Research)
          </CardTitle>
          <div className="flex items-center gap-2">
            {hasSufficientData && (
              <Badge variant="outline" className="text-[10px] bg-green-100 text-green-800 border-green-300">
                RIL Active
              </Badge>
            )}
            {lastSessionDate && (
              <span className="text-xs text-muted-foreground">
                {format(lastSessionDate, 'MMM d, h:mm a')}
              </span>
            )}
          </div>
        </div>
      </CardHeader>
      <CardContent>
        {!hasData ? (
          <div className="flex flex-col items-center justify-center py-8 text-center">
            <AlertCircle className="h-8 w-8 text-muted-foreground/50 mb-3" />
            <p className="text-sm text-muted-foreground">
              No circadian data available
            </p>
            <p className="text-xs text-muted-foreground mt-1">
              Complete regular scans to unlock circadian insights
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {circadianMetrics.map((metric) => {
              const Icon = metric.icon;
              const config = CIRCADIAN_STATUS_CONFIG[metric.status];
              
              return (
                <div
                  key={metric.id}
                  className={cn(
                    "rounded-lg border p-3 flex flex-col gap-2",
                    config.borderClass,
                    config.bgClass,
                  )}
                >
                  {/* Parameter Name with Icon */}
                  <div className="flex items-center gap-2">
                    <Icon className="h-4 w-4 text-united-gold" />
                    <span className="text-sm font-medium text-united-navy dark:text-united-gold">
                      {metric.label}
                    </span>
                  </div>

                  {/* Status Badge - NO NUMBERS */}
                  <AcuVitalAIEstimateTooltip category="default" showIndicator>
                    <Badge
                      variant="outline"
                      className={cn(
                        "w-fit",
                        config.bgClass,
                        config.textClass,
                        config.borderClass,
                      )}
                    >
                      {metric.status}
                    </Badge>
                  </AcuVitalAIEstimateTooltip>

                  {/* Detail (e.g., chronotype name or session count) */}
                  {metric.detail && (
                    <span className="text-xs font-medium text-foreground/80">
                      {metric.detail}
                    </span>
                  )}

                  {/* Description */}
                  <span className="text-[10px] text-muted-foreground">
                    {metric.description}
                  </span>

                  {/* Data Status */}
                  <div className="flex flex-wrap items-center gap-1">
                    <Badge
                      variant="outline"
                      className={cn(
                        "text-[10px] w-fit",
                        metric.hasData
                          ? "bg-green-100 text-green-800 border-green-300 dark:bg-green-900/30 dark:text-green-400"
                          : "bg-muted text-muted-foreground"
                      )}
                    >
                      {metric.hasData ? 'Data Available' : 'Pending'}
                    </Badge>
                    {metric.hasData && hasSufficientData && (
                      <Badge variant="outline" className="text-[10px] bg-purple-100 text-purple-800 border-purple-300">
                        Inferred
                      </Badge>
                    )}
                  </div>

                  {/* AI Estimate Label */}
                  <span className="text-[10px] text-muted-foreground italic">AI Estimate – Not for Diagnostics</span>
                </div>
              );
            })}
          </div>
        )}
        
        {/* Sufficiency requirement note */}
        <div className="mt-4 pt-3 border-t text-center">
          <span className="text-[10px] text-muted-foreground italic">
            {hasSufficientData 
              ? 'Rhythm Intelligence Layer active • Data from circadian tile'
              : `Requires ≥5 sessions with AM/PM mix (${sessionMetrics.total}/5 sessions)`
            }
          </span>
        </div>
      </CardContent>
    </Card>
  );
}

export default AcuCircadianPanel;
