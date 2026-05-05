/**
 * CohortSummaryPanel Component
 * De-identified, aggregated cohort metrics (super_user only)
 * No individual cross-subject drill-down
 */

import { Users, Lock, Eye, BarChart3, AlertTriangle } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { cn } from '@/lib/utils';
import { CohortSummary } from '@/hooks/useCTMData';

interface CohortSummaryPanelProps {
  summaries: CohortSummary[];
  className?: string;
}

export const CohortSummaryPanel = ({
  summaries,
  className,
}: CohortSummaryPanelProps) => {
  const latestSummary = summaries[0];

  const participantStats = latestSummary ? [
    { label: 'Active', value: latestSummary.active_participants, color: 'bg-emerald-500' },
    { label: 'Completed', value: latestSummary.completed_participants, color: 'bg-blue-500' },
    { label: 'Withdrawn', value: latestSummary.withdrawn_participants, color: 'bg-amber-500' },
  ] : [];

  const totalParticipants = latestSummary?.total_participants || 0;
  const genderDist = latestSummary?.gender_distribution as Record<string, number> || {};

  return (
    <Card className={cn("border-border/50", className)}>
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <CardTitle className="text-sm font-medium flex items-center gap-2">
            <Users className="h-4 w-4 text-primary" />
            Cohort Summary
          </CardTitle>
          <Badge variant="outline" className="text-xs text-amber-600">
            <Lock className="h-3 w-3 mr-1" />
            super_user only
          </Badge>
        </div>
        <p className="text-xs text-muted-foreground">
          De-identified, aggregated metrics
        </p>
      </CardHeader>
      <CardContent className="space-y-4">
        {!latestSummary ? (
          <div className="text-center py-6 text-muted-foreground">
            <BarChart3 className="h-8 w-8 mx-auto mb-2 opacity-50" />
            <p className="text-sm">No cohort data available</p>
            <p className="text-xs">Summary will appear when participants are enrolled</p>
          </div>
        ) : (
          <>
            {/* Total Participants */}
            <div className="flex items-center justify-center py-4">
              <div className="text-center">
                <p className="text-4xl font-bold">{totalParticipants}</p>
                <p className="text-sm text-muted-foreground">Total Participants</p>
              </div>
            </div>

            {/* Participant Status Breakdown */}
            <div className="space-y-2">
              {participantStats.map((stat, index) => {
                const percentage = totalParticipants > 0 
                  ? (stat.value / totalParticipants) * 100 
                  : 0;
                return (
                  <div key={index} className="space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-muted-foreground">{stat.label}</span>
                      <span className="font-medium">{stat.value} ({percentage.toFixed(1)}%)</span>
                    </div>
                    <div className="h-1.5 bg-muted rounded-full overflow-hidden">
                      <div 
                        className={cn("h-full rounded-full transition-all", stat.color)}
                        style={{ width: `${percentage}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Demographics (Aggregated) */}
            <div className="grid grid-cols-2 gap-3 pt-2">
              <div className="p-2 bg-muted/30 rounded-lg">
                <p className="text-xs text-muted-foreground mb-1">Age Range</p>
                <p className="text-sm font-medium">
                  {latestSummary.age_range_min && latestSummary.age_range_max 
                    ? `${latestSummary.age_range_min} - ${latestSummary.age_range_max} years`
                    : 'Not available'}
                </p>
              </div>
              <div className="p-2 bg-muted/30 rounded-lg">
                <p className="text-xs text-muted-foreground mb-1">Gender Distribution</p>
                <div className="flex gap-2 text-xs">
                  {Object.entries(genderDist).map(([gender, count]) => (
                    <span key={gender} className="font-medium">
                      {gender}: {count}
                    </span>
                  ))}
                  {Object.keys(genderDist).length === 0 && (
                    <span className="text-muted-foreground">Not available</span>
                  )}
                </div>
              </div>
            </div>

            {/* Last Generated */}
            <div className="flex items-center justify-between pt-2 border-t border-border/30 text-xs text-muted-foreground">
              <span>Summary generated</span>
              <span>{new Date(latestSummary.summary_generated_at).toLocaleString()}</span>
            </div>
          </>
        )}

        {/* Privacy Notice */}
        <div className="flex items-start gap-2 p-2 bg-amber-500/10 rounded-lg border border-amber-500/20">
          <AlertTriangle className="h-4 w-4 text-amber-500 mt-0.5 flex-shrink-0" />
          <div className="space-y-1">
            <p className="text-xs text-foreground font-medium">
              No individual cross-subject drill-down
            </p>
            <p className="text-xs text-muted-foreground">
              All data is de-identified and aggregated. Individual participant records are not accessible.
            </p>
          </div>
        </div>
      </CardContent>
    </Card>
  );
};

export default CohortSummaryPanel;
