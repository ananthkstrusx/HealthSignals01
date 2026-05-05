import { Volume2, VolumeX } from 'lucide-react';
import type { VoiceIntensity } from '@/services/acuvital/voice/VoiceIntensityService';

interface Props {
  text: string | null;
  intensity: VoiceIntensity;
}

export function HealthLensGuidanceBanner({ text, intensity }: Props) {
  if (!text) return null;

  return (
    <div className="flex items-start gap-3 px-4 py-3 rounded-lg bg-[hsl(var(--united-navy))]/10 border border-[hsl(var(--united-navy))]/20 animate-in fade-in duration-300">
      {intensity === 'off' ? (
        <VolumeX className="h-4 w-4 text-muted-foreground shrink-0 mt-0.5" />
      ) : (
        <Volume2 className="h-4 w-4 text-[hsl(var(--united-gold))] shrink-0 mt-0.5" />
      )}
      <p className="text-sm text-foreground/80 leading-relaxed">{text}</p>
    </div>
  );
}
