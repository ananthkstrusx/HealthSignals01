/**
 * Circadian Tile Navigator
 * 
 * 2x4 tile grid for RIL sub-modules
 * United Airlines themed: Navy/Gold/Blue
 * Mobile-optimized with touch-friendly targets
 */

import React from 'react';
import { 
  Activity, 
  Sun, 
  Moon, 
  Clock, 
  Lightbulb, 
  Sliders, 
  FlaskConical, 
  Brain,
  HeartPulse,
  Gauge,
  AlertTriangle,
  LucideIcon,
  Lock
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';
import { 
  CircadianTileId, 
  CircadianTileConfig, 
  SUPER_USER_TILES 
} from './types/CircadianTileTypes';

const tileConfigs: CircadianTileConfig[] = [
  { id: 'overview', label: 'CSV Overview', description: 'Circadian Signature Vector' },
  { id: 'intelligence', label: 'Intelligence', description: '7-parameter dashboard' },
  { id: 'rai-score', label: 'RAI Score', description: 'Rhythm Alignment Index' },
  { id: 'chronotype', label: 'Chronotype', description: 'Your rhythm pattern' },
  { id: 'sessions', label: 'Sessions', description: 'Session history' },
  { id: 'nudging', label: 'Nudging', description: 'Gentle recommendations' },
  { id: 'cis', label: 'CIS', description: 'Circadian Integrity Score' },
  { id: 'hrv-norm', label: 'HRV-Norm', description: 'HRV Normalization' },
  { id: 'drift', label: 'Drift', description: 'Drift & Warnings' },
  { id: 'fine-tune', label: 'Fine-Tune', description: 'RAI weight controls', isSuperUserOnly: true },
  { id: 'simulator', label: 'Simulator', description: 'What-if analysis', isSuperUserOnly: true },
  { id: 'learning', label: 'Learning', description: 'Adaptive mode', isSuperUserOnly: true },
];

const tileIcons: Record<CircadianTileId, LucideIcon> = {
  'overview': Activity,
  'intelligence': Brain,
  'rai-score': Sun,
  'chronotype': Moon,
  'sessions': Clock,
  'nudging': Lightbulb,
  'cis': Gauge,
  'hrv-norm': HeartPulse,
  'drift': AlertTriangle,
  'fine-tune': Sliders,
  'simulator': FlaskConical,
  'learning': Brain,
};

interface CircadianTileNavigatorProps {
  selectedTile: CircadianTileId;
  onTileSelect: (tile: CircadianTileId) => void;
  isSuperUser: boolean;
}

export function CircadianTileNavigator({ 
  selectedTile, 
  onTileSelect, 
  isSuperUser 
}: CircadianTileNavigatorProps) {
  // Filter tiles based on access
  const visibleTiles = tileConfigs.filter(tile => {
    if (SUPER_USER_TILES.includes(tile.id)) {
      return isSuperUser;
    }
    return true;
  });

  return (
    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 sm:gap-3">
      {visibleTiles.map((tile) => {
        const Icon = tileIcons[tile.id];
        const isActive = selectedTile === tile.id;
        const isLocked = tile.isSuperUserOnly && !isSuperUser;

        return (
          <button
            key={tile.id}
            onClick={() => !isLocked && onTileSelect(tile.id)}
            disabled={isLocked}
            className={cn(
              "flex flex-col items-center justify-center p-3 sm:p-4 rounded-lg border-2 transition-all duration-200",
              "hover:shadow-md focus:outline-none focus:ring-2 focus:ring-united-gold/50",
              "min-h-[80px] sm:min-h-[88px] touch-manipulation relative",
              isActive
                ? "bg-united-navy text-white border-united-gold shadow-lg"
                : "bg-white dark:bg-card border-united-blue-light hover:border-united-gold",
              isLocked && "opacity-50 cursor-not-allowed"
            )}
          >
            {/* Lock icon for restricted tiles */}
            {isLocked && (
              <Lock className="absolute top-2 right-2 h-3 w-3 text-muted-foreground" />
            )}
            
            <Icon 
              className={cn(
                "h-6 w-6 sm:h-7 sm:w-7 mb-1.5",
                isActive ? "text-united-gold" : "text-united-navy dark:text-white"
              )} 
            />
            <span className={cn(
              "font-semibold text-xs sm:text-sm text-center",
              isActive ? "text-white" : "text-united-navy dark:text-white"
            )}>
              {tile.label}
            </span>
            <span className={cn(
              "text-[10px] mt-0.5 text-center hidden sm:block leading-tight",
              isActive ? "text-white/80" : "text-muted-foreground dark:text-white/70"
            )}>
              {tile.description}
            </span>
            
            {/* Super User badge */}
            {tile.isSuperUserOnly && isSuperUser && (
              <Badge 
                variant="outline" 
                className={cn(
                  "absolute -top-1 -right-1 text-[9px] px-1 py-0",
                  isActive 
                    ? "bg-united-gold text-united-navy border-united-gold" 
                    : "bg-united-navy text-white border-united-navy"
                )}
              >
                SU
              </Badge>
            )}
          </button>
        );
      })}
    </div>
  );
}

export default CircadianTileNavigator;
