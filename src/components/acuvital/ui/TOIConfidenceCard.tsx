/**
 * Thermo-Optical Imaging (TOI) Confidence Card
 * 
 * Displays TOI-derived confidence boost
 */

import React from 'react';
import { Sparkles } from 'lucide-react';

interface TOIConfidenceCardProps {
  toiBoost: number; // 0-1 scale (e.g., 0.12 = +12%)
}

export function TOIConfidenceCard({ toiBoost }: TOIConfidenceCardProps) {
  const boostPercentage = Math.round(toiBoost * 100);
  
  const getStatus = () => {
    if (boostPercentage >= 10) return { label: 'Strong', color: 'text-green-600', bg: 'bg-green-50' };
    if (boostPercentage >= 5) return { label: 'Good', color: 'text-blue-600', bg: 'bg-blue-50' };
    if (boostPercentage > 0) return { label: 'Mild', color: 'text-yellow-600', bg: 'bg-yellow-50' };
    return { label: 'None', color: 'text-muted-foreground', bg: 'bg-muted/50' };
  };

  const status = getStatus();

  return (
    <div className={`p-3 rounded-lg text-center ${status.bg}`}>
      <div className="text-xs text-muted-foreground mb-1 flex items-center justify-center gap-1">
        <Sparkles className="h-3 w-3" />
        TOI
      </div>
      <div className={`text-lg font-semibold ${status.color}`}>
        {boostPercentage > 0 ? `+${boostPercentage}%` : '--'}
      </div>
      <div className={`text-xs ${status.color}`}>
        {status.label}
      </div>
    </div>
  );
}

export default TOIConfidenceCard;
