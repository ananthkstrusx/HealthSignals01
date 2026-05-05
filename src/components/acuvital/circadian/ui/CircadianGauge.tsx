/**
 * Circadian Gauge Component
 * 
 * SVG-based circular gauge for RAI visualization
 * No numeric display by default - labels only per compliance
 */

import React from 'react';
import { cn } from '@/lib/utils';
import type { CircadianStatusLabel } from '../types/CircadianTileTypes';

interface CircadianGaugeProps {
  /** Value between 0 and 1 (normalized score) */
  value: number;
  /** Size of the gauge in pixels */
  size?: number;
  /** Stroke width */
  strokeWidth?: number;
  /** Whether to show the status label inside */
  showLabel?: boolean;
  /** Custom status label */
  statusLabel?: CircadianStatusLabel;
  className?: string;
}

function getStatusFromValue(value: number): CircadianStatusLabel {
  if (value >= 0.7) return 'Aligned';
  if (value >= 0.4) return 'Mildly Misaligned';
  if (value > 0) return 'Disrupted';
  return 'Insufficient Data';
}

function getColorFromValue(value: number): string {
  if (value >= 0.7) return 'hsl(var(--success))';
  if (value >= 0.4) return 'hsl(45, 50%, 52%)'; // united-gold
  return 'hsl(var(--destructive))';
}

export function CircadianGauge({ 
  value, 
  size = 120, 
  strokeWidth = 10,
  showLabel = true,
  statusLabel,
  className 
}: CircadianGaugeProps) {
  const normalizedValue = Math.max(0, Math.min(1, value));
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference * (1 - normalizedValue);
  
  const status = statusLabel || getStatusFromValue(normalizedValue);
  const color = getColorFromValue(normalizedValue);
  
  return (
    <div className={cn('relative inline-flex items-center justify-center', className)}>
      <svg 
        width={size} 
        height={size} 
        className="transform -rotate-90"
      >
        {/* Background circle */}
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="hsl(var(--muted))"
          strokeWidth={strokeWidth}
        />
        {/* Progress arc */}
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={color}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={strokeDashoffset}
          className="transition-all duration-500 ease-out"
        />
      </svg>
      
      {/* Center label */}
      {showLabel && (
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span 
            className={cn(
              'text-xs font-medium text-center px-2',
              status === 'Aligned' && 'text-green-600',
              status === 'Mildly Misaligned' && 'text-united-gold',
              status === 'Disrupted' && 'text-orange-600',
              status === 'Insufficient Data' && 'text-muted-foreground'
            )}
          >
            {status}
          </span>
        </div>
      )}
    </div>
  );
}

export default CircadianGauge;
