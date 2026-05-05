/**
 * useTwinDelta Hook
 * Compares current values to recent baseline for trend indicators
 * Never introduces artificial volatility - purely semantic
 */

import { useMemo } from 'react';

export type TrendDirection = 'improving' | 'stable' | 'declining';

export interface TwinDeltaResult {
  trend: TrendDirection;
  trendIcon: '↑' | '→' | '↓';
  trendLabel: string;
  deltaPercent: number | null;
  hasSignificantChange: boolean;
}

interface UseTwinDeltaOptions {
  significanceThreshold?: number; // Minimum % change to show trend (default: 2%)
  invertBetterIsLower?: boolean;  // For metrics where lower is better (e.g., glucose)
}

export const useTwinDelta = (
  currentValue: number | null | undefined,
  previousValue: number | null | undefined,
  options: UseTwinDeltaOptions = {}
): TwinDeltaResult => {
  const {
    significanceThreshold = 2,
    invertBetterIsLower = false,
  } = options;

  const result = useMemo((): TwinDeltaResult => {
    // If either value is missing, return stable
    if (currentValue == null || previousValue == null || previousValue === 0) {
      return {
        trend: 'stable',
        trendIcon: '→',
        trendLabel: 'Stable',
        deltaPercent: null,
        hasSignificantChange: false,
      };
    }

    const deltaPercent = ((currentValue - previousValue) / previousValue) * 100;
    const absDelta = Math.abs(deltaPercent);
    const hasSignificantChange = absDelta >= significanceThreshold;

    if (!hasSignificantChange) {
      return {
        trend: 'stable',
        trendIcon: '→',
        trendLabel: 'Stable',
        deltaPercent,
        hasSignificantChange: false,
      };
    }

    const isIncreasing = deltaPercent > 0;
    // For most health metrics, increasing is improving
    // For some (like glucose, BP), lower is better
    const isImproving = invertBetterIsLower ? !isIncreasing : isIncreasing;

    if (isImproving) {
      return {
        trend: 'improving',
        trendIcon: '↑',
        trendLabel: 'Improved',
        deltaPercent,
        hasSignificantChange: true,
      };
    } else {
      return {
        trend: 'declining',
        trendIcon: '↓',
        trendLabel: 'Softening',
        deltaPercent,
        hasSignificantChange: true,
      };
    }
  }, [currentValue, previousValue, significanceThreshold, invertBetterIsLower]);

  return result;
};

export default useTwinDelta;
