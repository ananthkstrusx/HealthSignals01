/**
 * CIS Dashboard Panel
 * 
 * Circadian Integrity Score (0–100) with sub-scores (Amplitude, Stability, Phase),
 * cross-system modifier badges, and trend placeholder.
 * Navy/Gold tile format, mobile-optimized.
 * 
 * AI Estimate – Not for Diagnostics
 */

import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Gauge, Shield, Activity, HeartPulse, Zap } from 'lucide-react';
import { cn } from '@/lib/utils';
import type { CISResult, CrossSystemModifiers } from '@/services/acuvital/circadian/types/cisTypes';

interface CISDashboardPanelProps {
  cis: CISResult | null;
  crossSystemModifiers: CrossSystemModifiers;
}

const STATUS_COLORS: Record<string, string> = {
  'Excellent': 'text-green-600 bg-green-500/15 border-green-500/30',
  'Good': 'text-blue-600 bg-blue-500/15 border-blue-500/30',
  'Moderate': 'text-yellow-600 bg-yellow-500/15 border-yellow-500/30',
  'Poor': 'text-red-600 bg-red-500/15 border-red-500/30',
};

function CISGauge({ score, status }: { score: number; status: string }) {
  const pct = score / 100;
  const color = score >= 80 ? '#C8A951' : score >= 60 ? '#3B82F6' : score >= 40 ? '#EAB308' : '#EF4444';

  return (
    <div className="flex flex-col items-center">
      <div className="relative w-32 h-18 overflow-hidden">
        <svg viewBox="0 0 120 70" className="w-full h-full">
          <path d="M 10 65 A 50 50 0 0 1 110 65" fill="none" stroke="#1B2A4A" strokeWidth="10" strokeLinecap="round" opacity="0.15" />
          <path d="M 10 65 A 50 50 0 0 1 110 65" fill="none" stroke={color} strokeWidth="10" strokeLinecap="round"
            strokeDasharray={`${pct * 157} 157`} />
        </svg>
      </div>
      <span className="text-3xl font-bold text-united-navy dark:text-white -mt-2">{score}</span>
      <Badge variant="outline" className={cn('text-xs mt-1', STATUS_COLORS[status])}>
        {status}
      </Badge>
    </div>
  );
}

function SubScoreCard({ label, score, status, icon: Icon, details }: {
  label: string;
  score: number;
  status: string;
  icon: React.ElementType;
  details?: string;
}) {
  const barColor = score >= 80 ? 'bg-united-gold' : score >= 60 ? 'bg-blue-500' : score >= 40 ? 'bg-yellow-500' : 'bg-red-500';

  return (
    <Card className="border-united-blue-light/30">
      <CardContent className="p-3">
        <div className="flex items-center gap-2 mb-2">
          <Icon className="h-4 w-4 text-united-gold" />
          <span className="text-xs font-semibold text-united-navy dark:text-white">{label}</span>
        </div>
        <div className="flex items-center gap-2 mb-1">
          <div className="flex-1 bg-united-navy/10 rounded-full h-2">
            <div className={cn('h-2 rounded-full transition-all', barColor)} style={{ width: `${score}%` }} />
          </div>
          <span className="text-xs font-mono font-bold text-united-navy dark:text-white w-8 text-right">{score}</span>
        </div>
        <span className={cn('text-[10px]', STATUS_COLORS[status]?.split(' ')[0] ?? 'text-muted-foreground')}>
          {status}
        </span>
        {details && <p className="text-[10px] text-muted-foreground mt-0.5">{details}</p>}
      </CardContent>
    </Card>
  );
}

const MODIFIER_BADGE: Record<string, string> = {
  'None': 'bg-green-500/15 text-green-700 border-green-500/30',
  'Mild': 'bg-yellow-500/15 text-yellow-700 border-yellow-500/30',
  'Significant': 'bg-red-500/15 text-red-700 border-red-500/30',
  'Stable': 'bg-green-500/15 text-green-700 border-green-500/30',
  'Variable': 'bg-yellow-500/15 text-yellow-700 border-yellow-500/30',
  'Unstable': 'bg-red-500/15 text-red-700 border-red-500/30',
  'Adequate': 'bg-green-500/15 text-green-700 border-green-500/30',
  'Strained': 'bg-yellow-500/15 text-yellow-700 border-yellow-500/30',
  'Depleting': 'bg-red-500/15 text-red-700 border-red-500/30',
};

export function CISDashboardPanel({ cis, crossSystemModifiers }: CISDashboardPanelProps) {
  if (!cis) {
    return (
      <Card className="border-united-blue-light/50">
        <CardContent className="py-12 text-center text-muted-foreground">
          <Gauge className="h-8 w-8 mx-auto mb-3 text-united-gold/50" />
          <p className="text-sm">Insufficient data for Circadian Integrity Score</p>
          <p className="text-xs mt-1">Requires day and night scan data across multiple sessions</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-3">
      {/* Main CIS Score */}
      <Card className="border-united-gold/30">
        <CardHeader className="pb-2">
          <CardTitle className="text-sm flex items-center gap-2 text-united-navy dark:text-white">
            <Gauge className="h-4 w-4 text-united-gold" />
            Circadian Integrity Score (CIS)
          </CardTitle>
        </CardHeader>
        <CardContent>
          <CISGauge score={cis.score} status={cis.status} />
          <p className="text-[10px] text-center text-muted-foreground mt-2">
            CIS = {cis.weights.amplitude}·Amplitude + {cis.weights.stability}·Stability + {cis.weights.phase}·Phase
          </p>
        </CardContent>
      </Card>

      {/* Sub-Scores */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
        <SubScoreCard
          label="Amplitude"
          score={cis.components.amplitude.score}
          status={cis.components.amplitude.status}
          icon={Activity}
          details={cis.components.amplitude.fatiguePenalty > 0
            ? `Fatigue penalty: -${cis.components.amplitude.fatiguePenalty}`
            : undefined}
        />
        <SubScoreCard
          label="Stability"
          score={cis.components.stability.score}
          status={cis.components.stability.status}
          icon={HeartPulse}
          details={
            (cis.components.stability.reservePenalty > 0 || cis.components.stability.rhythmModifier !== 0)
              ? `Reserve: -${cis.components.stability.reservePenalty} | Rhythm: ${cis.components.stability.rhythmModifier > 0 ? '-' : '+'}${Math.abs(cis.components.stability.rhythmModifier)}`
              : undefined
          }
        />
        <SubScoreCard
          label="Phase"
          score={cis.components.phase.score}
          status={cis.components.phase.status}
          icon={Zap}
        />
      </div>

      {/* Cross-System Modifiers */}
      <Card className="border-united-blue-light/30">
        <CardHeader className="pb-2">
          <CardTitle className="text-xs text-muted-foreground">Cross-System Modifiers</CardTitle>
        </CardHeader>
        <CardContent className="pt-0">
          <div className="grid grid-cols-3 gap-2">
            <div className="text-center">
              <p className="text-[10px] text-muted-foreground mb-1">Fatigue</p>
              <Badge variant="outline" className={cn('text-[10px]', MODIFIER_BADGE[crossSystemModifiers.fatigueImpact])}>
                {crossSystemModifiers.fatigueImpact}
              </Badge>
            </div>
            <div className="text-center">
              <p className="text-[10px] text-muted-foreground mb-1">Rhythm</p>
              <Badge variant="outline" className={cn('text-[10px]', MODIFIER_BADGE[crossSystemModifiers.rhythmQuality])}>
                {crossSystemModifiers.rhythmQuality}
              </Badge>
            </div>
            <div className="text-center">
              <p className="text-[10px] text-muted-foreground mb-1">Reserves</p>
              <Badge variant="outline" className={cn('text-[10px]', MODIFIER_BADGE[crossSystemModifiers.reserveStatus])}>
                {crossSystemModifiers.reserveStatus}
              </Badge>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Disclaimer */}
      <div className="flex items-center gap-1.5 text-[10px] text-muted-foreground justify-center">
        <Shield className="h-3 w-3" />
        AI Estimate – Not for Diagnostics
      </div>
    </div>
  );
}

export default CISDashboardPanel;
