/**
 * KPI Tile Component
 * 
 * Reusable tile for displaying health metrics with:
 * - Value and unit
 * - Trend indicator
 * - Risk color coding (Forecura Vytalynx risk scoring)
 * - Click to drill down
 */

import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { TrendingUp, TrendingDown, Minus, ChevronRight, Shield } from 'lucide-react';
import { cn } from '@/lib/utils';

export type RiskLevel = 'good' | 'mild' | 'moderate' | 'high';
export type TrendDirection = 'up' | 'down' | 'stable';

interface KPITileProps {
  title: string;
  value: string | number;
  unit?: string;
  subtitle?: string;
  icon: React.ReactNode;
  riskLevel: RiskLevel;
  trend?: TrendDirection;
  trendValue?: string;
  onClick?: () => void;
  className?: string;
  source?: 'vitalfusion' | 'digitaltwin' | 'hdm' | 'biomarkers' | 'emr';
  isAIEstimated?: boolean;
}

const RISK_CONFIG = {
  good: { 
    bg: 'bg-green-50 dark:bg-green-950/30', 
    border: 'border-green-300 dark:border-green-800',
    text: 'text-green-700 dark:text-green-400',
    badge: 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-300'
  },
  mild: { 
    bg: 'bg-united-gold-muted dark:bg-yellow-950/30', 
    border: 'border-united-gold-light/50 dark:border-yellow-800',
    text: 'text-united-gold dark:text-yellow-400',
    badge: 'bg-united-gold-muted text-united-gold dark:bg-yellow-900 dark:text-yellow-300'
  },
  moderate: { 
    bg: 'bg-orange-50 dark:bg-orange-950/30', 
    border: 'border-orange-300 dark:border-orange-800',
    text: 'text-orange-700 dark:text-orange-400',
    badge: 'bg-orange-100 text-orange-800 dark:bg-orange-900 dark:text-orange-300'
  },
  high: { 
    bg: 'bg-red-50 dark:bg-red-950/30', 
    border: 'border-red-300 dark:border-red-800',
    text: 'text-red-700 dark:text-red-400',
    badge: 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-300'
  },
};

const SOURCE_LABELS = {
  vitalfusion: 'AcuVital One',
  digitaltwin: 'TwinSphere™',
  hdm: 'Health Data',
  biomarkers: 'AcuVital One Core',
  emr: 'EMR',
};

export function KPITile({
  title,
  value,
  unit,
  subtitle,
  icon,
  riskLevel,
  trend,
  trendValue,
  onClick,
  className,
  source,
  isAIEstimated = false,
}: KPITileProps) {
  const config = RISK_CONFIG[riskLevel];
  
  const TrendIcon = trend === 'up' ? TrendingUp : trend === 'down' ? TrendingDown : Minus;
  const trendColor = trend === 'up' ? 'text-green-600' : trend === 'down' ? 'text-red-600' : 'text-muted-foreground';

  return (
    <Card 
      className={cn(
        "transition-all duration-200 cursor-pointer hover:shadow-md",
        "w-[calc(50%-0.375rem)] sm:w-[calc(33.333%-0.667rem)] md:w-[180px] lg:w-[200px] flex-shrink-0",
        config.bg, config.border,
        onClick && "hover:scale-[1.02]",
        className
      )}
      onClick={onClick}
    >
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2 px-3 sm:px-4 pt-3 sm:pt-4">
        <div>
          <CardTitle className="text-xs sm:text-sm font-medium text-muted-foreground">
            {title}
          </CardTitle>
          {isAIEstimated && (
            <div className="flex items-center gap-1 text-[9px] text-muted-foreground mt-0.5">
              <Shield className="h-2 w-2 text-primary/70" />
              AI Est.
            </div>
          )}
        </div>
        <div className={cn("p-1.5 sm:p-2 rounded-lg", config.badge)}>
          {icon}
        </div>
      </CardHeader>
      <CardContent className="px-3 sm:px-4 pb-3 sm:pb-4">
        <div className="flex items-baseline gap-1">
          <div className={cn("text-2xl sm:text-3xl font-bold", config.text)}>
            {value}
          </div>
          {unit && (
            <span className="text-xs sm:text-sm text-muted-foreground">{unit}</span>
          )}
        </div>
        
        {(subtitle || trend) && (
          <div className="flex items-center justify-between mt-2">
            {subtitle && (
              <p className="text-xs text-muted-foreground truncate">{subtitle}</p>
            )}
            {trend && (
              <div className={cn("flex items-center gap-1 text-xs", trendColor)}>
                <TrendIcon className="w-3 h-3" />
                {trendValue && <span>{trendValue}</span>}
              </div>
            )}
          </div>
        )}
        
        <div className="flex items-center justify-between mt-2 pt-2 border-t border-border/50">
          {source && (
            <Badge variant="outline" className="text-[10px] px-1.5 py-0">
              {SOURCE_LABELS[source]}
            </Badge>
          )}
          {onClick && (
            <ChevronRight className="w-4 h-4 text-muted-foreground" />
          )}
        </div>
      </CardContent>
    </Card>
  );
}
