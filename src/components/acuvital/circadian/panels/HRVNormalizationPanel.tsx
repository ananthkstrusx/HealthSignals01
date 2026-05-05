/**
 * HRV Normalization Panel
 * 
 * Displays current RMSSD band, NHV score gauge, recovery status,
 * and age-adjusted context. Navy/Gold tile format, mobile-first.
 * 
 * AI Estimate – Not for Diagnostics
 */

import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { HeartPulse, Shield, Info } from 'lucide-react';
import { cn } from '@/lib/utils';
import type { NHVResult } from '@/services/acuvital/circadian/types/cisTypes';

interface HRVNormalizationPanelProps {
  nhv: NHVResult | null;
}

const BAND_COLORS: Record<string, string> = {
  'Excellent': 'bg-green-500/20 text-green-700 border-green-500/40',
  'Good': 'bg-blue-500/20 text-blue-700 border-blue-500/40',
  'Moderate': 'bg-yellow-500/20 text-yellow-700 border-yellow-500/40',
  'Low': 'bg-orange-500/20 text-orange-700 border-orange-500/40',
  'Very Low': 'bg-red-500/20 text-red-700 border-red-500/40',
};

const RECOVERY_COLORS: Record<string, string> = {
  'Above Baseline': 'text-green-600',
  'Normal': 'text-blue-600',
  'Mild Suppression': 'text-yellow-600',
  'Significant Stress': 'text-orange-600',
  'Severe Suppression': 'text-red-600',
};

function ScoreGauge({ score, label }: { score: number; label: string }) {
  const rotation = (score / 100) * 180 - 90;
  const color = score >= 70 ? '#C8A951' : score >= 40 ? '#E8A838' : '#D4513D';

  return (
    <div className="flex flex-col items-center">
      <div className="relative w-28 h-16 overflow-hidden">
        <svg viewBox="0 0 120 65" className="w-full h-full">
          <path d="M 10 60 A 50 50 0 0 1 110 60" fill="none" stroke="#1B2A4A" strokeWidth="8" strokeLinecap="round" opacity="0.2" />
          <path d="M 10 60 A 50 50 0 0 1 110 60" fill="none" stroke={color} strokeWidth="8" strokeLinecap="round"
            strokeDasharray={`${(score / 100) * 157} 157`} />
          <line x1="60" y1="60" x2="60" y2="18" stroke={color} strokeWidth="2" strokeLinecap="round"
            transform={`rotate(${rotation}, 60, 60)`} />
        </svg>
      </div>
      <span className="text-2xl font-bold text-united-navy dark:text-white">{score}</span>
      <span className="text-xs text-muted-foreground">{label}</span>
    </div>
  );
}

export function HRVNormalizationPanel({ nhv }: HRVNormalizationPanelProps) {
  if (!nhv) {
    return (
      <Card className="border-united-blue-light/50">
        <CardContent className="py-12 text-center text-muted-foreground">
          <HeartPulse className="h-8 w-8 mx-auto mb-3 text-united-gold/50" />
          <p className="text-sm">No HRV data available yet</p>
          <p className="text-xs mt-1">Complete at least one scan to see HRV normalization</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-3">
      {/* Main Score */}
      <Card className="border-united-gold/30">
        <CardHeader className="pb-2">
          <CardTitle className="text-sm flex items-center gap-2 text-united-navy dark:text-white">
            <HeartPulse className="h-4 w-4 text-united-gold" />
            HRV Normalization (NHV)
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex flex-col sm:flex-row items-center gap-4">
            <ScoreGauge score={nhv.score} label="NHV Score" />
            <div className="flex-1 space-y-2 w-full">
              <div className="flex items-center justify-between">
                <span className="text-xs text-muted-foreground">RMSSD Band</span>
                <Badge variant="outline" className={cn('text-xs', BAND_COLORS[nhv.rmsSDBand])}>
                  {nhv.rmsSDBand}
                </Badge>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-xs text-muted-foreground">Recovery</span>
                <span className={cn('text-xs font-medium', RECOVERY_COLORS[nhv.recoveryStatus])}>
                  {nhv.recoveryStatus}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-xs text-muted-foreground">Baseline Source</span>
                <Badge variant="outline" className="text-xs border-united-navy/30 text-united-navy dark:text-white">
                  {nhv.baselineSource === 'personal' ? 'Personal' : 'Population'}
                </Badge>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-xs text-muted-foreground">NHV Ratio</span>
                <span className="text-xs font-mono text-united-navy dark:text-white">{nhv.nhvRatio}</span>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* RMSSD Bands Reference */}
      <Card className="border-united-blue-light/30">
        <CardHeader className="pb-2">
          <CardTitle className="text-xs flex items-center gap-1.5 text-muted-foreground">
            <Info className="h-3 w-3" />
            RMSSD Reference Bands
          </CardTitle>
        </CardHeader>
        <CardContent className="pt-0">
          <div className="grid grid-cols-5 gap-1 text-center">
            {(['Excellent', 'Good', 'Moderate', 'Low', 'Very Low'] as const).map(band => (
              <div key={band} className={cn(
                'rounded px-1 py-1.5 text-[10px] border',
                BAND_COLORS[band],
                nhv.rmsSDBand === band && 'ring-2 ring-united-gold'
              )}>
                {band}
              </div>
            ))}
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

export default HRVNormalizationPanel;
