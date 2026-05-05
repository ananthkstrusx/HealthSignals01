import React, { createContext, useState, ReactNode } from 'react';
import { useAuth } from '@/hooks/useAuth';
import { useSecurePermissions } from '@/hooks/useSecurePermissions';
import type { ECGPanel } from '../types/ECGState';

interface ECGContextValue {
  activePanel: ECGPanel;
  setActivePanel: (panel: ECGPanel) => void;
  userId: string | undefined;
  isSuperUser: boolean;
  isLoading: boolean;
}

export const ECGContext = createContext<ECGContextValue | undefined>(undefined);

interface ECGProviderProps {
  children: ReactNode;
}

export function ECGProvider({ children }: ECGProviderProps) {
  const { user } = useAuth();
  const { hasRole, loading } = useSecurePermissions(user?.id);
  const [activePanel, setActivePanel] = useState<ECGPanel>('real-time');

  const isSuperUser = hasRole('super_user');

  const value: ECGContextValue = {
    activePanel,
    setActivePanel,
    userId: user?.id,
    isSuperUser,
    isLoading: loading
  };

  return (
    <ECGContext.Provider value={value}>
      {children}
    </ECGContext.Provider>
  );
}
