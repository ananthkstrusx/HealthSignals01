/**
 * MaturityBreakdownPanel Component
 * Shows temporal depth, completeness, coverage, stability, consistency
 * Qualitative labels only - no numerical scores exposed
 */

import { Layers, Clock, Grid3X3, Activity, GitBranch } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';

type QualitativeLevel = 'minimal' | 'shallow' | 'moderate' | 'deep' | 'extensive';

interface MaturityDimension {
  name: string;
  icon: React.ElementType;
  level: QualitativeLevel;
}

interface MaturityBreakdownPanelProps {
  temporalDepth?: QualitativeLevel;
  completeness?: QualitativeLevel;
  coverage?: QualitativeLevel;
  stability?: QualitativeLevel;
  consistency?: QualitativeLevel;
  className?: string;
}

const getLevelConfig = (level: QualitativeLevel) => {
  const levels: Record<QualitativeLevel, { label: string; segments: number; color: string }> = {
    minimal: { label: 'Minimal', segments: 1, color: 'bg-muted-foreground/40' },
    shallow: { label: 'Shallow', segments: 2, color: 'bg-amber-500/60' },
    moderate: { label: 'Moderate', segments: 3, color: 'bg-amber-500' },
    deep: { label: 'Deep', segments: 4, color: 'bg-blue-500' },
    extensive: { label: 'Extensive', segments: 5, color: 'bg-emerald-500' },
  };
  return levels[level];
};

const ProgressBar = ({ level }: { level: QualitativeLevel }) => {
  const config = getLevelConfig(level);
  const totalSegments = 5;

  return (
    <div className="flex gap-0.5">
      {Array.from({ length: totalSegments }).map((_, i) => (
        <div
          key={i}
          className={cn(
            "h-1.5 flex-1 rounded-full transition-colors",
            i < config.segments ? config.color : 'bg-muted/50'
          )}
        />
      ))}
    </div>
  );
};

export const MaturityBreakdownPanel = ({
  temporalDepth = 'deep',
  completeness = 'moderate',
  coverage = 'shallow',
  stability = 'extensive',
  consistency = 'deep',
  className,
}: MaturityBreakdownPanelProps) => {
  const dimensions: MaturityDimension[] = [
    { name: 'Temporal Depth', icon: Clock, level: temporalDepth },
    { name: 'Completeness', icon: Grid3X3, level: completeness },
    { name: 'Coverage', icon: Layers, level: coverage },
    { name: 'Stability', icon: Activity, level: stability },
    { name: 'Consistency', icon: GitBranch, level: consistency },
  ];

  return (
    <Card className={cn("border-border/50", className)}>
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <CardTitle className="text-sm font-medium flex items-center gap-2">
            <Layers className="h-4 w-4 text-primary" />
            Maturity Breakdown
          </CardTitle>
          <Badge variant="outline" className="text-[10px] text-muted-foreground">
            Qualitative
          </Badge>
        </div>
        <p className="text-xs text-muted-foreground">
          Five dimensions of context maturation
        </p>
      </CardHeader>
      <CardContent className="space-y-3">
        {dimensions.map((dimension) => {
          const config = getLevelConfig(dimension.level);
          return (
            <div key={dimension.name} className="space-y-1.5">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <dimension.icon className="h-3.5 w-3.5 text-muted-foreground" />
                  <span className="text-xs font-medium">{dimension.name}</span>
                </div>
                <Badge
                  variant="secondary"
                  className={cn(
                    "text-[10px] px-1.5 py-0",
                    dimension.level === 'extensive' && 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400',
                    dimension.level === 'deep' && 'bg-blue-500/10 text-blue-600 dark:text-blue-400',
                    dimension.level === 'moderate' && 'bg-amber-500/10 text-amber-600 dark:text-amber-400',
                    (dimension.level === 'shallow' || dimension.level === 'minimal') && 'bg-muted text-muted-foreground'
                  )}
                >
                  {config.label}
                </Badge>
              </div>
              <ProgressBar level={dimension.level} />
            </div>
          );
        })}

        <p className="text-[10px] text-muted-foreground text-center pt-3 italic border-t border-border/50 mt-4">
          No numerical scores — qualitative assessment only
        </p>
      </CardContent>
    </Card>
  );
};

export default MaturityBreakdownPanel;
