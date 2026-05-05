import React, { createContext, useState, useCallback, ReactNode } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { useSecurePermissions } from '@/hooks/useSecurePermissions';
import type { NudgingHubPanel } from '../types/NudgingHubState';

interface NudgingHubContextType {
  activePanel: NudgingHubPanel;
  setActivePanel: (panel: NudgingHubPanel) => void;
  isSuperUser: boolean;
  isCareTeamMember: boolean;
  isBlockedRole: boolean;
  loading: boolean;
}

export const NudgingHubContext = createContext<NudgingHubContextType | undefined>(undefined);

interface NudgingHubProviderProps {
  children: ReactNode;
}

export function NudgingHubProvider({ children }: NudgingHubProviderProps) {
  const { user } = useAuth();
  const { hasRole, loading } = useSecurePermissions(user?.id);
  
  const isSuperUser = hasRole('super_user');
  
  const isCareTeamMember = 
    hasRole('nurse') || 
    hasRole('physician') || 
    hasRole('medical_provider') || 
    hasRole('pa_admin') || 
    hasRole('org_admin') || 
    hasRole('super_user');
  
  const isBlockedRole = 
    hasRole('senior') || 
    hasRole('family_member') || 
    hasRole('patient') || 
    hasRole('trial_user');

  const [activePanel, setActivePanel] = useState<NudgingHubPanel>(
    isSuperUser ? 'gracelink' : 'specialized'
  );

  const handleSetActivePanel = useCallback((panel: NudgingHubPanel) => {
    setActivePanel(panel);
  }, []);

  return (
    <NudgingHubContext.Provider
      value={{
        activePanel,
        setActivePanel: handleSetActivePanel,
        isSuperUser,
        isCareTeamMember,
        isBlockedRole,
        loading,
      }}
    >
      {children}
    </NudgingHubContext.Provider>
  );
}
