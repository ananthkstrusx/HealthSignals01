import React, { useState, useEffect } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Clock, Shield } from 'lucide-react';
import { toast } from 'sonner';

/**
 * Activity Monitor Component
 * Shows session timeout warnings and critical operation protection status
 */
export const ActivityMonitor: React.FC = () => {
  const { getRemainingTime, extendSession, isInCriticalOperation, isAuthenticated } = useAuth();
  const [timeRemaining, setTimeRemaining] = useState<number>(0);
  const [showWarning, setShowWarning] = useState<boolean>(false);

  useEffect(() => {
    if (!isAuthenticated) return;

    const interval = setInterval(() => {
      const remaining = getRemainingTime?.() || 0;
      setTimeRemaining(remaining);
      
      // Show warning when less than 30 seconds remain (unless in critical operation)
      setShowWarning(remaining < 30000 && remaining > 0 && !isInCriticalOperation);
    }, 1000);

    return () => clearInterval(interval);
  }, [isAuthenticated, getRemainingTime, isInCriticalOperation]);

  if (!isAuthenticated) return null;

  const formatTime = (ms: number): string => {
    const seconds = Math.floor(ms / 1000);
    const minutes = Math.floor(seconds / 60);
    const remainingSeconds = seconds % 60;
    return `${minutes}:${remainingSeconds.toString().padStart(2, '0')}`;
  };

  return (
    <div className="fixed bottom-4 right-4 z-50 space-y-2">
      {/* Critical Operation Protection Indicator */}
      {isInCriticalOperation && (
        <Alert className="w-80 bg-blue-50 border-blue-200">
          <Shield className="h-4 w-4 text-blue-600" />
          <AlertDescription className="text-blue-800">
            Session protected - critical operation in progress
          </AlertDescription>
        </Alert>
      )}

      {/* Session Timeout Warning */}
      {showWarning && (
        <Alert className="w-80 bg-amber-50 border-amber-200">
          <Clock className="h-4 w-4 text-amber-600" />
          <AlertDescription className="text-amber-800">
            <div className="flex items-center justify-between">
              <span>Session expires in {formatTime(timeRemaining)}</span>
              <Button
                size="sm"
                variant="outline"
                onClick={() => {
                  console.log('Extend button clicked, extendSession:', !!extendSession);
                  if (extendSession) {
                    extendSession();
                    console.log('Session extended successfully');
                    toast.success('Session extended', {
                      description: 'Your session has been extended by 10 minutes',
                      duration: 2000,
                    });
                  } else {
                    console.warn('extendSession function is not available');
                    toast.error('Unable to extend session', {
                      description: 'Session extension is not available at this time',
                    });
                  }
                }}
                className="ml-2"
                disabled={!extendSession}
              >
                Extend
              </Button>
            </div>
          </AlertDescription>
        </Alert>
      )}

      {/* Development Mode: Session Timer */}
      {process.env.NODE_ENV === 'development' && (
        <div className="text-xs text-muted-foreground bg-background/80 p-2 rounded border">
          Session: {formatTime(timeRemaining)}
          {isInCriticalOperation && ' (Protected)'}
        </div>
      )}
    </div>
  );
};