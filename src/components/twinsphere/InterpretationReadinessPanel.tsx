/**
 * Interpretation Readiness Panel
 * Indicates which interpretations are available at current maturity level
 * Read-only - interpretations expand only when data thresholds are met
 */

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { CheckCircle2, Circle, Lock, Eye } from 'lucide-react';
import { useTwinBaseline } from '@/pages/ai/twinsphere/hooks/useTwinBaseline';
import { cn } from '@/lib/utils';

interface InterpretationReadinessPanelProps {
  className?: string;
}

interface Interpretation {
  id: string;
  label: string;
  description: string;
  requiredConfidence: number;
  requiredScans: number;
  category: 'vitals' | 'biomarkers' | 'trends' | 'patterns';
}

const interpretations: Interpretation[] = [
  { id: 'vital-snapshot', label: 'Vital Signs Snapshot', description: 'Current vital measurements', requiredConfidence: 0, requiredScans: 1, category: 'vitals' },
  { id: 'basic-range', label: 'Basic Range Indicators', description: 'Normal/abnormal range flags', requiredConfidence: 20, requiredScans: 2, category: 'vitals' },
  { id: 'biomarker-display', label: 'Biomarker Display', description: 'Current biomarker values', requiredConfidence: 30, requiredScans: 3, category: 'biomarkers' },
  { id: 'short-trend', label: 'Short-Term Trends', description: 'Week-over-week patterns', requiredConfidence: 40, requiredScans: 5, category: 'trends' },
  { id: 'baseline-compare', label: 'Baseline Comparison', description: 'Deviation from personal baseline', requiredConfidence: 50, requiredScans: 7, category: 'patterns' },
  { id: 'long-trend', label: 'Long-Term Trends', description: 'Monthly patterns over time', requiredConfidence: 60, requiredScans: 10, category: 'trends' },
  { id: 'pattern-flags', label: 'Pattern Recognition', description: 'Recurring pattern identification', requiredConfidence: 70, requiredScans: 12, category: 'patterns' },
  { id: 'comprehensive', label: 'Comprehensive Context', description: 'Full longitudinal interpretation', requiredConfidence: 80, requiredScans: 15, category: 'patterns' },
];

export const InterpretationReadinessPanel = ({ className }: InterpretationReadinessPanelProps) => {
  const baseline = useTwinBaseline();
  
  const isAvailable = (interp: Interpretation) => 
    baseline.baselineConfidence >= interp.requiredConfidence && 
    baseline.scanCount >= interp.requiredScans;

  const availableCount = interpretations.filter(isAvailable).length;
  const categoryColors = {
    vitals: 'text-blue-500',
    biomarkers: 'text-purple-500',
    trends: 'text-green-500',
    patterns: 'text-amber-500',
  };

  return (
    <Card className={cn("border-primary/20", className)}>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center gap-2 text-base">
          <div className="p-1.5 rounded-lg bg-primary/10">
            <Eye className="h-4 w-4 text-primary" />
          </div>
          Interpretation Readiness
          <Badge variant="default" className="ml-auto text-xs">
            {availableCount}/{interpretations.length} Available
          </Badge>
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-2">
        {interpretations.map((interp) => {
          const available = isAvailable(interp);
          return (
            <div 
              key={interp.id}
              className={cn(
                "flex items-center gap-3 p-2 rounded-lg transition-colors",
                available ? "bg-primary/5" : "bg-muted/30 opacity-60"
              )}
            >
              {available ? (
                <CheckCircle2 className="h-4 w-4 text-green-500 shrink-0" />
              ) : (
                <Lock className="h-4 w-4 text-muted-foreground shrink-0" />
              )}
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  <span className={cn("text-sm font-medium", !available && "text-muted-foreground")}>
                    {interp.label}
                  </span>
                  <Circle className={cn("h-2 w-2 fill-current", categoryColors[interp.category])} />
                </div>
                <p className="text-xs text-muted-foreground truncate">{interp.description}</p>
              </div>
              {!available && (
                <Badge variant="outline" className="text-xs shrink-0">
                  {interp.requiredConfidence}%
                </Badge>
              )}
            </div>
          );
        })}

        <p className="text-xs text-muted-foreground pt-2 border-t border-border/50">
          Interpretations unlock based on data accumulation thresholds only.
        </p>
      </CardContent>
    </Card>
  );
};
