/**
 * TwinSphereDashboard Component
 * Main dashboard assembly - Living Digital Twin UI
 * Panel-driven layout with Forecura purple gradient accents
 */

import { useMemo } from 'react';
import { Shield } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { TwinPulseIndicator } from './TwinPulseIndicator';
import { HealthSummaryPanel } from './HealthSummaryPanel';
import { TodayForecastPanel } from './TodayForecastPanel';
import { TwinInsightPanel } from './TwinInsightPanel';
import { FooterConfidenceNote } from './FooterConfidenceNote';
import { StabilityState } from './StabilityIndicator';
import { useTwinFreshness } from '@/hooks/useTwinFreshness';
import { cn } from '@/lib/utils';

interface TwinSphereDashboardProps {
  // Health metrics - from backend (no modification)
  healthScore: number;
  previousHealthScore?: number;
  confidence: number;
  lastUpdated?: Date | string;
  
  // Optional overrides for stability state
  stabilityState?: StabilityState;
  
  className?: string;
}

// Derive stability state from confidence and score delta
const deriveStabilityState = (
  score: number,
  prevScore: number | undefined,
  confidence: number
): StabilityState => {
  if (confidence < 40) return 'rebalancing';
  
  const delta = prevScore != null ? Math.abs(score - prevScore) : 0;
  
  if (delta > 10) return 'under_load';
  if (delta > 5) return 'recovering';
  return 'stable';
};

export const TwinSphereDashboard = ({
  healthScore,
  previousHealthScore,
  confidence,
  lastUpdated,
  stabilityState: overrideStabilityState,
  className,
}: TwinSphereDashboardProps) => {
  const freshness = useTwinFreshness(lastUpdated);
  
  const stabilityState = useMemo(() => {
    if (overrideStabilityState) return overrideStabilityState;
    return deriveStabilityState(healthScore, previousHealthScore, confidence);
  }, [healthScore, previousHealthScore, confidence, overrideStabilityState]);

  return (
    <div className={cn("space-y-6", className)}>
      {/* Header Bar */}
      <header className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <TwinPulseIndicator isFresh={freshness.isFresh} />
          <div>
            <h1 className="text-xl font-bold flex items-center gap-2">
              <Shield className="h-5 w-5 text-primary" />
              TwinSphere™ Dashboard
            </h1>
            <p className="text-xs text-muted-foreground">
              Living Digital Twin
            </p>
          </div>
        </div>
        
        <div className="flex items-center gap-2">
          <Badge 
            variant={freshness.isFresh ? "default" : "secondary"}
            className="text-xs"
          >
            {freshness.isFresh ? 'Live' : 'Syncing...'}
          </Badge>
          <span className="text-xs text-muted-foreground">
            {freshness.relativeTime}
          </span>
        </div>
      </header>

      {/* Main Content Grid */}
      <div className="grid gap-4 md:grid-cols-2">
        {/* Identity Panel - Primary focal point */}
        <div className="md:col-span-2">
          <HealthSummaryPanel
            score={healthScore}
            previousScore={previousHealthScore}
            stabilityState={stabilityState}
            confidence={confidence}
            lastUpdated={freshness.relativeTime}
          />
        </div>

        {/* Today's Forecast Panel */}
        <TodayForecastPanel />

        {/* Twin Insight Panel */}
        <TwinInsightPanel
          stabilityState={stabilityState}
          confidence={confidence}
        />
      </div>

      {/* Footer Confidence Note */}
      <FooterConfidenceNote />
    </div>
  );
};

export default TwinSphereDashboard;
