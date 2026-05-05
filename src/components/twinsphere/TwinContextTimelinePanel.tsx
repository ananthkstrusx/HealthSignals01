/**
 * Twin Context Timeline Panel
 * Visualizes milestones where context depth increased
 * Read-only - labels milestones as "context maturation events"
 */

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Clock, CheckCircle2, Circle, Flag } from 'lucide-react';
import { useTwinBaseline } from '@/pages/ai/twinsphere/hooks/useTwinBaseline';
import { cn } from '@/lib/utils';

interface TwinContextTimelinePanelProps {
  className?: string;
}

interface Milestone {
  id: string;
  label: string;
  description: string;
  requiredScans: number;
  requiredDays: number;
  type: 'data' | 'coverage' | 'stability';
}

const milestones: Milestone[] = [
  { id: 'first-scan', label: 'Initial Observation', description: 'First data point recorded', requiredScans: 1, requiredDays: 0, type: 'data' },
  { id: 'baseline-init', label: 'Baseline Initialization', description: 'Minimum data for baseline calculation', requiredScans: 3, requiredDays: 1, type: 'data' },
  { id: 'week-coverage', label: 'Weekly Coverage', description: 'One week of longitudinal data', requiredScans: 5, requiredDays: 7, type: 'coverage' },
  { id: 'pattern-ready', label: 'Pattern Detection Ready', description: 'Sufficient data for pattern recognition', requiredScans: 8, requiredDays: 10, type: 'stability' },
  { id: 'month-coverage', label: 'Monthly Coverage', description: 'One month of historical context', requiredScans: 12, requiredDays: 30, type: 'coverage' },
  { id: 'full-maturity', label: 'Full Context Maturity', description: 'Comprehensive longitudinal context established', requiredScans: 20, requiredDays: 60, type: 'stability' },
];

export const TwinContextTimelinePanel = ({ className }: TwinContextTimelinePanelProps) => {
  const baseline = useTwinBaseline();
  
  const isMilestoneReached = (m: Milestone) => 
    baseline.scanCount >= m.requiredScans && baseline.daysSinceFirstScan >= m.requiredDays;

  const reachedCount = milestones.filter(isMilestoneReached).length;
  const nextMilestone = milestones.find(m => !isMilestoneReached(m));

  const getTypeColor = (type: Milestone['type']) => {
    switch (type) {
      case 'data': return 'bg-blue-500';
      case 'coverage': return 'bg-purple-500';
      case 'stability': return 'bg-green-500';
    }
  };

  const getTypeBadgeColor = (type: Milestone['type']) => {
    switch (type) {
      case 'data': return 'bg-blue-500/10 text-blue-600 border-blue-500/20';
      case 'coverage': return 'bg-purple-500/10 text-purple-600 border-purple-500/20';
      case 'stability': return 'bg-green-500/10 text-green-600 border-green-500/20';
    }
  };

  return (
    <Card className={cn("border-primary/20", className)}>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center gap-2 text-base">
          <div className="p-1.5 rounded-lg bg-primary/10">
            <Clock className="h-4 w-4 text-primary" />
          </div>
          Context Maturation Timeline
          <Badge variant="default" className="ml-auto text-xs">
            {reachedCount}/{milestones.length} Milestones
          </Badge>
        </CardTitle>
      </CardHeader>
      <CardContent>
        {/* Next Milestone Highlight */}
        {nextMilestone && (
          <div className="mb-4 p-3 rounded-lg bg-primary/5 border border-primary/20">
            <div className="flex items-center gap-2 mb-1">
              <Flag className="h-4 w-4 text-primary" />
              <span className="text-sm font-medium">Next: {nextMilestone.label}</span>
            </div>
            <p className="text-xs text-muted-foreground">
              Requires {nextMilestone.requiredScans} scans and {nextMilestone.requiredDays} days
            </p>
            <div className="flex gap-4 mt-2 text-xs">
              <span className="text-muted-foreground">
                Scans: {baseline.scanCount}/{nextMilestone.requiredScans}
              </span>
              <span className="text-muted-foreground">
                Days: {baseline.daysSinceFirstScan}/{nextMilestone.requiredDays}
              </span>
            </div>
          </div>
        )}

        {/* Timeline */}
        <div className="relative">
          {/* Timeline Line */}
          <div className="absolute left-3 top-3 bottom-3 w-0.5 bg-border" />
          
          <div className="space-y-3">
            {milestones.map((milestone, index) => {
              const reached = isMilestoneReached(milestone);
              return (
                <div key={milestone.id} className="relative flex items-start gap-3 pl-1">
                  {/* Timeline Node */}
                  <div className={cn(
                    "relative z-10 w-5 h-5 rounded-full flex items-center justify-center shrink-0",
                    reached ? getTypeColor(milestone.type) : "bg-muted border-2 border-border"
                  )}>
                    {reached ? (
                      <CheckCircle2 className="h-3 w-3 text-white" />
                    ) : (
                      <Circle className="h-2 w-2 text-muted-foreground" />
                    )}
                  </div>
                  
                  {/* Milestone Content */}
                  <div className={cn(
                    "flex-1 pb-3",
                    !reached && "opacity-50"
                  )}>
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-sm font-medium">{milestone.label}</span>
                      <Badge variant="outline" className={cn("text-xs", getTypeBadgeColor(milestone.type))}>
                        {milestone.type}
                      </Badge>
                      {reached && (
                        <Badge variant="secondary" className="text-xs">Reached</Badge>
                      )}
                    </div>
                    <p className="text-xs text-muted-foreground mt-0.5">
                      {milestone.description}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <p className="text-xs text-muted-foreground pt-3 border-t border-border/50 mt-2">
          Milestones represent context maturation events based on data accumulation only.
        </p>
      </CardContent>
    </Card>
  );
};
