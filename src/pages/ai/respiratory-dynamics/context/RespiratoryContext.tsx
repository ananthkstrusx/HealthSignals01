import React, { createContext, useState, useCallback, useMemo } from 'react';
import { RespiratoryPanel, RespiratoryState } from '../types/RespiratoryState';
import { RespiratoryPatient } from '@/hooks/useRespiratoryPatients';
import { useSecurePermissions } from '@/hooks/useSecurePermissions';
import { useAuth } from '@/contexts/AuthContext';

interface RespiratoryContextType extends RespiratoryState {
  setActivePanel: (panel: RespiratoryPanel) => void;
  selectedPatient: RespiratoryPatient | null;
  setSelectedPatient: (patient: RespiratoryPatient | null) => void;
  hasMLAccess: boolean;          // Super user only
  isClinician: boolean;          // Physician/Nurse roles
  isPatient: boolean;            // Patient role
  canCapture: boolean;           // Patients + clinicians can capture
  canViewResults: boolean;       // After physician review
  canManagePatients: boolean;    // Clinicians manage patient enrollment
}

export const RespiratoryContext = createContext<RespiratoryContextType | undefined>(undefined);

export const RespiratoryProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [activePanel, setActivePanel] = useState<RespiratoryPanel>('patients');
  const [selectedPatient, setSelectedPatient] = useState<RespiratoryPatient | null>(null);
  const { roles, hasRole } = useSecurePermissions();
  const { user } = useAuth();

  // Role checks
  const hasMLAccess = useMemo(() => hasRole('super_user'), [roles, hasRole]);
  
  const isClinician = useMemo(() => 
    hasRole('physician') || hasRole('nurse') || hasRole('pa_admin') || hasRole('org_admin') || hasRole('super_user'), 
    [roles, hasRole]
  );
  
  const isPatient = useMemo(() => 
    hasRole('patient') || hasRole('senior') || hasRole('trial_user'),
    [roles, hasRole]
  );

  // Patients and clinicians can capture recordings
  const canCapture = useMemo(() => isPatient || isClinician, [isPatient, isClinician]);
  
  // Results visible to patients only after physician review (clinicians always see)
  const canViewResults = useMemo(() => isClinician || isPatient, [isClinician, isPatient]);
  
  // Only clinicians can manage patient enrollment
  const canManagePatients = useMemo(() => isClinician, [isClinician]);

  const handleSetActivePanel = useCallback((panel: RespiratoryPanel) => {
    setActivePanel(panel);
  }, []);

  const handleSetSelectedPatient = useCallback((patient: RespiratoryPatient | null) => {
    setSelectedPatient(patient);
  }, []);

  const value = useMemo(() => ({
    activePanel,
    selectedPatientId: selectedPatient?.id || null,
    setActivePanel: handleSetActivePanel,
    selectedPatient,
    setSelectedPatient: handleSetSelectedPatient,
    hasMLAccess,
    isClinician,
    isPatient,
    canCapture,
    canViewResults,
    canManagePatients
  }), [
    activePanel, 
    selectedPatient, 
    handleSetActivePanel, 
    handleSetSelectedPatient, 
    hasMLAccess, 
    isClinician,
    isPatient,
    canCapture,
    canViewResults,
    canManagePatients
  ]);

  return (
    <RespiratoryContext.Provider value={value}>
      {children}
    </RespiratoryContext.Provider>
  );
};
