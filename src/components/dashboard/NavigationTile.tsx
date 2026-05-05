/**
 * Navigation Tile Component
 * United Airlines-styled tile for section navigation
 * Replaces accordion pattern with clickable tiles
 */

import React from 'react';
import { cn } from '@/lib/utils';
import { LucideIcon, ChevronRight } from 'lucide-react';

interface NavigationTileProps {
  sectionId: string;
  title: string;
  icon?: LucideIcon;
  isActive: boolean;
  onClick: () => void;
  disabled?: boolean;
}

/**
 * United Airlines Color Palette (HSL):
 * - Navy Blue (Primary): hsl(210, 100%, 13%) - #002244
 * - Light Blue (Accent): hsl(210, 100%, 40%) - #0066CC
 * - Gold (Accent): hsl(45, 50%, 52%) - #C4A747
 */

export const NavigationTile: React.FC<NavigationTileProps> = ({
  sectionId,
  title,
  icon: Icon,
  isActive,
  onClick,
  disabled = false,
}) => {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className={cn(
        // Base styles
        "relative flex flex-col items-center justify-center gap-2 p-4 rounded-xl",
        "min-h-[100px] w-full transition-all duration-200 ease-out",
        "border-2 cursor-pointer",
        "focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2",
        
        // Inactive state - United light gray background
        !isActive && !disabled && [
          "bg-slate-50 dark:bg-slate-900",
          "border-slate-200 dark:border-slate-700",
          "hover:bg-[hsl(210,100%,97%)] dark:hover:bg-slate-800",
          "hover:border-[hsl(210,100%,40%)] dark:hover:border-[hsl(210,100%,40%)]",
          "hover:scale-[1.02] hover:shadow-md",
          "focus-visible:ring-[hsl(210,100%,40%)]",
        ],
        
        // Active state - Gold border, white background
        isActive && [
          "bg-white dark:bg-slate-800",
          "border-[hsl(45,50%,52%)]", // Gold border
          "ring-2 ring-[hsl(45,50%,52%)]/30",
          "shadow-lg",
          "focus-visible:ring-[hsl(45,50%,52%)]",
        ],
        
        // Disabled state
        disabled && "opacity-50 pointer-events-none"
      )}
    >
      {/* Icon Container - Navy Blue Background */}
      {Icon && (
        <div 
          className={cn(
            "flex items-center justify-center w-10 h-10 rounded-full",
            "transition-colors duration-200",
            isActive 
              ? "bg-[hsl(210,100%,13%)]" // Navy when active
              : "bg-[hsl(210,100%,25%)] dark:bg-[hsl(210,100%,20%)]" // Slightly lighter navy when inactive
          )}
        >
          <Icon className="h-5 w-5 text-white" />
        </div>
      )}
      
      {/* Title */}
      <span 
        className={cn(
          "text-xs font-medium text-center leading-tight px-1",
          "transition-colors duration-200",
          isActive 
            ? "text-[hsl(210,100%,13%)] dark:text-white" 
            : "text-slate-700 dark:text-white"
        )}
      >
        {title}
      </span>
      
      {/* Chevron Indicator */}
      <ChevronRight 
        className={cn(
          "absolute right-2 top-1/2 -translate-y-1/2 h-4 w-4",
          "transition-all duration-200",
          isActive 
            ? "text-[hsl(45,50%,52%)] rotate-90" // Gold, rotated down when active
            : "text-slate-400 dark:text-slate-600"
        )}
      />
    </button>
  );
};

export default NavigationTile;
