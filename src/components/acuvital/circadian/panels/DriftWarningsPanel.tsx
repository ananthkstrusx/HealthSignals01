/**
 * Drift & Warnings Panel
 * 
 * Displays active drift alerts with severity coding (Gold/Amber/Red),
 * compound cross-system alerts, and warning cues.
 * Navy/Gold tile format, mobile-optimized.
 * 
 * AI Estimate – Not for Diagnostics
 */

import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { AlertTriangle, Shield, CheckCircle, AlertCircle, Info } from 'lucide-react';
import { cn } from '@/lib/utils';
import type { DriftAlert, WarningCue } from '@/services/acuvital/circadian/types/cisTypes';

interface DriftWarningsPanelProps {
  alerts: DriftAlert[];
  warningCues: WarningCue[];
}

const SEVERITY_CONFIG = {
  early: {
    border: 'border-united-gold/50',
    bg: 'bg-united-gold/10',
    icon: Info,
    iconColor: 'text-united-gold',
    label: 'Early',
    badgeClass: 'bg-united-gold/20 text-united-gold border-united-gold/40',
  },
  moderate: {
    border: 'border-orange-400/50',
    bg: 'bg-orange-400/10',
    icon: AlertCircle,
    iconColor: 'text-orange-500',
    label: 'Moderate',
    badgeClass: 'bg-orange-500/20 text-orange-600 border-orange-500/40',
  },
  high: {
    border: 'border-red-500/50',
    bg: 'bg-red-500/10',
    icon: AlertTriangle,
    iconColor: 'text-red-500',
    label: 'High Risk',
    badgeClass: 'bg-red-500/20 text-red-600 border-red-500/40',
  },
} as const;

function AlertCard({ alert }: { alert: DriftAlert }) {
  const config = SEVERITY_CONFIG[alert.severity];
  const Icon = config.icon;

  return (
    <Card className={cn('border-2', config.border, config.bg)}>
      <CardContent className="p-3">
        <div className="flex items-start gap-2">
          <Icon className={cn('h-4 w-4 mt-0.5 flex-shrink-0', config.iconColor)} />
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 flex-wrap mb-1">
              <Badge variant="outline" className={cn('text-[10px]', config.badgeClass)}>
                {config.label}
              </Badge>
              <Badge variant="outline" className="text-[10px] border-united-navy/20 text-united-navy dark:text-white">
                {alert.metric}
              </Badge>
              {alert.isCompound && (
                <Badge variant="outline" className="text-[10px] border-united-gold/40 text-united-gold">
                  Cross-System
                </Badge>
              )}
            </div>
            <p className="text-xs text-united-navy dark:text-white">{alert.message}</p>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

function WarningCueCard({ cue }: { cue: WarningCue }) {
  const config = SEVERITY_CONFIG[cue.level];
  const Icon = config.icon;

  return (
    <div className={cn('flex items-start gap-2 p-2 rounded-lg', config.bg)}>
      <Icon className={cn('h-3.5 w-3.5 mt-0.5 flex-shrink-0', config.iconColor)} />
      <div>
        <p className="text-xs text-united-navy dark:text-white">{cue.message}</p>
        <div className="flex gap-1 mt-1 flex-wrap">
          {cue.relatedMetrics.map(m => (
            <span key={m} className="text-[9px] px-1 py-0.5 bg-united-navy/10 rounded text-muted-foreground">{m}</span>
          ))}
        </div>
      </div>
    </div>
  );
}

export function DriftWarningsPanel({ alerts, warningCues }: DriftWarningsPanelProps) {
  const sortedAlerts = [...alerts].sort((a, b) => {
    const order = { high: 0, moderate: 1, early: 2 };
    return order[a.severity] - order[b.severity];
  });

  const hasAlerts = sortedAlerts.length > 0;
  const hasCues = warningCues.length > 0;

  return (
    <div className="space-y-3">
      {/* Header */}
      <Card className="border-united-gold/30">
        <CardHeader className="pb-2">
          <CardTitle className="text-sm flex items-center gap-2 text-united-navy dark:text-white">
            <AlertTriangle className="h-4 w-4 text-united-gold" />
            Drift Detection & Warning Cues
          </CardTitle>
        </CardHeader>
        <CardContent>
          {!hasAlerts && !hasCues ? (
            <div className="flex flex-col items-center py-6 text-center">
              <CheckCircle className="h-8 w-8 text-green-500 mb-2" />
              <p className="text-sm font-medium text-united-navy dark:text-white">No Active Alerts</p>
              <p className="text-xs text-muted-foreground mt-1">
                HRV and circadian patterns are within normal parameters
              </p>
            </div>
          ) : (
            <div className="space-y-2">
              {/* Alert summary */}
              <div className="flex gap-2 flex-wrap">
                {alerts.filter(a => a.severity === 'high').length > 0 && (
                  <Badge className="bg-red-500/20 text-red-600 border border-red-500/40 text-[10px]">
                    {alerts.filter(a => a.severity === 'high').length} High
                  </Badge>
                )}
                {alerts.filter(a => a.severity === 'moderate').length > 0 && (
                  <Badge className="bg-orange-500/20 text-orange-600 border border-orange-500/40 text-[10px]">
                    {alerts.filter(a => a.severity === 'moderate').length} Moderate
                  </Badge>
                )}
                {alerts.filter(a => a.severity === 'early').length > 0 && (
                  <Badge className="bg-united-gold/20 text-united-gold border border-united-gold/40 text-[10px]">
                    {alerts.filter(a => a.severity === 'early').length} Early
                  </Badge>
                )}
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Individual Alerts */}
      {hasAlerts && (
        <div className="space-y-2">
          {sortedAlerts.map((alert, i) => (
            <AlertCard key={`${alert.metric}-${i}`} alert={alert} />
          ))}
        </div>
      )}

      {/* Warning Cues */}
      {hasCues && (
        <Card className="border-united-blue-light/30">
          <CardHeader className="pb-2">
            <CardTitle className="text-xs text-muted-foreground">Warning Cues</CardTitle>
          </CardHeader>
          <CardContent className="pt-0 space-y-2">
            {warningCues.map((cue, i) => (
              <WarningCueCard key={i} cue={cue} />
            ))}
          </CardContent>
        </Card>
      )}

      {/* Disclaimer */}
      <div className="flex items-center gap-1.5 text-[10px] text-muted-foreground justify-center">
        <Shield className="h-3 w-3" />
        AI Estimate – Not for Diagnostics
      </div>
    </div>
  );
}

export default DriftWarningsPanel;
