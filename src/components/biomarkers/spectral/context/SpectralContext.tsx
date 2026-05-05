import React, { createContext, useState, useCallback, useEffect, ReactNode } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { useMLAccess } from '@/hooks/useMLAccess';
import type { SpectralPanel } from '../types/SpectralState';

interface SpectralContextType {
  activePanel: SpectralPanel;
  setActivePanel: (panel: SpectralPanel) => void;
  isSuperUser: boolean;
  hasMLAccess: boolean;
  userId: string | undefined;
  isScanCompleted: boolean;
  setIsScanCompleted: (completed: boolean) => void;
  currentODSignals: { R: number[]; G: number[]; B: number[]; Y: number[]; } | null;
  setCurrentODSignals: (signals: { R: number[]; G: number[]; B: number[]; Y: number[]; } | null) => void;
  videoRef: React.RefObject<HTMLVideoElement> | null;
  setVideoRef: (ref: React.RefObject<HTMLVideoElement> | null) => void;
}

export const SpectralContext = createContext<SpectralContextType | undefined>(undefined);

interface SpectralProviderProps {
  children: ReactNode;
}

export function SpectralProvider({ children }: SpectralProviderProps) {
  const { user } = useAuth();
  const { hasMLAccess } = useMLAccess();
  const [activePanel, setActivePanel] = useState<SpectralPanel>('spectral-scan');
  const [isScanCompleted, setIsScanCompleted] = useState(false);
  const [currentODSignals, setCurrentODSignals] = useState<{
    R: number[];
    G: number[];
    B: number[];
    Y: number[];
  } | null>(null);
  const [videoRef, setVideoRef] = useState<React.RefObject<HTMLVideoElement> | null>(null);

  // Determine if user is super_user
  const isSuperUser = hasMLAccess;

  // Listen for save completion to switch to Past Data panel
  useEffect(() => {
    const handleSwitchToPastData = () => {
      setActivePanel('past-data');
    };

    window.addEventListener('switch-to-past-data', handleSwitchToPastData);
    return () => window.removeEventListener('switch-to-past-data', handleSwitchToPastData);
  }, []);

  const handleSetActivePanel = useCallback((panel: SpectralPanel) => {
    setActivePanel(panel);
    // Reset scan completion state when switching to scan panel
    if (panel === 'spectral-scan') {
      setIsScanCompleted(false);
    }
  }, []);

  return (
    <SpectralContext.Provider
      value={{
        activePanel,
        setActivePanel: handleSetActivePanel,
        isSuperUser,
        hasMLAccess,
        userId: user?.id,
        isScanCompleted,
        setIsScanCompleted,
        currentODSignals,
        setCurrentODSignals,
        videoRef,
        setVideoRef,
      }}
    >
      {children}
    </SpectralContext.Provider>
  );
}
