/**
 * SECURITY FIX: Unauthorized access page component
 */

import React from 'react';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Shield } from 'lucide-react';

interface UnauthorizedPageProps {
  message?: string;
}

export const UnauthorizedPage: React.FC<UnauthorizedPageProps> = ({ 
  message = "You don't have permission to access this resource." 
}) => {
  return (
    <div className="flex items-center justify-center min-h-96 p-4">
      <div className="max-w-md w-full">
        <Alert variant="destructive">
          <Shield className="h-4 w-4" />
          <AlertDescription className="text-center">
            {message}
          </AlertDescription>
        </Alert>
        
        <div className="mt-6 text-center">
          <p className="text-sm text-muted-foreground">
            If you believe this is an error, please contact your administrator.
          </p>
        </div>
      </div>
    </div>
  );
};