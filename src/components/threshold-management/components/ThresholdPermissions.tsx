
import { useSecurePermissions } from '@/hooks/useSecurePermissions';
import { useAuth } from '@/contexts/AuthContext';

export const useThresholdPermissions = () => {
  const { user } = useAuth();
  const { isMedicalProvider, isAdmin, loading } = useSecurePermissions(user?.id);
  
  // SECURITY FIX: Use database-validated roles instead of client-side metadata
  const isHealthProvider = isMedicalProvider() || isAdmin();
  const isPatient = !isHealthProvider && !loading;

  return {
    isHealthProvider,
    isPatient,
    canCreateThresholds: isHealthProvider,
    canViewAllThresholds: isHealthProvider,
    loading
  };
};
