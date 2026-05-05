import React, { createContext, useState, useCallback, useEffect, ReactNode, useRef } from 'react';
import { useCircadian } from '@/contexts/CircadianRhythmContext';
import { useAuth } from '@/contexts/AuthContext';
import { useProprietaryAccess } from '@/hooks/useProprietaryAccess';
import type { CircadianPanel } from '../types/CircadianState';

interface CircadianPanelContextType {
  activePanel: CircadianPanel;
  setActivePanel: (panel: CircadianPanel) => void;
  hasLLMAccess: boolean;
  userId: string | undefined;
  isLoading: boolean;
  refreshData: () => void;
  csvData: any;
  raiScore: any;
  chronotype: any;
  sessions: any[];
  nudges: any[];
}

export const CircadianPanelContext = createContext<CircadianPanelContextType | undefined>(undefined);

interface CircadianPanelProviderProps {
  children: ReactNode;
}

export function CircadianPanelProvider({ children }: CircadianPanelProviderProps) {
  const { csvData, raiScore, chronotype, sessions, nudges, isLoading, refreshData } = useCircadian();
  const { user } = useAuth();
  const { hasFullAccess: hasLLMAccess } = useProprietaryAccess();
  const [activePanel, setActivePanel] = useState<CircadianPanel>('overview');
  const pollingIntervalRef = useRef<NodeJS.Timeout | null>(null);

  // Listen for immediate RAI updates and scan completions
  useEffect(() => {
    const handleRAIUpdate = (event: CustomEvent) => {
      console.log('🔔 RAI update event received:', event.detail);
      refreshData();
    };

    const handleScanSave = (event: CustomEvent) => {
      console.log('🔔 Scan save event received - triggering immediate refresh:', event.detail);
      
      refreshData();
      
      let pollCount = 0;
      const maxPolls = 6;
      
      const pollInterval = setInterval(() => {
        pollCount++;
        console.log(`🔄 Post-scan polling (${pollCount}/${maxPolls})`);
        refreshData();
        
        if (pollCount >= maxPolls) {
          console.log('✅ Post-scan polling completed');
          clearInterval(pollInterval);
        }
      }, 5000);
    };

    window.addEventListener('circadian-rai-updated', handleRAIUpdate as EventListener);
    window.addEventListener('save-scan-results', handleScanSave as EventListener);
    
    return () => {
      window.removeEventListener('circadian-rai-updated', handleRAIUpdate as EventListener);
      window.removeEventListener('save-scan-results', handleScanSave as EventListener);
    };
  }, [refreshData]);

  // Polling fallback when RAI panel is active
  useEffect(() => {
    if (activePanel === 'rai-score') {
      console.log('🔄 Starting polling fallback for RAI panel');
      let pollCount = 0;
      const maxPolls = 6;
      
      pollingIntervalRef.current = setInterval(() => {
        pollCount++;
        console.log(`🔄 Polling RAI data (${pollCount}/${maxPolls})`);
        refreshData();
        
        if (pollCount >= maxPolls && pollingIntervalRef.current) {
          console.log('✅ Polling fallback completed');
          clearInterval(pollingIntervalRef.current);
          pollingIntervalRef.current = null;
        }
      }, 5000);

      return () => {
        if (pollingIntervalRef.current) {
          console.log('🧹 Clearing polling interval');
          clearInterval(pollingIntervalRef.current);
          pollingIntervalRef.current = null;
        }
      };
    }
  }, [activePanel, refreshData]);

  const handleSetActivePanel = useCallback((panel: CircadianPanel) => {
    setActivePanel(panel);
    refreshData();
  }, [refreshData]);

  return (
    <CircadianPanelContext.Provider
      value={{
        activePanel,
        setActivePanel: handleSetActivePanel,
        hasLLMAccess,
        userId: user?.id,
        isLoading,
        refreshData,
        csvData,
        raiScore,
        chronotype,
        sessions,
        nudges,
      }}
    >
      {children}
    </CircadianPanelContext.Provider>
  );
}
