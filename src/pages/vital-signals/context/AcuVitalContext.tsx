/**
 * AcuVital Context Provider
 * 
 * Manages state for AcuVital One module
 */

import React, { createContext, useContext, useState, useCallback, ReactNode } from 'react';
import type { AcuVitalTileId } from '@/components/acuvital/AcuVitalTileNavigator';
import type { SuperUserTileId } from '@/components/acuvital/AcuVitalSuperUserTiles';
import type { SignalTileId } from '@/components/acuvital/AcuVitalSignalTiles';

// Types for AcuVital scan data
export interface AcuVitalScanData {
  id: string;
  userId: string;
  scanTimestamp: Date;
  scanMode: 'face' | 'finger';
  scanDurationSeconds: number;
  signalQualityScore: number | null;
  convergenceStatus: 'pending' | 'converging' | 'converged' | 'failed';
  roiStabilityPassed: boolean;
  temporalSmoothingPassed: boolean;
  sqiThresholdPassed: boolean;
  framesCaptured: number;
  fpsAchieved: number;
}

export interface AcuVitalOutput {
  id: string;
  scanId: string;
  domain: 'vitals' | 'metabolic' | 'renal' | 'electrolytes' | 'neuro' | 'respiratory' | 'composite';
  metricType: string;
  value: number;
  confidenceScore: number;
  displayEligibility: 'hidden' | 'trend_only' | 'numeric_trend';
  trendDirection: 'up' | 'down' | 'stable' | null;
  isSuppressed: boolean;
  suppressionReason: string | null;
}

interface AcuVitalContextValue {
  // Navigation state
  selectedTile: AcuVitalTileId | null;
  setSelectedTile: (tile: AcuVitalTileId | null) => void;
  selectedSuperUserTile: SuperUserTileId | null;
  setSelectedSuperUserTile: (tile: SuperUserTileId | null) => void;
  selectedSignalTile: SignalTileId | null;
  setSelectedSignalTile: (tile: SignalTileId | null) => void;
  
  // Scan state
  currentScan: AcuVitalScanData | null;
  setCurrentScan: (scan: AcuVitalScanData | null) => void;
  scanOutputs: AcuVitalOutput[];
  setScanOutputs: (outputs: AcuVitalOutput[]) => void;
  
  // Loading & error state
  isLoading: boolean;
  setIsLoading: (loading: boolean) => void;
  error: string | null;
  setError: (error: string | null) => void;
  
  // Permissions
  isSuperUser: boolean;
  setIsSuperUser: (value: boolean) => void;
  
  // Actions
  clearScanData: () => void;
}

const AcuVitalContext = createContext<AcuVitalContextValue | undefined>(undefined);

interface AcuVitalProviderProps {
  children: ReactNode;
}

export function AcuVitalProvider({ children }: AcuVitalProviderProps) {
  // Navigation state
  const [selectedTile, setSelectedTile] = useState<AcuVitalTileId | null>('insights');
  const [selectedSuperUserTile, setSelectedSuperUserTile] = useState<SuperUserTileId | null>(null);
  const [selectedSignalTile, setSelectedSignalTile] = useState<SignalTileId | null>(null);
  
  // Scan state
  const [currentScan, setCurrentScan] = useState<AcuVitalScanData | null>(null);
  const [scanOutputs, setScanOutputs] = useState<AcuVitalOutput[]>([]);
  
  // Loading & error state
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  
  // Permissions
  const [isSuperUser, setIsSuperUser] = useState(false);
  
  // Actions
  const clearScanData = useCallback(() => {
    setCurrentScan(null);
    setScanOutputs([]);
    setError(null);
  }, []);

  const value: AcuVitalContextValue = {
    selectedTile,
    setSelectedTile,
    selectedSuperUserTile,
    setSelectedSuperUserTile,
    selectedSignalTile,
    setSelectedSignalTile,
    currentScan,
    setCurrentScan,
    scanOutputs,
    setScanOutputs,
    isLoading,
    setIsLoading,
    error,
    setError,
    isSuperUser,
    setIsSuperUser,
    clearScanData,
  };

  return (
    <AcuVitalContext.Provider value={value}>
      {children}
    </AcuVitalContext.Provider>
  );
}

export function useAcuVital() {
  const context = useContext(AcuVitalContext);
  if (context === undefined) {
    throw new Error('useAcuVital must be used within an AcuVitalProvider');
  }
  return context;
}

export default AcuVitalContext;
