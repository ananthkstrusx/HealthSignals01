import React, { createContext, useState, ReactNode, useEffect } from 'react';
import { useAuth } from '@/hooks/useAuth';
import { useSecurePermissions } from '@/hooks/useSecurePermissions';
import { useParticipantManagement } from '@/hooks/multi-scan/useParticipantManagement';
import type { MultiScanPanel } from '../types/MultiScanState';

interface MultiScanContextValue {
  activePanel: MultiScanPanel;
  setActivePanel: (panel: MultiScanPanel) => void;
  userId: string | undefined;
  isSuperUser: boolean;
  isLoading: boolean;
  participants: any[];
  fetchParticipants: () => void;
}

export const MultiScanContext = createContext<MultiScanContextValue | undefined>(undefined);

interface MultiScanProviderProps {
  children: ReactNode;
}

export function MultiScanProvider({ children }: MultiScanProviderProps) {
  const { user } = useAuth();
  const { hasRole, loading } = useSecurePermissions(user?.id);
  const { participants, fetchParticipants } = useParticipantManagement(user?.id);
  const [activePanel, setActivePanel] = useState<MultiScanPanel>('onboarding');

  const isSuperUser = hasRole('super_user');

  useEffect(() => {
    if (user?.id) {
      fetchParticipants();
    }
  }, [user?.id, fetchParticipants]);

  const value: MultiScanContextValue = {
    activePanel,
    setActivePanel,
    userId: user?.id,
    isSuperUser,
    isLoading: loading,
    participants,
    fetchParticipants
  };

  return (
    <MultiScanContext.Provider value={value}>
      {children}
    </MultiScanContext.Provider>
  );
}
