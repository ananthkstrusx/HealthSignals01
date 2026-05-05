/**
 * useTwinFreshness Hook
 * Tracks data freshness and provides time-based UI semantics
 * Uses React Query for freshness cues only - no backend changes
 */

import { useState, useEffect, useMemo } from 'react';
import { formatDistanceToNow } from 'date-fns';

export interface TwinFreshnessState {
  lastUpdated: Date | null;
  relativeTime: string;
  isFresh: boolean;
  isStale: boolean;
  freshnessStatus: 'fresh' | 'recent' | 'stale' | 'waiting';
}

interface UseTwinFreshnessOptions {
  freshThresholdMs?: number;  // Time until considered "recent" (default: 5min)
  staleThresholdMs?: number;  // Time until considered "stale" (default: 15min)
  updateInterval?: number;    // How often to recalculate (default: 30s)
}

export const useTwinFreshness = (
  lastUpdatedTimestamp?: Date | string | number | null,
  options: UseTwinFreshnessOptions = {}
): TwinFreshnessState => {
  const {
    freshThresholdMs = 5 * 60 * 1000,   // 5 minutes
    staleThresholdMs = 15 * 60 * 1000,  // 15 minutes
    updateInterval = 30 * 1000,          // 30 seconds
  } = options;

  const [now, setNow] = useState(Date.now());

  // Update "now" periodically to keep relative times fresh
  useEffect(() => {
    const interval = setInterval(() => {
      setNow(Date.now());
    }, updateInterval);
    return () => clearInterval(interval);
  }, [updateInterval]);

  const freshnessState = useMemo((): TwinFreshnessState => {
    if (!lastUpdatedTimestamp) {
      return {
        lastUpdated: null,
        relativeTime: 'Waiting for new data',
        isFresh: false,
        isStale: true,
        freshnessStatus: 'waiting',
      };
    }

    const lastUpdated = new Date(lastUpdatedTimestamp);
    const ageMs = now - lastUpdated.getTime();
    
    let freshnessStatus: TwinFreshnessState['freshnessStatus'];
    if (ageMs < freshThresholdMs) {
      freshnessStatus = 'fresh';
    } else if (ageMs < staleThresholdMs) {
      freshnessStatus = 'recent';
    } else {
      freshnessStatus = 'stale';
    }

    return {
      lastUpdated,
      relativeTime: formatDistanceToNow(lastUpdated, { addSuffix: true }),
      isFresh: freshnessStatus === 'fresh',
      isStale: freshnessStatus === 'stale',
      freshnessStatus,
    };
  }, [lastUpdatedTimestamp, now, freshThresholdMs, staleThresholdMs]);

  return freshnessState;
};

export default useTwinFreshness;
