import React from 'react';
import { Activity, Signal, Heart, Navigation, Brain, Shield } from 'lucide-react';
import { cn } from '@/lib/utils';
import type { SeniorCareTileId } from '../types/SeniorCareTileTypes';

interface TileConfig {
  id: SeniorCareTileId;
  label: string;
  description: string;
  icon: React.ElementType;
  requiresSuperUser?: boolean;
}

const allTiles: TileConfig[] = [
  {
    id: 'overview',
    label: 'Overview',
    description: 'Patient data: Vitals, Metabolic, Cognitive',
    icon: Activity,
  },
  {
    id: 'signal',
    label: 'Signal',
    description: 'Signal quality analysis by patient',
    icon: Signal,
  },
  {
    id: 'acuvital-one',
    label: 'AcuVital One',
    description: 'Full health intelligence platform',
    icon: Heart,
  },
  {
    id: 'physiotrace',
    label: 'PhysioTrace',
    description: 'Longitudinal trajectory intelligence',
    icon: Navigation,
  },
  {
    id: 'cphi',
    label: 'CPHI',
    description: 'Preventive health intelligence scores & trends',
    icon: Brain,
  },
  {
    id: 'consent',
    label: 'Consent',
    description: 'Manage data access permissions',
    icon: Shield,
  },
  {
    id: 'neurocognitive',
    label: 'NeuroCognitive',
    description: 'Brain-aligned cognitive intelligence',
    icon: Brain,
  },
];

interface SeniorCareTileNavigatorProps {
  selectedTile: SeniorCareTileId | null;
  onTileSelect: (tileId: SeniorCareTileId | null) => void;
  isSuperUser?: boolean;
}

export function SeniorCareTileNavigator({
  selectedTile,
  onTileSelect,
  isSuperUser = false,
}: SeniorCareTileNavigatorProps) {
  const tiles = allTiles.filter(
    (tile) => !tile.requiresSuperUser || isSuperUser
  );

  const handleTileClick = (tileId: SeniorCareTileId) => {
    onTileSelect(selectedTile === tileId ? null : tileId);
  };

  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
      {tiles.map((tile) => {
        const Icon = tile.icon;
        const isActive = selectedTile === tile.id;

        return (
          <button
            key={tile.id}
            onClick={() => handleTileClick(tile.id)}
            className={cn(
              'relative flex flex-col items-center justify-center p-4 rounded-lg border-2 transition-all duration-200',
              'min-h-[100px] text-center',
              isActive
                ? 'bg-united-navy text-white border-united-gold shadow-lg'
                : 'bg-white border-united-blue-light hover:border-united-gold hover:shadow-md'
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
                isActive ? 'text-white/80' : 'text-muted-foreground dark:text-white/70'
              )}
            >
              {tile.description}
            </span>
          </button>
        );
      })}
    </div>
  );
}
