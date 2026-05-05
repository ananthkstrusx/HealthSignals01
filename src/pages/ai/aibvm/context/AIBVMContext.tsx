import React, { createContext, useState, ReactNode } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { useSecurePermissions } from '@/hooks/useSecurePermissions';
import { useMLAccess } from '@/hooks/useMLAccess';
import type { AIBVMPanel } from '../types/AIBVMState';

interface AIBVMContextValue {
  activePanel: AIBVMPanel;
  setActivePanel: (panel: AIBVMPanel) => void;
  userId: string | undefined;
  isSuperUser: boolean;
  hasAccess: boolean;
  isLoading: boolean;
}

export const AIBVMContext = createContext<AIBVMContextValue | undefined>(undefined);

interface AIBVMProviderProps {
  children: ReactNode;
}

export function AIBVMProvider({ children }: AIBVMProviderProps) {
  const { user } = useAuth();
  const { isAdmin, hasRole, loading: permissionsLoading } = useSecurePermissions(user?.id);
  const { hasMLAccess, loading: mlLoading } = useMLAccess();
  const [activePanel, setActivePanel] = useState<AIBVMPanel>('onboarding');

  const isSuperUser = hasRole('super_user');
  const hasAccess = isAdmin() || hasRole('super_user') || hasRole('org_admin') || hasMLAccess;

  const value: AIBVMContextValue = {
    activePanel,
    setActivePanel,
    userId: user?.id,
    isSuperUser,
    hasAccess,
    isLoading: permissionsLoading || mlLoading
  };

  return (
    <AIBVMContext.Provider value={value}>
      {children}
    </AIBVMContext.Provider>
  );
}
