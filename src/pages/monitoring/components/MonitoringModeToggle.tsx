import React from 'react';
import { cn } from '@/lib/utils';
import { Building2, Stethoscope } from 'lucide-react';

interface MonitoringModeToggleProps {
  mode: 'inpatient' | 'outpatient';
  onModeChange: (mode: 'inpatient' | 'outpatient') => void;
  className?: string;
}

export function MonitoringModeToggle({ mode, onModeChange, className }: MonitoringModeToggleProps) {
  return (
    <div className={cn('flex items-center gap-1 p-1 bg-muted rounded-lg', className)}>
      <button
        onClick={() => onModeChange('inpatient')}
        className={cn(
          'flex items-center gap-2 px-4 py-2 rounded-md text-sm font-medium transition-all',
          mode === 'inpatient'
            ? 'bg-background text-foreground shadow-sm'
            : 'text-muted-foreground hover:text-foreground'
        )}
      >
        <Building2 className="h-4 w-4" />
        <span>Inpatient</span>
      </button>
      <button
        onClick={() => onModeChange('outpatient')}
        className={cn(
          'flex items-center gap-2 px-4 py-2 rounded-md text-sm font-medium transition-all',
          mode === 'outpatient'
            ? 'bg-background text-foreground shadow-sm'
            : 'text-muted-foreground hover:text-foreground'
        )}
      >
        <Stethoscope className="h-4 w-4" />
        <span>Outpatient</span>
      </button>
    </div>
  );
}
