import React, { createContext, useState, ReactNode } from 'react';
import { useAuth } from '@/hooks/useAuth';
import { useRestrictedFeatureAccess } from '@/hooks/useRestrictedFeatureAccess';
import { useBiomarkerReadings } from '@/hooks/biomarkers/useBiomarkerReadings';
import type { BiomarkerPanel } from '../types/BiomarkerState';
import type { BiomarkerReading } from '@/hooks/biomarkers/types';

export interface BiomarkerContextValue {
  activePanel: BiomarkerPanel;
  setActivePanel: (panel: BiomarkerPanel) => void;
  latestReading: BiomarkerReading | null;
  historicalReadings: BiomarkerReading[];
  isLoading: boolean;
  isSuperUser: boolean;
  refetchData: () => void;
  addReading: (data: any) => Promise<boolean>;
  userId: string | undefined;
}

export const BiomarkerContext = createContext<BiomarkerContextValue | undefined>(undefined);

interface BiomarkerProviderProps {
  children: ReactNode;
}

export function BiomarkerProvider({ children }: BiomarkerProviderProps) {
  const { user } = useAuth();
  const { hasRestrictedAccess } = useRestrictedFeatureAccess();
  const [activePanel, setActivePanel] = useState<BiomarkerPanel>('overview');
  
  const {
    latestReading,
    historicalReadings,
    isLoading,
    refetchData,
    addReading
  } = useBiomarkerReadings(user?.id);

  const value: BiomarkerContextValue = {
    activePanel,
    setActivePanel,
    latestReading,
    historicalReadings: historicalReadings || [],
    isLoading,
    isSuperUser: hasRestrictedAccess,
    refetchData,
    addReading,
    userId: user?.id
  };

  return (
    <BiomarkerContext.Provider value={value}>
      {children}
    </BiomarkerContext.Provider>
  );
}
