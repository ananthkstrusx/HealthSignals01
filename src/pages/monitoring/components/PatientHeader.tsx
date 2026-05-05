/**
 * PatientHeader – Sticky patient identification bar
 * PRD §5: Name, MRN, Bed/Ward, Age/Sex, overall status indicator
 */

import React from 'react';
import { cn } from '@/lib/utils';
import { Badge } from '@/components/ui/badge';
import { User, BedDouble, Activity, AlertTriangle, ShieldCheck } from 'lucide-react';

export type OverallStatus = 'stable' | 'watch' | 'escalate';

export interface PatientHeaderProps {
  name: string;
  mrn?: string;
  bed?: string;
  ward?: string;
  age?: number;
  sex?: string;
  status?: OverallStatus;
  className?: string;
}

const statusConfig: Record<OverallStatus, { label: string; icon: React.ElementType; badgeClass: string }> = {
  stable: { label: 'Stable', icon: ShieldCheck, badgeClass: 'bg-primary text-primary-foreground' },
  watch: { label: 'Watch', icon: Activity, badgeClass: 'bg-warning text-warning-foreground' },
  escalate: { label: 'Escalate', icon: AlertTriangle, badgeClass: 'bg-destructive text-destructive-foreground' },
};

export function PatientHeader({
  name,
  mrn,
  bed,
  ward,
  age,
  sex,
  status = 'stable',
  className,
}: PatientHeaderProps) {
  const cfg = statusConfig[status];
  const StatusIcon = cfg.icon;

  return (
    <div className={cn(
      'sticky top-0 z-30 flex flex-wrap items-center gap-3 rounded-lg border bg-card p-3 shadow-sm',
      className
    )}>
      <User className="h-5 w-5 text-primary shrink-0" />

      <div className="flex-1 min-w-0">
        <h2 className="text-lg font-bold text-foreground truncate">{name}</h2>
        <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
          {mrn && <span>MRN: {mrn}</span>}
          {bed && (
            <span className="flex items-center gap-1">
              <BedDouble className="h-3 w-3" /> {bed}{ward ? ` · ${ward}` : ''}
            </span>
          )}
          {age != null && <span>{age}y {sex || ''}</span>}
        </div>
      </div>

      <Badge className={cn('flex items-center gap-1 min-h-[32px] px-3', cfg.badgeClass)}>
        <StatusIcon className="h-4 w-4" />
        {cfg.label}
      </Badge>
    </div>
  );
}

export default PatientHeader;
