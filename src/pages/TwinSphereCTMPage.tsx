/**
 * TwinSphereCTMPage
 * Page component for Forecura TwinSphere CTM™ module
 * Accessible only to super_user role
 */

import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { TwinSphereCTMDashboard } from '@/components/twinsphere-ctm';
import { Shield, AlertTriangle } from 'lucide-react';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';

const TwinSphereCTMPage = () => {
  const { user, loading, permissionsLoading, hasPermission } = useAuth();
  const navigate = useNavigate();

  // Check for super_user access using server-validated permissions
  const hasAccess = hasPermission(['super_user']);

  if (loading || permissionsLoading) {
    return (
      <div className="container mx-auto px-4 py-8 space-y-6">
        <Skeleton className="h-12 w-64" />
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {[...Array(7)].map((_, i) => (
            <Skeleton key={i} className="h-48 w-full" />
          ))}
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="container mx-auto px-4 py-8">
        <Alert variant="destructive">
          <AlertTriangle className="h-4 w-4" />
          <AlertTitle>Authentication Required</AlertTitle>
          <AlertDescription>
            Please sign in to access Forecura TwinSphere CTM™.
            <Button 
              variant="link" 
              className="p-0 h-auto ml-2"
              onClick={() => navigate('/auth')}
            >
              Sign in
            </Button>
          </AlertDescription>
        </Alert>
      </div>
    );
  }

  if (!hasAccess) {
    return (
      <div className="container mx-auto px-4 py-8">
        <Alert variant="destructive">
          <Shield className="h-4 w-4" />
          <AlertTitle>Access Restricted</AlertTitle>
          <AlertDescription>
            Forecura TwinSphere CTM™ is restricted to authorized personnel only (super_user role required).
            Contact your administrator if you believe you should have access.
            <Button 
              variant="link" 
              className="p-0 h-auto ml-2"
              onClick={() => navigate('/dashboard')}
            >
              Return to Dashboard
            </Button>
          </AlertDescription>
        </Alert>
      </div>
    );
  }

  return (
    <div className="container mx-auto px-4 py-8">
      <TwinSphereCTMDashboard />
    </div>
  );
};

export default TwinSphereCTMPage;
