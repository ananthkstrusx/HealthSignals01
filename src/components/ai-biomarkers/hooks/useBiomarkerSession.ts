import { useEffect, useCallback } from 'react';
import { useAuth } from '@/contexts/AuthContext';

/**
 * Hook to manage biomarker session and auto-logout protection
 */
export const useBiomarkerSession = () => {
  const { extendSession } = useAuth();

  // Extend session when starting critical biomarker operations
  const startCriticalOperation = useCallback(() => {
    // Mark as critical operation to prevent auto-logout
    document.body.setAttribute('data-critical-operation', 'true');
    document.body.setAttribute('data-scan-active', 'true');
    
    // Extend current session
    if (extendSession) {
      extendSession();
    }

    // Dispatch custom event for activity tracker
    document.dispatchEvent(new CustomEvent('biomarker-scan-start'));
  }, [extendSession]);

  const endCriticalOperation = useCallback(() => {
    // Remove critical operation markers
    document.body.removeAttribute('data-critical-operation');
    document.body.removeAttribute('data-scan-active');
    
    // Dispatch custom event for activity tracker
    document.dispatchEvent(new CustomEvent('biomarker-scan-end'));
  }, []);

  // Monitor for SDK executions and measurements
  useEffect(() => {
    const handleSDKStart = () => {
      startCriticalOperation();
    };

    const handleSDKEnd = () => {
      endCriticalOperation();
    };

    // Listen for SDK and measurement events
    document.addEventListener('sdk-execution-start', handleSDKStart);
    document.addEventListener('sdk-execution-end', handleSDKEnd);
    document.addEventListener('measurement-start', handleSDKStart);
    document.addEventListener('measurement-end', handleSDKEnd);

    return () => {
      document.removeEventListener('sdk-execution-start', handleSDKStart);
      document.removeEventListener('sdk-execution-end', handleSDKEnd);
      document.removeEventListener('measurement-start', handleSDKStart);
      document.removeEventListener('measurement-end', handleSDKEnd);
      
      // Clean up on unmount
      endCriticalOperation();
    };
  }, [startCriticalOperation, endCriticalOperation]);

  return {
    startCriticalOperation,
    endCriticalOperation
  };
};