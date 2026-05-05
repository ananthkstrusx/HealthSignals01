/**
 * SECURITY FIX: Secure ML access control using database roles
 * Replaces email-based access control with role-based validation
 * 
 * Includes governed ML system access flags for super-user-only
 * synthetic data generation and ML training workflows.
 * 
 * CALIBRATION PROVENANCE: Access to calibration source tracking and
 * provenance data is restricted to super_user role only.
 */

import { useSecurePermissions } from './useSecurePermissions';
import { useAuth } from '@/contexts/AuthContext';

export const useMLAccess = () => {
  const { user } = useAuth();
  const { hasRole, loading } = useSecurePermissions(user?.id);

  const hasMLAccess = () => {
    if (!user) return false;
    // SECURITY: Only super_user can access ML Training features
    return hasRole('super_user');
  };

  const isSuperUser = hasMLAccess();

  return {
    hasMLAccess: isSuperUser,
    loading,
    canAccessMLTraining: isSuperUser,
    canAccessSyntheticData: isSuperUser,
    canAccessLLMFineTuning: isSuperUser,
    
    // Governed ML System flags (super-user only)
    canAccessGovernedGeneration: isSuperUser,
    canInitiateGovernedRun: isSuperUser,
    canApproveGovernedRun: isSuperUser,
    canExportGovernedData: isSuperUser,
    canViewGovernedAuditTrail: isSuperUser,
    
    // SECURITY: Calibration source provenance is super-user only
    canAccessCalibrationProvenance: isSuperUser,
    canViewCalibrationSources: isSuperUser,
    canExportCalibrationData: isSuperUser,
  };
};
