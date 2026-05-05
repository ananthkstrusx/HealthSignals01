/**
 * TwinMaturityPanel Component
 * Shows Digital Twin maturity level (read-only)
 * Improves interpretation reliability over time
 */

import { Sparkles, Calendar, TrendingUp, CheckCircle2, Circle } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { cn } from '@/lib/utils';

type MaturityLevel = 'nascent' | 'developing' | 'established' | 'mature';

interface MaturityMilestone {
  label: string;
  requirement: string;
  achieved: boolean;
}

interface TwinMaturityPanelProps {
  maturityLevel?: MaturityLevel;
  maturityScore?: number; // 0-100
  daysSinceCreation?: number;
  totalScans?: number;
  milestones?: MaturityMilestone[];
  className?: string;
}

const defaultMilestones: MaturityMilestone[] = [
  { label: 'First Scan', requirement: '1 scan completed', achieved: true },
  { label: 'Baseline Started', requirement: '7+ scans', achieved: true },
  { label: 'Pattern Recognition', requirement: '14+ days of data', achieved: true },
  { label: 'Reliable Baseline', requirement: '30+ days, 20+ scans', achieved: false },
  { label: 'Longitudinal Insight', requirement: '90+ days consistent', achieved: false },
];

const getMaturityConfig = (level: MaturityLevel) => {
  switch (level) {
    case 'mature':
      return { 
        label: 'Mature', 
        color: 'text-emerald-600 dark:text-emerald-400',
        bg: 'bg-emerald-500',
        description: 'Your Twin has established reliable longitudinal patterns'
      };
    case 'established':
      return { 
        label: 'Established', 
        color: 'text-blue-600 dark:text-blue-400',
        bg: 'bg-blue-500',
        description: 'Baseline patterns are forming with good reliability'
      };
    case 'developing':
      return { 
        label: 'Developing', 
        color: 'text-amber-600 dark:text-amber-400',
        bg: 'bg-amber-500',
        description: 'Building baseline with each new observation'
      };
    default:
      return { 
        label: 'Nascent', 
        color: 'text-muted-foreground',
        bg: 'bg-muted-foreground',
        description: 'Early stage — more data needed for patterns'
      };
  }
};

export const TwinMaturityPanel = ({
  maturityLevel = 'developing',
  maturityScore = 45,
  daysSinceCreation = 21,
  totalScans = 18,
  milestones = defaultMilestones,
  className,
}: TwinMaturityPanelProps) => {
  const config = getMaturityConfig(maturityLevel);
  const achievedCount = milestones.filter(m => m.achieved).length;

  return (
    <Card className={cn("border-border/50", className)}>
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <CardTitle className="text-sm font-medium flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-primary" />
            Twin Maturity
          </CardTitle>
          <Badge variant="outline" className={cn("text-xs", config.color)}>
            {config.label}
          </Badge>
        </div>
        <p className="text-xs text-muted-foreground">
          {config.description}
        </p>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Maturity Progress */}
        <div className="space-y-2">
          <div className="flex justify-between text-xs">
            <span className="text-muted-foreground">Maturity Progress</span>
            <span className="font-medium">{maturityScore}%</span>
          </div>
          <Progress value={maturityScore} className="h-2" />
        </div>

        {/* Stats */}
        <div className="grid grid-cols-2 gap-3">
          <div className="flex items-center gap-2 p-2 bg-muted/30 rounded-lg">
            <Calendar className="h-4 w-4 text-muted-foreground" />
            <div>
              <p className="text-sm font-semibold">{daysSinceCreation}</p>
              <p className="text-xs text-muted-foreground">days active</p>
            </div>
          </div>
          <div className="flex items-center gap-2 p-2 bg-muted/30 rounded-lg">
            <TrendingUp className="h-4 w-4 text-muted-foreground" />
            <div>
              <p className="text-sm font-semibold">{totalScans}</p>
              <p className="text-xs text-muted-foreground">total scans</p>
            </div>
          </div>
        </div>

        {/* Milestones */}
        <div className="space-y-2 pt-2">
          <p className="text-xs font-medium text-muted-foreground">
            Milestones ({achievedCount}/{milestones.length})
          </p>
          <div className="space-y-1.5">
            {milestones.map((milestone, index) => (
              <TooltipProvider key={index}>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <div className="flex items-center gap-2 cursor-help">
                      {milestone.achieved ? (
                        <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" />
                      ) : (
                        <Circle className="h-3.5 w-3.5 text-muted-foreground/50" />
                      )}
                      <span className={cn(
                        "text-xs",
                        milestone.achieved ? "text-foreground" : "text-muted-foreground"
                      )}>
                        {milestone.label}
                      </span>
                    </div>
                  </TooltipTrigger>
                  <TooltipContent>
                    <p className="text-xs">{milestone.requirement}</p>
                  </TooltipContent>
                </Tooltip>
              </TooltipProvider>
            ))}
          </div>
        </div>

        <p className="text-xs text-muted-foreground pt-2 italic">
          Reliability improves with consistent longitudinal data
        </p>
      </CardContent>
    </Card>
  );
};

export default TwinMaturityPanel;
