/**
 * CPHI Tile Navigator — UA-themed module selection grid
 */

import React from 'react';
import { HeartPulse, Stethoscope, BarChart3, Shield as ShieldIcon, ShieldCheck, LucideIcon } from 'lucide-react';
import { cn } from '@/lib/utils';

export type CPHITileId = 'patient' | 'clinician' | 'population' | 'command-control' | 'consent';

interface Tile {
  id: CPHITileId;
  label: string;
  description: string;
  icon: LucideIcon;
}

const tiles: Tile[] = [
  {
    id: 'patient',
    label: 'Health Dashboard',
    description: 'Personal CPHI score & trends',
    icon: HeartPulse,
  },
  {
    id: 'clinician',
    label: 'Clinician',
    description: 'Patient list & risk alerts',
    icon: Stethoscope,
  },
  {
    id: 'population',
    label: 'Population',
    description: 'Risk distribution & cohorts',
    icon: BarChart3,
  },
  {
    id: 'command-control',
    label: 'Command & Control',
    description: 'Workforce screening & fleet',
    icon: ShieldIcon,
  },
  {
    id: 'consent',
    label: 'Consent',
    description: 'Data access permissions',
    icon: ShieldCheck,
  },
];

interface CPHITileNavigatorProps {
  selectedTile: CPHITileId | null;
  onSelectTile: (id: CPHITileId) => void;
}

export function CPHITileNavigator({ selectedTile, onSelectTile }: CPHITileNavigatorProps) {
  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-3">
      {tiles.map((tile) => {
        const isActive = selectedTile === tile.id;
        const Icon = tile.icon;
        return (
          <button
            key={tile.id}
            onClick={() => onSelectTile(tile.id)}
            className={cn(
              "flex flex-col items-center justify-center p-4 sm:p-6 rounded-lg border-2 transition-all duration-200",
              "min-h-[88px] touch-manipulation",
              "hover:shadow-md focus:outline-none focus:ring-2 focus:ring-united-gold/50",
              isActive
                ? "bg-united-navy text-white border-united-gold shadow-lg"
                : "bg-white dark:bg-card border-united-blue-light hover:border-united-gold"
            )}
          >
            <Icon
              className={cn(
                "h-8 w-8 mb-2",
                isActive ? "text-united-gold" : "text-united-navy dark:text-white"
              )}
            />
            <span className={cn(
              "font-semibold text-sm sm:text-base",
              isActive ? "text-white" : "text-united-navy dark:text-white"
            )}>
              {tile.label}
            </span>
            <span className={cn(
              "text-xs mt-1 text-center hidden sm:block",
              isActive ? "text-white/80" : "text-muted-foreground dark:text-white/70"
            )}>
              {tile.description}
            </span>
          </button>
        );
      })}
    </div>
  );
}
