/**
 * TwinInsightPanel Component
 * Dynamic explanatory text that changes even when values don't
 * Explains why things look stable
 */

import { useMemo } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Brain } from 'lucide-react';
import { cn } from '@/lib/utils';

// Pool of insight messages that rotate contextually
const stableInsights = [
  "Your signals remain consistent with recent patterns.",
  "No deviations outside your normal range detected.",
  "Recent scans reinforce baseline confidence.",
  "Your Digital Twin continues to align with established trends.",
  "Measurements are tracking within expected parameters.",
  "Pattern consistency supports reliable estimation.",
];

const recoveringInsights = [
  "Early signs suggest your metrics are returning to baseline.",
  "Recovery patterns are emerging in recent observations.",
  "Your signals show gradual improvement toward normal ranges.",
];

const lowConfidenceInsights = [
  "Additional data will help refine your Digital Twin accuracy.",
  "More observations are needed for reliable insight.",
  "Your baseline is still being established.",
];

interface TwinInsightPanelProps {
  stabilityState: 'stable' | 'recovering' | 'rebalancing' | 'under_load';
  confidence: number;
  className?: string;
}

export const TwinInsightPanel = ({
  stabilityState,
  confidence,
  className,
}: TwinInsightPanelProps) => {
  // Select insight based on state and add temporal variation
  const insight = useMemo(() => {
    // Use hour and day to create deterministic but varying selection
    const now = new Date();
    const seed = now.getHours() + now.getDay() * 24;
    
    let pool: string[];
    
    if (confidence < 50) {
      pool = lowConfidenceInsights;
    } else if (stabilityState === 'recovering') {
      pool = recoveringInsights;
    } else {
      pool = stableInsights;
    }
    
    const index = seed % pool.length;
    return pool[index];
  }, [stabilityState, confidence]);

  return (
    <Card className={cn("bg-ai-muted/30 border-ai/20", className)}>
      <CardHeader className="pb-2">
        <CardTitle className="text-base font-medium flex items-center gap-2">
          <Brain className="h-4 w-4 text-ai" />
          Twin Insight
        </CardTitle>
      </CardHeader>
      <CardContent>
        <p className="text-sm text-foreground/80 leading-relaxed italic">
          "{insight}"
        </p>
      </CardContent>
    </Card>
  );
};

export default TwinInsightPanel;
