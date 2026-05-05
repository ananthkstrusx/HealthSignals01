/**
 * Time Context Banner Component
 * Displays the current time context classification for biomarker readings
 */

import React from 'react';
import { Info } from 'lucide-react';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { getTimeContextColorCue } from '@/services/forecura/timeAwareBiomarkerEngine';
import type { TimeContextMetadata } from '@/hooks/biomarkers/types';

interface TimeContextBannerProps {
  timeContext?: TimeContextMetadata;
  compact?: boolean;
}

export const TimeContextBanner: React.FC<TimeContextBannerProps> = ({ 
  timeContext,
  compact = false 
}) => {
  if (!timeContext) return null;

  const colorCue = getTimeContextColorCue(timeContext.time_context as any);
  
  const getContextColor = () => {
    if (timeContext.fasting_status === 'Fasting') return 'bg-blue-500/10 text-blue-700 border-blue-200';
    if (timeContext.fasting_status === 'Post-Prandial') return 'bg-orange-500/10 text-orange-700 border-orange-200';
    if (timeContext.fasting_status === 'Nocturnal') return 'bg-purple-500/10 text-purple-700 border-purple-200';
    return 'bg-slate-500/10 text-slate-700 border-slate-200';
  };

  if (compact) {
    return (
      <div className="flex items-center gap-2 text-sm">
        <span className="text-lg">{colorCue}</span>
        <Badge variant="outline" className={getContextColor()}>
          {timeContext.time_context}
        </Badge>
        {timeContext.hours_since_meal !== undefined && (
          <span className="text-muted-foreground text-xs">
            {timeContext.hours_since_meal.toFixed(1)}h since meal
          </span>
        )}
      </div>
    );
  }

  return (
    <Card className={`p-4 border-2 ${getContextColor()}`}>
      <div className="flex items-start gap-3">
        <div className="text-2xl">{colorCue}</div>
        <div className="flex-1 space-y-2">
          <div className="flex items-center gap-2">
            <h3 className="font-semibold">Current Reading Context</h3>
            <Badge variant="outline" className="font-mono">
              {timeContext.time_context}
            </Badge>
          </div>
          
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-sm">
            <div>
              <span className="text-muted-foreground">Status:</span>
              <span className="ml-2 font-medium">{timeContext.fasting_status}</span>
            </div>
            <div>
              <span className="text-muted-foreground">Phase:</span>
              <span className="ml-2 font-medium">{timeContext.time_phase}</span>
            </div>
            {timeContext.circadian_phase && (
              <div>
                <span className="text-muted-foreground">Circadian:</span>
                <span className="ml-2 font-medium">{timeContext.circadian_phase}</span>
              </div>
            )}
            {timeContext.hours_since_meal !== undefined && (
              <div>
                <span className="text-muted-foreground">Since Meal:</span>
                <span className="ml-2 font-medium">{timeContext.hours_since_meal.toFixed(1)}h</span>
              </div>
            )}
          </div>

          <div className="flex items-start gap-2 text-xs text-muted-foreground bg-background/50 p-2 rounded">
            <Info className="h-4 w-4 mt-0.5 flex-shrink-0" />
            <p>
              Auto-classified based on system time{timeContext.hours_since_meal ? ' and meal timing' : ''}. 
              Thresholds adjusted accordingly for clinical context.
            </p>
          </div>
        </div>
      </div>
    </Card>
  );
};
