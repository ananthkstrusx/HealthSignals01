/**
 * Blood Pulse Volume (BPV) Status Card
 * 
 * Displays BPV value and its impact on estimation confidence
 */

import React from 'react';
import { Waves } from 'lucide-react';

interface BPVStatusCardProps {
  bpvValue: number;
}

export function BPVStatusCard({ bpvValue }: BPVStatusCardProps) {
  // BPV interpretation:
  // < 0.1 = Very stable (excellent signal)
  // 0.1 - 0.15 = Stable (good signal)
  // 0.15 - 0.2 = Moderate (acceptable)
  // > 0.2 = Unstable (signal may be unreliable)
  
  const getStatus = () => {
    if (bpvValue < 0.1) return { label: 'Excellent', color: 'text-green-600', bg: 'bg-green-50' };
    if (bpvValue < 0.15) return { label: 'Stable', color: 'text-green-600', bg: 'bg-green-50' };
    if (bpvValue < 0.2) return { label: 'Moderate', color: 'text-yellow-600', bg: 'bg-yellow-50' };
    return { label: 'Variable', color: 'text-orange-600', bg: 'bg-orange-50' };
  };

  const status = getStatus();

  return (
    <div className={`p-3 rounded-lg text-center ${status.bg}`}>
      <div className="text-xs text-muted-foreground mb-1 flex items-center justify-center gap-1">
        <Waves className="h-3 w-3" />
        BPV
      </div>
      <div className={`text-lg font-semibold ${status.color}`}>
        {bpvValue > 0 ? bpvValue.toFixed(2) : '--'}
      </div>
      <div className={`text-xs ${status.color}`}>
        {bpvValue > 0 ? status.label : 'Awaiting'}
      </div>
    </div>
  );
}

export default BPVStatusCard;
