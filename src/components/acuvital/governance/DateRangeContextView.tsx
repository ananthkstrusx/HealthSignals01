/**
 * DateRangeContextView
 * When user selects Date Range, latest snapshot remains at top,
 * date range trends appear below as context.
 */

import React from 'react';
import { CalendarDays, TrendingUp } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { VitalsTrendsPanel } from '@/components/acuvital/panels/VitalsTrendsPanel';
import { MetabolicTrendsPanel } from '@/components/acuvital/panels/MetabolicTrendsPanel';
import type { PeriodSelection } from '@/services/clinical-oversight/governance/coaTypes';

interface DateRangeContextViewProps {
  periodSelection: PeriodSelection;
}

export function DateRangeContextView({ periodSelection }: DateRangeContextViewProps) {
  if (periodSelection.type !== 'date_range') return null;

  const startLabel = periodSelection.startDate?.toLocaleDateString() ?? '—';
  const endLabel = periodSelection.endDate?.toLocaleDateString() ?? '—';

  return (
    <div className="space-y-4 mt-6">
      {/* Context header */}
      <Card className="border-united-gold/20 bg-united-blue-muted/5">
        <CardHeader className="pb-2">
          <div className="flex items-center gap-2">
            <CalendarDays className="h-5 w-5 text-united-gold" />
            <CardTitle className="text-sm text-united-navy dark:text-white">
              Historical Context
            </CardTitle>
            <Badge variant="outline" className="text-[10px]">
              {startLabel} — {endLabel}
            </Badge>
          </div>
          <CardDescription className="text-xs">
            Trend data shown below for context only. Latest snapshot values above remain the primary reference.
          </CardDescription>
        </CardHeader>
      </Card>

      {/* Trend panels */}
      <div className="space-y-4 opacity-90">
        <div className="flex items-center gap-2 px-1">
          <TrendingUp className="h-4 w-4 text-muted-foreground" />
          <span className="text-xs font-medium text-muted-foreground uppercase tracking-wide">
            Vitals Trajectory
          </span>
        </div>
        <VitalsTrendsPanel />

        <div className="flex items-center gap-2 px-1 mt-4">
          <TrendingUp className="h-4 w-4 text-muted-foreground" />
          <span className="text-xs font-medium text-muted-foreground uppercase tracking-wide">
            Metabolic Trajectory
          </span>
        </div>
        <MetabolicTrendsPanel />
      </div>
    </div>
  );
}
