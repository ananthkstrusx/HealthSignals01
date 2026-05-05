import { Navigate } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { useSecurePermissions } from '@/hooks/useSecurePermissions';

interface SuperUserRouteProps {
  children: React.ReactNode;
}

/**
 * Route wrapper that restricts access to super users only
 * SECURITY: Uses server-side role validation via useSecurePermissions
 */
export const SuperUserRoute: React.FC<SuperUserRouteProps> = ({ children }) => {
  const { user } = useAuth();
  const { hasRole, loading } = useSecurePermissions(user?.id);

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

  // SECURITY: Check super_user role using server-side validation
  if (!hasRole('super_user')) {
    return <Navigate to="/unauthorized" replace />;
  }

  return <>{children}</>;
};
