/**
 * AcuVital Tile Navigator
 * 
 * Primary tile navigation for AcuVital One
 * United Airlines themed: Navy/Gold/Blue
 * Mobile-optimized with touch-friendly targets
 */

import React from 'react';
import { Activity, Video, Signal, Settings2, AlertTriangle, Moon, Mic, ShieldCheck, LucideIcon } from 'lucide-react';
import { cn } from '@/lib/utils';

interface TileConfig {
  id: AcuVitalTileId;
  label: string;
  icon: LucideIcon;
  description: string;
  patientVisible?: boolean;
}

const tiles: TileConfig[] = [
  { 
    id: 'insights', 
    label: 'Insights', 
    icon: Activity,
    description: 'Governed physiological insights',
    patientVisible: true,
  },
  { 
    id: 'orchestrator', 
    label: 'Scan Agent', 
    icon: Mic,
    description: 'Voice & Text guided scan',
    patientVisible: true,
  },
  { 
    id: 'calibration', 
    label: 'Calibration', 
    icon: Settings2,
    description: 'Setup & calibration center',
    patientVisible: true,
  },
  { 
    id: 'ebra', 
    label: 'EBRA', 
    icon: AlertTriangle,
    description: 'Deep risk banding engine'
  },
  { 
    id: 'overview', 
    label: 'Overview', 
    icon: Activity,
    description: 'Dashboard & biomarker categories'
  },
  { 
    id: 'spectrasense', 
    label: 'SpectraSense Scan', 
    icon: Video,
    description: 'Scan interface & analysis',
    patientVisible: true,
  },
  { 
    id: 'circadian', 
    label: 'Circadian', 
    icon: Moon,
    description: 'Rhythm Intelligence Layer'
  },
  { 
    id: 'signal', 
    label: 'Signal', 
    icon: Signal,
    description: 'Quality metrics & improvement'
  },
  { 
    id: 'consent', 
    label: 'Consent', 
    icon: ShieldCheck,
    description: 'Data access permissions'
  },
];

export type AcuVitalTileId = 'insights' | 'orchestrator' | 'calibration' | 'ebra' | 'overview' | 'spectrasense' | 'circadian' | 'signal' | 'consent';

interface AcuVitalTileNavigatorProps {
  selectedTile: AcuVitalTileId | null;
  onTileSelect: (tile: AcuVitalTileId) => void;
  userEmail?: string;
  isPatient?: boolean;
}

// Tiles restricted to specific developer email
const RESTRICTED_TILES: AcuVitalTileId[] = ['signal'];
const ALLOWED_EMAIL = 'asubramanian@forecura.ai';

export function AcuVitalTileNavigator({ selectedTile, onTileSelect, userEmail, isPatient = false }: AcuVitalTileNavigatorProps) {
  // Filter tiles based on user access
  const visibleTiles = tiles.filter(tile => {
    // Patient role: only show tiles marked patientVisible
    if (isPatient && !tile.patientVisible) return false;
    if (RESTRICTED_TILES.includes(tile.id)) {
      return userEmail?.toLowerCase() === ALLOWED_EMAIL;
    }
    return true;
  });

  return (
    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
      {visibleTiles.map((tile) => {
        const Icon = tile.icon;
        const isActive = selectedTile === tile.id;

        return (
          <button
            key={tile.id}
            onClick={() => onTileSelect(tile.id)}
            className={cn(
              "flex flex-col items-center justify-center p-4 sm:p-6 rounded-lg border-2 transition-all duration-200",
              "hover:shadow-md focus:outline-none focus:ring-2 focus:ring-united-gold/50",
              "min-h-[88px] touch-manipulation", // Touch-friendly target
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

export default AcuVitalTileNavigator;
