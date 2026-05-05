/**
 * HealthSummaryPanel Component
 * Primary trust surface - combines HealthScoreRing, StabilityIndicator, ConfidenceMeter
 * 
 * Clinical Language Spec Compliance:
 * - Physician guidance shown for low confidence or rebalancing stability
 */

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { HealthScoreRing } from './HealthScoreRing';
import { StabilityIndicator, StabilityState } from './StabilityIndicator';
import { ConfidenceMeter } from './ConfidenceMeter';
import { Stethoscope } from 'lucide-react';
import { cn } from '@/lib/utils';

interface HealthSummaryPanelProps {
  score: number;
  previousScore?: number;
  stabilityState: StabilityState;
  confidence: number;
  lastUpdated?: string;
  className?: string;
}

// Cap confidence at 90% per clinical language specification
const capConfidence = (value: number): number => Math.min(value, 90);

// Determine if physician guidance should be shown
const shouldShowPhysicianGuidance = (confidence: number, stabilityState: StabilityState): { show: boolean; reason: string } => {
  const capped = capConfidence(confidence);
  if (capped < 50) {
    return { show: true, reason: 'Signal quality was suboptimal.' };
  }
  if (stabilityState === 'rebalancing') {
    return { show: true, reason: 'Baseline is adjusting to new patterns.' };
  }
  return { show: false, reason: '' };
};

export const HealthSummaryPanel = ({
  score,
  previousScore,
  stabilityState,
  confidence,
  lastUpdated,
  className,
}: HealthSummaryPanelProps) => {
  const physicianGuidance = shouldShowPhysicianGuidance(confidence, stabilityState);

  return (
    <Card className={cn("border-primary/20 bg-gradient-to-br from-card to-primary/5", className)}>
      <CardHeader className="pb-2">
        <CardTitle className="text-lg font-semibold text-center">
          Health Summary
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* Health Score Ring - Primary focal point */}
        <div className="flex justify-center">
          <HealthScoreRing
            score={score}
            previousScore={previousScore}
            lastUpdated={lastUpdated}
            size={160}
          />
        </div>

        {/* Stability Indicator */}
        <StabilityIndicator state={stabilityState} />

        {/* Confidence Meter */}
        <div className="px-4">
          <ConfidenceMeter confidence={confidence} />
        </div>

        {/* Physician Guidance Note - shown for low confidence or rebalancing */}
        {physicianGuidance.show && (
          <div className="flex items-start gap-2 p-2.5 rounded-lg bg-amber-500/10 border border-amber-500/30 mx-4">
            <Stethoscope className="h-4 w-4 text-amber-600 dark:text-amber-400 mt-0.5 flex-shrink-0" />
            <div className="text-xs">
              <p className="font-medium text-amber-700 dark:text-amber-300">Check with your physician</p>
              <p className="text-muted-foreground">{physicianGuidance.reason}</p>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
};

export default HealthSummaryPanel;
