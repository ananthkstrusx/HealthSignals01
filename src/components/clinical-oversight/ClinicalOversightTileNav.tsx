/**
 * Clinical Oversight Tile Navigator
 * UA color scheme — No Radix Tabs.
 * Follows the United Airlines tile navigation standard used across AcuVital One modules.
 */

import { ClipboardCheck, BarChart3, LucideIcon } from 'lucide-react';
import { cn } from '@/lib/utils';

export type ClinicalOversightTileId = 'validation' | 'audit';

interface TileConfig {
  id: ClinicalOversightTileId;
  label: string;
  icon: LucideIcon;
  description: string;
}

const TILES: TileConfig[] = [
  {
    id: 'validation',
    label: 'Validation',
    icon: ClipboardCheck,
    description: 'Estimation review',
  },
  {
    id: 'audit',
    label: 'Audit Review',
    icon: BarChart3,
    description: 'Governance metrics',
  },
];

// UA brand constants
const UA_NAVY = 'hsl(210, 100%, 13%)';
const UA_GOLD_BORDER = 'hsl(45, 100%, 42%)';

interface ClinicalOversightTileNavProps {
  selectedTile: ClinicalOversightTileId;
  onTileSelect: (tile: ClinicalOversightTileId) => void;
}

export function ClinicalOversightTileNav({
  selectedTile,
  onTileSelect,
}: ClinicalOversightTileNavProps) {
  return (
    <div className="grid grid-cols-2 gap-3">
      {TILES.map((tile) => {
        const Icon = tile.icon;
        const isActive = selectedTile === tile.id;

        return (
          <button
            key={tile.id}
            onClick={() => onTileSelect(tile.id)}
            className={cn(
              'relative flex flex-col items-center justify-center rounded-lg border-2 transition-all duration-200',
              'min-h-[80px] sm:min-h-[88px] p-4 sm:p-5',
              'focus:outline-none focus:ring-2 focus:ring-offset-1',
              isActive
                ? 'text-white shadow-lg'
                : cn(
                    'bg-white dark:bg-white/5',
                    'text-[hsl(210,100%,13%)] dark:text-white',
                    'border-[hsl(210,100%,13%)] dark:border-white/20',
                    'hover:border-[hsl(45,100%,42%)] hover:shadow-md'
                  )
            )}
            style={
              isActive
                ? { backgroundColor: UA_NAVY, borderColor: UA_GOLD_BORDER }
                : undefined
            }
          >
            {/* Gold bottom bar on active tile */}
            {isActive && (
              <span
                className="absolute bottom-0 left-0 right-0 h-1 rounded-b-md"
                style={{ backgroundColor: UA_GOLD_BORDER }}
              />
            )}

            <Icon
              className={cn('h-6 w-6 mb-1.5', isActive ? 'text-white' : 'text-[hsl(210,100%,13%)] dark:text-white')}
            />
            <span className="font-semibold text-sm text-center leading-tight">
              {tile.label}
            </span>
            <span
              className={cn(
                'text-xs mt-0.5 text-center hidden sm:block',
                isActive ? 'text-white/75' : 'text-muted-foreground'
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
