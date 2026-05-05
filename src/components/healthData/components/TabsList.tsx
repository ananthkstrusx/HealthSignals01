
import React from 'react';
import { Heart, Ruler, Droplets, Stethoscope, UserCheck, History, Video } from 'lucide-react';
import { cn } from '@/lib/utils';

export type HealthTileId = 'vitals' | 'measurements' | 'bloodwork' | 'symptoms' | 'provider' | 'consultation' | 'history';

interface TileConfig {
  id: HealthTileId;
  label: string;
  description: string;
  icon: React.ElementType;
}

const tiles: TileConfig[] = [
  { id: 'vitals', label: 'Vitals', description: 'Blood pressure, heart rate, SpO2', icon: Heart },
  { id: 'measurements', label: 'Measures', description: 'Height, weight, BMI tracking', icon: Ruler },
  { id: 'bloodwork', label: 'Blood Work', description: 'Lab results and blood panels', icon: Droplets },
  { id: 'symptoms', label: 'Symptoms', description: 'Symptom tracking and assessment', icon: Stethoscope },
  { id: 'provider', label: 'Provider', description: 'Healthcare provider information', icon: UserCheck },
  { id: 'consultation', label: 'Consults', description: 'Teleconsultation management', icon: Video },
  { id: 'history', label: 'History', description: 'Comprehensive health history', icon: History },
];

interface HealthTileNavigatorProps {
  selectedTile: HealthTileId | null;
  onTileSelect: (tileId: HealthTileId | null) => void;
}

export const HealthTileNavigator: React.FC<HealthTileNavigatorProps> = ({
  selectedTile,
  onTileSelect,
}) => {
  const handleTileClick = (tileId: HealthTileId) => {
    onTileSelect(selectedTile === tileId ? null : tileId);
  };

  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
      {tiles.map((tile) => {
        const Icon = tile.icon;
        const isActive = selectedTile === tile.id;

        return (
          <button
            key={tile.id}
            onClick={() => handleTileClick(tile.id)}
            className={cn(
              'relative flex flex-col items-center justify-center p-4 rounded-lg border-2 transition-all duration-200',
              'min-h-[88px] text-center',
              isActive
                ? 'bg-united-navy text-white border-united-gold shadow-lg'
                : 'bg-white border-united-blue-light hover:border-united-gold hover:shadow-md dark:bg-card dark:border-border dark:hover:border-united-gold'
            )}
          >
            <Icon
              className={cn(
                'h-6 w-6 mb-2',
                isActive ? 'text-united-gold' : 'text-united-navy dark:text-white'
              )}
            />
            <span
              className={cn(
                'text-sm font-semibold',
                isActive ? 'text-white' : 'text-united-navy dark:text-white'
              )}
            >
              {tile.label}
            </span>
            <span
              className={cn(
                'text-xs mt-1',
                isActive ? 'text-white/80' : 'text-muted-foreground'
              )}
            >
              {tile.description}
            </span>
          </button>
        );
      })}
    </div>
  );
};
