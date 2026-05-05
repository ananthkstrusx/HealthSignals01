import { HeartPulse, History, Settings } from 'lucide-react';
import { Badge } from '@/components/ui/badge';

export type MainTileId = 'spectrasense' | 'history' | 'others';

interface Props {
  onSelect: (tile: MainTileId) => void;
  isCalibrated: boolean;
  profileComplete: boolean;
  hasConsent: boolean;
}

export function HealthLensMainTiles({ onSelect, isCalibrated, profileComplete, hasConsent }: Props) {
  const setupComplete = isCalibrated && profileComplete && hasConsent;

  return (
    <div className="bg-[hsl(var(--united-navy))] rounded-2xl p-6">
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {/* SpectraSense Tile */}
        <button
          onClick={() => onSelect('spectrasense')}
          className="flex flex-col items-center gap-3 p-6 rounded-xl border border-white/20 bg-white/10 backdrop-blur-md text-white hover:bg-white/20 transition-all min-h-[140px] text-center"
        >
          <div className="w-12 h-12 rounded-full bg-white/10 flex items-center justify-center">
            <HeartPulse className="h-6 w-6 text-[hsl(var(--united-gold))]" />
          </div>
          <div>
            <p className="text-sm font-semibold">SpectraSense Scan</p>
            <p className="text-xs text-white/60 mt-1">Take a new health scan</p>
          </div>
        </button>

        {/* Health Scan Results History Tile */}
        <button
          onClick={() => onSelect('history')}
          className="flex flex-col items-center gap-3 p-6 rounded-xl border border-white/20 bg-white/10 backdrop-blur-md text-white hover:bg-white/20 transition-all min-h-[140px] text-center"
        >
          <div className="w-12 h-12 rounded-full bg-white/10 flex items-center justify-center">
            <History className="h-6 w-6 text-[hsl(var(--united-gold))]" />
          </div>
          <div>
            <p className="text-sm font-semibold">Health Scan Results</p>
            <p className="text-xs text-white/60 mt-1">View history & trends</p>
          </div>
        </button>

        {/* Others Tile */}
        <button
          onClick={() => onSelect('others')}
          className="relative flex flex-col items-center gap-3 p-6 rounded-xl border border-white/20 bg-white/10 backdrop-blur-md text-white hover:bg-white/20 transition-all min-h-[140px] text-center"
        >
          {!setupComplete && (
            <Badge className="absolute top-2 right-2 bg-[hsl(var(--united-gold))] text-[hsl(var(--united-navy))] text-[10px]">Setup</Badge>
          )}
          <div className="w-12 h-12 rounded-full bg-white/10 flex items-center justify-center">
            <Settings className="h-6 w-6 text-[hsl(var(--united-gold))]" />
          </div>
          <div>
            <p className="text-sm font-semibold">Others</p>
            <p className="text-xs text-white/60 mt-1">Profile, Calibration, Consents</p>
          </div>
        </button>
      </div>
    </div>
  );
}
