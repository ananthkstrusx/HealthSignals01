/**
 * Profile Tile Navigator
 * 
 * Mobile-optimized tile navigation for Patient Profile
 * United Airlines themed: Navy/Gold/White
 * Touch-friendly with 88px minimum targets
 */

import React from 'react';
import { 
  UserCircle, 
  Phone, 
  Stethoscope, 
  Shield, 
  Settings2, 
  Globe, 
  Lock, 
  Database, 
  Key, 
  Link,
  ShieldCheck,
  LucideIcon 
} from 'lucide-react';
import { cn } from '@/lib/utils';

export type ProfileTileId = 
  | 'personal' 
  | 'contact' 
  | 'clinical' 
  | 'insurance' 
  | 'preferences' 
  | 'regional' 
  | 'security' 
  | 'metadata' 
  | 'access' 
  | 'integrations'
  | 'consent';

interface TileConfig {
  id: ProfileTileId;
  label: string;
  icon: LucideIcon;
  description: string;
}

const tiles: TileConfig[] = [
  { 
    id: 'personal', 
    label: 'Personal', 
    icon: UserCircle,
    description: 'Basic info & demographics'
  },
  { 
    id: 'contact', 
    label: 'Contact', 
    icon: Phone,
    description: 'Contact details'
  },
  { 
    id: 'clinical', 
    label: 'Clinical', 
    icon: Stethoscope,
    description: 'Clinical snapshot'
  },
  { 
    id: 'insurance', 
    label: 'Insurance', 
    icon: Shield,
    description: 'Insurance coverage'
  },
  { 
    id: 'preferences', 
    label: 'Preferences', 
    icon: Settings2,
    description: 'Health preferences'
  },
  { 
    id: 'regional', 
    label: 'Regional', 
    icon: Globe,
    description: 'Regional settings'
  },
  { 
    id: 'security', 
    label: 'Security', 
    icon: Lock,
    description: 'Password, MFA & biometrics'
  },
  { 
    id: 'metadata', 
    label: 'Metadata', 
    icon: Database,
    description: 'System metadata'
  },
  { 
    id: 'access', 
    label: 'Access', 
    icon: Key,
    description: 'Access & consent'
  },
  { 
    id: 'integrations', 
    label: 'Integrations', 
    icon: Link,
    description: 'External integrations'
  },
  { 
    id: 'consent', 
    label: 'Consent', 
    icon: ShieldCheck,
    description: 'Data access permissions'
  },
];

interface ProfileTileNavigatorProps {
  selectedTile: ProfileTileId | null;
  onTileSelect: (tile: ProfileTileId) => void;
}

export function ProfileTileNavigator({ selectedTile, onTileSelect }: ProfileTileNavigatorProps) {
  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-2 sm:gap-3">
      {tiles.map((tile) => {
        const Icon = tile.icon;
        const isActive = selectedTile === tile.id;

        return (
          <button
            key={tile.id}
            onClick={() => onTileSelect(tile.id)}
            className={cn(
              // Base layout
              "flex flex-col items-center justify-center rounded-lg border-2 transition-all duration-200",
              // Touch-friendly sizing
              "min-h-[88px] p-3 sm:p-4 md:p-5 touch-manipulation",
              // Focus states for accessibility
              "focus:outline-none focus:ring-2 focus:ring-united-gold/50",
              // Hover effects
              "hover:shadow-md",
              // Active/Inactive states with United Airlines theme
              isActive
                ? "bg-united-navy text-white border-united-gold shadow-lg"
                : "bg-white dark:bg-card border-united-blue-light hover:border-united-gold"
            )}
          >
            <Icon 
              className={cn(
                "h-6 w-6 sm:h-7 sm:w-7 md:h-8 md:w-8 mb-1.5 sm:mb-2",
                isActive ? "text-white" : "text-black dark:text-white"
              )} 
            />
            <span className={cn(
              "font-semibold text-xs sm:text-sm md:text-base text-center",
              isActive ? "text-white" : "text-black dark:text-white"
            )}>
              {tile.label}
            </span>
            <span className={cn(
              "text-[10px] sm:text-xs mt-1 text-center hidden sm:block",
              isActive ? "text-white/80" : "text-black/70 dark:text-white/70"
            )}>
              {tile.description}
            </span>
          </button>
        );
      })}
    </div>
  );
}

export default ProfileTileNavigator;
