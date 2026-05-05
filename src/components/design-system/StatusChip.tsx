import * as React from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/lib/utils';
import { CheckCircle, AlertTriangle, AlertCircle, Info, Clock, Loader2 } from 'lucide-react';

const statusChipVariants = cva(
  'inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium transition-colors',
  {
    variants: {
      status: {
        normal: 'bg-success/10 text-success border border-success/20',
        attention: 'bg-warning/10 text-warning border border-warning/20',
        critical: 'bg-destructive/10 text-destructive border border-destructive/20',
        info: 'bg-info/10 text-info border border-info/20',
        pending: 'bg-muted text-muted-foreground border border-border',
        ai: 'bg-ai-muted text-ai border border-ai/20',
      },
      size: {
        sm: 'px-2 py-0.5 text-[10px]',
        md: 'px-2.5 py-1 text-xs',
        lg: 'px-3 py-1.5 text-sm',
      },
    },
    defaultVariants: {
      status: 'normal',
      size: 'md',
    },
  }
);

export type StatusType = 'normal' | 'attention' | 'critical' | 'info' | 'pending' | 'ai';

const statusIcons: Record<StatusType, React.ElementType> = {
  normal: CheckCircle,
  attention: AlertTriangle,
  critical: AlertCircle,
  info: Info,
  pending: Clock,
  ai: Loader2,
};

const statusLabels: Record<StatusType, string> = {
  normal: 'Normal',
  attention: 'Attention',
  critical: 'Critical',
  info: 'Info',
  pending: 'Pending',
  ai: 'AI Processing',
};

export interface StatusChipProps
  extends Omit<React.HTMLAttributes<HTMLSpanElement>, 'children'>,
    VariantProps<typeof statusChipVariants> {
  status: StatusType;
  label?: string;
  showIcon?: boolean;
  pulse?: boolean;
}

export function StatusChip({
  className,
  status,
  size,
  label,
  showIcon = true,
  pulse = false,
  ...props
}: StatusChipProps) {
  const Icon = statusIcons[status];
  const displayLabel = label || statusLabels[status];

  return (
    <span
      className={cn(
        statusChipVariants({ status, size }),
        pulse && 'animate-pulse-gentle',
        className
      )}
      {...props}
    >
      {showIcon && (
        <Icon
          className={cn(
            'shrink-0',
            size === 'sm' ? 'h-3 w-3' : size === 'lg' ? 'h-4 w-4' : 'h-3.5 w-3.5',
            status === 'ai' && 'animate-spin'
          )}
        />
      )}
      <span>{displayLabel}</span>
    </span>
  );
}

// Helper function to convert legacy status strings to StatusType
export function normalizeStatus(status: string): StatusType {
  const statusMap: Record<string, StatusType> = {
    // Common variations
    ok: 'normal',
    good: 'normal',
    success: 'normal',
    stable: 'normal',
    healthy: 'normal',
    green: 'normal',
    
    warning: 'attention',
    caution: 'attention',
    moderate: 'attention',
    elevated: 'attention',
    amber: 'attention',
    yellow: 'attention',
    
    danger: 'critical',
    error: 'critical',
    high: 'critical',
    low: 'critical',
    urgent: 'critical',
    red: 'critical',
    
    informational: 'info',
    note: 'info',
    blue: 'info',
    
    loading: 'pending',
    processing: 'pending',
    waiting: 'pending',
    gray: 'pending',
    
    artificial: 'ai',
    derived: 'ai',
    predicted: 'ai',
  };

  const normalized = status.toLowerCase().trim();
  return statusMap[normalized] || 'info';
}
