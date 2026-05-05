/**
 * StabilityIndicator Component
 * Textual state: Stable, Recovering, Rebalancing, Under Load
 * Never changes language without backend change
 */

import { cn } from '@/lib/utils';
import { CheckCircle, Clock, RefreshCw, AlertTriangle } from 'lucide-react';
import { Badge } from '@/components/ui/badge';

export type StabilityState = 'stable' | 'recovering' | 'rebalancing' | 'under_load';

interface StabilityIndicatorProps {
  state: StabilityState;
  showNoChangeMessage?: boolean;
  className?: string;
}

const stateConfig: Record<StabilityState, {
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  variant: 'default' | 'secondary' | 'outline' | 'destructive';
  colorClass: string;
}> = {
  stable: {
    label: 'Stable',
    icon: CheckCircle,
    variant: 'default',
    colorClass: 'text-success',
  },
  recovering: {
    label: 'Recovering',
    icon: RefreshCw,
    variant: 'secondary',
    colorClass: 'text-info',
  },
  rebalancing: {
    label: 'Rebalancing',
    icon: Clock,
    variant: 'outline',
    colorClass: 'text-warning',
  },
  under_load: {
    label: 'Under Load',
    icon: AlertTriangle,
    variant: 'destructive',
    colorClass: 'text-destructive',
  },
};

export const StabilityIndicator = ({
  state,
  showNoChangeMessage = true,
  className,
}: StabilityIndicatorProps) => {
  const config = stateConfig[state];
  const Icon = config.icon;

  return (
    <div className={cn("flex flex-col items-center gap-2", className)}>
      <Badge variant={config.variant} className="flex items-center gap-1.5 px-3 py-1">
        <Icon className={cn("h-3.5 w-3.5", config.colorClass)} />
        <span>{config.label}</span>
      </Badge>
      
      {showNoChangeMessage && state === 'stable' && (
        <p className="text-xs text-muted-foreground">
          No material change detected
        </p>
      )}
    </div>
  );
};

export default StabilityIndicator;
