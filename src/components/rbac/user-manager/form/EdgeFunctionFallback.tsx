import React from 'react';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { AlertCircle, RefreshCw } from 'lucide-react';
import { Button } from '@/components/ui/button';

interface EdgeFunctionFallbackProps {
  error: any;
  onRetry: () => void;
}

export const EdgeFunctionFallback: React.FC<EdgeFunctionFallbackProps> = ({ error, onRetry }) => {
  const isFetchError = error?.name === 'FunctionsFetchError' || error?.message?.includes('Failed to fetch');
  
  return (
    <Alert variant="destructive" className="mt-4">
      <AlertCircle className="h-4 w-4" />
      <AlertTitle>Unable to Create User</AlertTitle>
      <AlertDescription className="space-y-2">
        {isFetchError ? (
          <>
            <p>The user creation service is temporarily unavailable. This could be due to:</p>
            <ul className="list-disc list-inside text-sm space-y-1">
              <li>Network connectivity issues</li>
              <li>Service deployment in progress</li>
              <li>Temporary server maintenance</li>
            </ul>
            <div className="mt-4">
              <Button onClick={onRetry} variant="outline" size="sm">
                <RefreshCw className="h-4 w-4 mr-2" />
                Retry
              </Button>
            </div>
          </>
        ) : (
          <p>{error?.message || 'An unexpected error occurred'}</p>
        )}
      </AlertDescription>
    </Alert>
  );
};
