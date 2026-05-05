/**
 * VoiceIntensityControl — 3-state segmented control for voice intensity.
 * 🔊 Full | 🔉 Minimal | 🔇 Off
 */

import React from 'react';
import { Volume2, VolumeX, Volume1 } from 'lucide-react';
import { cn } from '@/lib/utils';
import { toast } from 'sonner';
import type { VoiceIntensity } from '@/services/acuvital/voice/VoiceIntensityService';

interface VoiceIntensityControlProps {
  intensity: VoiceIntensity;
  onIntensityChange: (intensity: VoiceIntensity) => void;
  className?: string;
}

const OPTIONS: { value: VoiceIntensity; label: string; icon: React.ElementType; shortLabel: string }[] = [
  { value: 'full', label: 'Full voice guidance', icon: Volume2, shortLabel: 'Full' },
  { value: 'minimal', label: 'Minimal — critical only', icon: Volume1, shortLabel: 'Min' },
  { value: 'off', label: 'Voice off — text only', icon: VolumeX, shortLabel: 'Off' },
];

export function VoiceIntensityControl({ intensity, onIntensityChange, className }: VoiceIntensityControlProps) {
  const handleChange = (value: VoiceIntensity) => {
    if (value === intensity) return;
    onIntensityChange(value);
    const opt = OPTIONS.find(o => o.value === value);
    toast.info(`Voice set to ${opt?.shortLabel.toLowerCase() || value}`);
  };

  return (
    <div className={cn('inline-flex rounded-lg border border-accent/30 bg-muted/30 p-0.5', className)}>
      {OPTIONS.map(({ value, icon: Icon, shortLabel }) => (
        <button
          key={value}
          onClick={() => handleChange(value)}
          className={cn(
            'flex items-center gap-1 px-2 py-1 rounded-md text-xs font-medium transition-colors',
            intensity === value
              ? 'bg-accent text-accent-foreground shadow-sm'
              : 'text-muted-foreground hover:text-foreground'
          )}
          title={OPTIONS.find(o => o.value === value)?.label}
          type="button"
        >
          <Icon className="h-3 w-3" />
          <span className="hidden sm:inline">{shortLabel}</span>
        </button>
      ))}
    </div>
  );
}
