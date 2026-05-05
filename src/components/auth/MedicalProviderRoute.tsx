import { Navigate } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { useSecurePermissions } from '@/hooks/useSecurePermissions';

interface MedicalProviderRouteProps {
  children: React.ReactNode;
}

/**
 * Route wrapper that restricts access to medical providers and administrators
 * SECURITY: Uses server-side role validation via useSecurePermissions
 * 
 * Allowed roles:
 * - physician
 * - nurse
 * - pa_admin
 * - medical_provider
 * - org_admin
 * - super_user
 */
export const MedicalProviderRoute: React.FC<MedicalProviderRouteProps> = ({ children }) => {
  const { user } = useAuth();
  const { isMedicalProvider, isAdmin, loading } = useSecurePermissions(user?.id);

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  // SECURITY: Check medical provider or admin role using server-side validation
  if (!isMedicalProvider() && !isAdmin()) {
    return <Navigate to="/unauthorized" replace />;
  }

  return <>{children}</>;
};
