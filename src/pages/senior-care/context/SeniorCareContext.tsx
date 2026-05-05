import React, { createContext, useState, ReactNode, useEffect, useRef } from 'react';
import { useAuth } from '@/hooks/useAuth';
import { useSecurePermissions } from '@/hooks/useSecurePermissions';
import { useToast } from '@/hooks/use-toast';
import { useMobileCapacitor } from '@/hooks/useMobileCapacitor';
import type { SeniorCarePanel, ViewMode } from '../types/SeniorCareState';
import confetti from 'canvas-confetti';

interface SeniorCareContextValue {
  activePanel: SeniorCarePanel;
  setActivePanel: (panel: SeniorCarePanel) => void;
  userId: string | undefined;
  userName: string;
  isSuperUser: boolean;
  isSeniorOrPatient: boolean;
  isFamilyMember: boolean;
  isPhysician: boolean;
  isNurse: boolean;
  isMedicalProvider: boolean;
  canAccessCameraManagement: boolean;
  canAccessAlerts: boolean;
  isLoading: boolean;
  // View mode simulation for Super Users
  viewMode: ViewMode;
  setViewMode: (mode: ViewMode) => void;
  effectiveIsSuperUser: boolean;
  effectiveIsPhysician: boolean;
  handlePipelineAutoStart: () => void;
}

export const SeniorCareContext = createContext<SeniorCareContextValue | undefined>(undefined);

interface SeniorCareProviderProps {
  children: ReactNode;
}

export function SeniorCareProvider({ children }: SeniorCareProviderProps) {
  const { user } = useAuth();
  const { hasRole, isMedicalProvider: checkMedicalProvider, loading } = useSecurePermissions(user?.id);
  const { toast } = useToast();
  const { triggerHaptic } = useMobileCapacitor();
  
  const isSuperUser = hasRole('super_user') || hasRole('superuser');
  const isSeniorOrPatient = hasRole('patient') || hasRole('senior') || isSuperUser;
  const isFamilyMember = hasRole('family_member') || isSuperUser;
  const isPhysician = hasRole('physician') || isSuperUser;
  const isNurse = hasRole('nurse') || isSuperUser;
  const isMedicalProvider = checkMedicalProvider();
  const canAccessCameraManagement = hasRole('org_admin') || hasRole('super_user');
  const canAccessAlerts = hasRole('physician') || hasRole('nurse') || isSuperUser;

  // View mode state for Super User simulation
  const [viewMode, setViewMode] = useState<ViewMode>('admin');
  
  // Effective permissions based on viewMode (for Super User simulation)
  const effectiveIsSuperUser = isSuperUser && viewMode === 'admin';
  const effectiveIsPhysician = (isPhysician || isSuperUser) && (viewMode === 'clinician' || viewMode === 'admin');

  // Refs to prevent duplicate events
  const hasShownCompletionRef = useRef(false);
  const confettiRunningRef = useRef(false);

  // Default panel based on role - only super users see TwinSphere
  const [activePanel, setActivePanel] = useState<SeniorCarePanel>('senior-view');

  // Update panel when permissions fully load - route to appropriate default per role
  useEffect(() => {
    if (!loading) {
      if (hasRole('family_member') && !isSuperUser) {
        setActivePanel('family-view');
      } else if (isSuperUser) {
        setActivePanel('twinsphere');
      } else if (isPhysician) {
        setActivePanel('caregiver-view');
      }
      // seniors, patients stay on 'senior-view' (initial default)
    }
  }, [loading, isSuperUser, isPhysician]);

  // Event listeners for VitalFusion integration
  useEffect(() => {
    const handlePipelineComplete = () => {
      // Reset stuck state safety
      confettiRunningRef.current = false;
      
      confettiRunningRef.current = true;
      
      const duration = 3000;
      const animationEnd = Date.now() + duration;
      const defaults = { startVelocity: 30, spread: 360, ticks: 60, zIndex: 9999 };
      const randomInRange = (min: number, max: number) => Math.random() * (max - min) + min;

      const interval = window.setInterval(() => {
        const timeLeft = animationEnd - Date.now();
        if (timeLeft <= 0) {
          clearInterval(interval);
          confettiRunningRef.current = false;
          return;
        }
        const particleCount = 50 * (timeLeft / duration);
        confetti({ ...defaults, particleCount, origin: { x: randomInRange(0.1, 0.3), y: Math.random() - 0.2 } });
        confetti({ ...defaults, particleCount, origin: { x: randomInRange(0.7, 0.9), y: Math.random() - 0.2 } });
      }, 250);
      
      // Safety: force reset after 5 seconds in case interval doesn't clear
      setTimeout(() => { confettiRunningRef.current = false; }, 5000);
      
      setTimeout(() => {
        setActivePanel('vitals');
        triggerHaptic('heavy');
        toast({
        title: "✨ AcuVital One Analysis Complete!",
        description: "All 12 nodes processed. Viewing your comprehensive health results now.",
          duration: 6000,
        });
      }, 500);
    };

    const handleScanComplete = () => {
      if (hasShownCompletionRef.current) return;
      hasShownCompletionRef.current = true;
      triggerHaptic('heavy');
      
      setTimeout(() => {
        setActivePanel('vitals');
        toast({
          title: "✨ Scan Complete!",
          description: "Pipeline analysis started automatically. Results will update across all panels.",
          duration: 5000,
        });
      }, 500);

      setTimeout(() => {
        hasShownCompletionRef.current = false;
      }, 5000);
    };

    const handlePipelineStarted = () => {
      toast({
        title: "🔬 AcuVital One Analysis Started",
        description: "Processing your health data across 12 analytical nodes. Results will appear shortly.",
        duration: 5000,
      });
    };

    window.addEventListener('vitalfusion-pipeline-complete', handlePipelineComplete);
    window.addEventListener('vitalfusion-scan-complete', handleScanComplete);
    window.addEventListener('vitalfusion-pipeline-started', handlePipelineStarted);
    
    return () => {
      window.removeEventListener('vitalfusion-pipeline-complete', handlePipelineComplete);
      window.removeEventListener('vitalfusion-scan-complete', handleScanComplete);
      window.removeEventListener('vitalfusion-pipeline-started', handlePipelineStarted);
    };
  }, [toast, triggerHaptic]);

  const handlePipelineAutoStart = () => {
    if (isSuperUser) {
      setActivePanel('pipeline');
    }
  };

  const value: SeniorCareContextValue = {
    activePanel,
    setActivePanel,
    userId: user?.id,
    userName: user?.user_metadata?.full_name || 'Family Member',
    isSuperUser,
    isSeniorOrPatient,
    isFamilyMember,
    isPhysician,
    isNurse,
    isMedicalProvider,
    canAccessCameraManagement,
    canAccessAlerts,
    isLoading: loading,
    viewMode,
    setViewMode,
    effectiveIsSuperUser,
    effectiveIsPhysician,
    handlePipelineAutoStart
  };

  return (
    <SeniorCareContext.Provider value={value}>
      {children}
    </SeniorCareContext.Provider>
  );
}
