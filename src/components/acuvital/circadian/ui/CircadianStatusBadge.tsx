/**
 * Circadian Status Badge
 * 
 * Displays circadian rhythm status with United Airlines colors
 * Labels only - no numeric values per compliance
 */

import React from 'react';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';
import type { CircadianStatusLabel } from '../types/CircadianTileTypes';

interface CircadianStatusBadgeProps {
  status: CircadianStatusLabel;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

const statusConfig: Record<CircadianStatusLabel, { bg: string; text: string; border: string }> = {
  'Aligned': { 
    bg: 'bg-green-100 dark:bg-green-900/30', 
    text: 'text-green-700 dark:text-green-400',
    border: 'border-green-300 dark:border-green-700'
  },
  'Stable': { 
    bg: 'bg-green-100 dark:bg-green-900/30', 
    text: 'text-green-700 dark:text-green-400',
    border: 'border-green-300 dark:border-green-700'
  },
  'Mildly Misaligned': { 
    bg: 'bg-amber-100 dark:bg-amber-900/30', 
    text: 'text-amber-700 dark:text-amber-400',
    border: 'border-amber-300 dark:border-amber-700'
  },
  'Moderate': { 
    bg: 'bg-amber-100 dark:bg-amber-900/30', 
    text: 'text-amber-700 dark:text-amber-400',
    border: 'border-amber-300 dark:border-amber-700'
  },
  'Disrupted': { 
    bg: 'bg-orange-100 dark:bg-orange-900/30', 
    text: 'text-orange-700 dark:text-orange-400',
    border: 'border-orange-300 dark:border-orange-700'
  },
  'Variable': { 
    bg: 'bg-orange-100 dark:bg-orange-900/30', 
    text: 'text-orange-700 dark:text-orange-400',
    border: 'border-orange-300 dark:border-orange-700'
  },
  'Insufficient Data': { 
    bg: 'bg-gray-100 dark:bg-gray-800', 
    text: 'text-gray-600 dark:text-gray-400',
    border: 'border-gray-300 dark:border-gray-600'
  },
};

const sizeClasses = {
  sm: 'text-xs px-2 py-0.5',
  md: 'text-sm px-2.5 py-1',
  lg: 'text-base px-3 py-1.5'
};

export function CircadianStatusBadge({ status, size = 'md', className }: CircadianStatusBadgeProps) {
  const config = statusConfig[status] || statusConfig['Insufficient Data'];
  
  return (
    <Badge 
      variant="outline"
      className={cn(
        config.bg,
        config.text,
        config.border,
        sizeClasses[size],
        'font-medium border',
        className
      )}
    >
      {status}
    </Badge>
  );
}

export default CircadianStatusBadge;
