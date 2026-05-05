/**
 * TwinSphereMaturityPanel Component
 * Displays current maturity state with visual contributing factors
 * Read-only, data-driven only - no model training
 */

import { Brain, Database, Clock, CheckCircle, TrendingUp } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';

type MaturityState = 'initializing' | 'accumulating' | 'building' | 'established';

interface ContributingFactor {
  label: string;
  icon: React.ElementType;
  status: 'weak' | 'moderate' | 'strong';
}

interface TwinSphereMaturityPanelProps {
  maturityState?: MaturityState;
  dataVolume?: 'weak' | 'moderate' | 'strong';
  timeCoverage?: 'weak' | 'moderate' | 'strong';
  consistency?: 'weak' | 'moderate' | 'strong';
  stability?: 'weak' | 'moderate' | 'strong';
  className?: string;
}

const getMaturityConfig = (state: MaturityState) => {
  switch (state) {
    case 'established':
      return {
        label: 'Established',
        color: 'text-emerald-600 dark:text-emerald-400',
        bgColor: 'bg-emerald-500/10',
        borderColor: 'border-emerald-500/30',
        description: 'Context depth is mature',
      };
    case 'building':
      return {
        label: 'Building',
        color: 'text-blue-600 dark:text-blue-400',
        bgColor: 'bg-blue-500/10',
        borderColor: 'border-blue-500/30',
        description: 'Context accumulating steadily',
      };
    case 'accumulating':
      return {
        label: 'Accumulating',
        color: 'text-amber-600 dark:text-amber-400',
        bgColor: 'bg-amber-500/10',
        borderColor: 'border-amber-500/30',
        description: 'Early data accumulation',
      };
    default:
      return {
        label: 'Initializing',
        color: 'text-muted-foreground',
        bgColor: 'bg-muted/30',
        borderColor: 'border-muted',
        description: 'Awaiting initial observations',
      };
  }
};

const getStatusColor = (status: 'weak' | 'moderate' | 'strong') => {
  switch (status) {
    case 'strong':
      return 'text-emerald-500 bg-emerald-500/10';
    case 'moderate':
      return 'text-amber-500 bg-amber-500/10';
    default:
      return 'text-muted-foreground bg-muted/30';
  }
};

export const TwinSphereMaturityPanel = ({
  maturityState = 'building',
  dataVolume = 'moderate',
  timeCoverage = 'moderate',
  consistency = 'strong',
  stability = 'moderate',
  className,
}: TwinSphereMaturityPanelProps) => {
  const config = getMaturityConfig(maturityState);

  const factors: ContributingFactor[] = [
    { label: 'Data Volume', icon: Database, status: dataVolume },
    { label: 'Time Coverage', icon: Clock, status: timeCoverage },
    { label: 'Consistency', icon: CheckCircle, status: consistency },
    { label: 'Stability', icon: TrendingUp, status: stability },
  ];

  return (
    <Card className={cn("border-border/50", className)}>
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <CardTitle className="text-sm font-medium flex items-center gap-2">
            <Brain className="h-4 w-4 text-primary" />
            TwinSphere Maturity
          </CardTitle>
          <Badge variant="outline" className="text-[10px] text-muted-foreground">
            Read-Only
          </Badge>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Maturity State Display */}
        <div className={cn(
          "flex flex-col items-center justify-center p-4 rounded-lg border",
          config.bgColor,
          config.borderColor
        )}>
          <span className={cn("text-lg font-semibold", config.color)}>
            {config.label}
          </span>
          <span className="text-xs text-muted-foreground mt-1">
            {config.description}
          </span>
        </div>

        {/* Contributing Factors */}
        <div className="space-y-2">
          <p className="text-xs font-medium text-muted-foreground">
            Contributing Factors
          </p>
          <div className="grid grid-cols-2 gap-2">
            {factors.map((factor) => (
              <div
                key={factor.label}
                className={cn(
                  "flex items-center gap-2 p-2 rounded-md",
                  getStatusColor(factor.status)
                )}
              >
                <factor.icon className="h-3.5 w-3.5" />
                <span className="text-xs font-medium">{factor.label}</span>
              </div>
            ))}
          </div>
        </div>

        <p className="text-[10px] text-muted-foreground text-center pt-2 italic">
          Based on accumulated observation data only
        </p>
      </CardContent>
    </Card>
  );
};

export default TwinSphereMaturityPanel;
