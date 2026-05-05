/**
 * DegradationBanner – Status banners for degraded modes
 * PRD §7: AI unavailable, stale data, offline states
 */

import React from 'react';
import { cn } from '@/lib/utils';
import { AlertTriangle, WifiOff, Clock } from 'lucide-react';

export type DegradationMode = 'ai-unavailable' | 'stale-data' | 'offline' | null;

export interface DegradationBannerProps {
  mode: DegradationMode;
  className?: string;
}

const bannerConfig: Record<NonNullable<DegradationMode>, { icon: React.ElementType; message: string; bgClass: string }> = {
  'ai-unavailable': {
    icon: AlertTriangle,
    message: 'AI temporarily unavailable — showing device data only',
    bgClass: 'bg-warning/10 border-warning text-warning-foreground',
  },
  'stale-data': {
    icon: Clock,
    message: 'Data may be stale — last update exceeded threshold',
    bgClass: 'bg-muted border-border text-muted-foreground',
  },
  'offline': {
    icon: WifiOff,
    message: 'Offline — read-only mode, data will sync when connection is restored',
    bgClass: 'bg-destructive/10 border-destructive text-destructive',
  },
};

export function DegradationBanner({ mode, className }: DegradationBannerProps) {
  if (!mode) return null;

  const cfg = bannerConfig[mode];
  const Icon = cfg.icon;

  return (
    <div className={cn(
      'flex items-center gap-2 px-4 py-2 rounded-lg border text-sm font-medium',
      cfg.bgClass,
      className
    )}>
      <Icon className="h-4 w-4 shrink-0" />
      {cfg.message}
    </div>
  );
}

export default DegradationBanner;
