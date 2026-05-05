import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Progress } from '@/components/ui/progress';
import { useToast } from '@/components/ui/use-toast';
import { useAuth } from '@/contexts/AuthContext';
import { Clock, LogOut, Settings } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useSecurePermissions } from '@/hooks/useSecurePermissions';

interface SessionConfig {
  timeout: number; // in seconds
  warningThreshold: number; // seconds before timeout to show warning
}

export const SessionTimeoutManager: React.FC = () => {
  const [sessionConfig, setSessionConfig] = useState<SessionConfig>({ timeout: 180, warningThreshold: 30 });
  const [timeRemaining, setTimeRemaining] = useState<number>(sessionConfig.timeout);
  const [showWarning, setShowWarning] = useState(false);
  const [lastActivity, setLastActivity] = useState<number>(Date.now());
  const { toast } = useToast();
  const { user, signOut } = useAuth();
  const { roles } = useSecurePermissions(user?.id);

  // Get role-based timeout using server-validated roles
  const getRoleTimeout = () => {
    if (roles.includes('super_user') || roles.includes('org_admin') || roles.includes('medical_provider')) {
      return 180; // 3 minutes for privileged roles
    }
    return 600; // 10 minutes for patients
  };

  useEffect(() => {
    const timeout = getRoleTimeout();
    setSessionConfig({ timeout, warningThreshold: 30 });
    setTimeRemaining(timeout);
  }, [roles, user]);

  useEffect(() => {
    const activityEvents = ['mousedown', 'mousemove', 'keypress', 'scroll', 'touchstart', 'click'];
    
    const resetTimer = () => {
      setLastActivity(Date.now());
      setTimeRemaining(sessionConfig.timeout);
      setShowWarning(false);
    };

    // Add event listeners for user activity
    activityEvents.forEach(event => {
      document.addEventListener(event, resetTimer, true);
    });

    // Cleanup function
    return () => {
      activityEvents.forEach(event => {
        document.removeEventListener(event, resetTimer, true);
      });
    };
  }, [sessionConfig.timeout]);

  useEffect(() => {
    const interval = setInterval(() => {
      const now = Date.now();
      const timeSinceActivity = Math.floor((now - lastActivity) / 1000);
      const remaining = Math.max(0, sessionConfig.timeout - timeSinceActivity);
      
      setTimeRemaining(remaining);

      if (remaining <= sessionConfig.warningThreshold && remaining > 0) {
        setShowWarning(true);
      }

      if (remaining === 0) {
        handleSessionTimeout();
      }
    }, 1000);

    return () => clearInterval(interval);
  }, [lastActivity, sessionConfig]);

  const handleSessionTimeout = async () => {
    try {
      // Log the session timeout event
      try {
        await supabase.functions.invoke('log-security-event', {
          body: {
            event_type: 'session_timeout',
            user_id: user?.id,
            details: { 
              timestamp: new Date().toISOString(),
              timeout_duration: sessionConfig.timeout 
            }
          }
        });
      } catch (logError) {
        console.warn('Failed to log security event:', logError);
      }

      toast({
        title: 'Session Expired',
        description: 'You have been logged out due to inactivity.',
        variant: 'destructive',
      });

      await signOut();
    } catch (error) {
      console.error('Error handling session timeout:', error);
      await signOut();
    }
  };

  const extendSession = () => {
    setLastActivity(Date.now());
    setTimeRemaining(sessionConfig.timeout);
    setShowWarning(false);
    toast({
      title: 'Session Extended',
      description: 'Your session has been extended.',
    });
  };

  const formatTime = (seconds: number): string => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const getProgressValue = (): number => {
    return (timeRemaining / sessionConfig.timeout) * 100;
  };

  const getTimeoutForRole = (): string => {
    const timeout = getRoleTimeout();
    return `${Math.floor(timeout / 60)} minutes`;
  };

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <div className="flex items-center gap-2">
            <Clock className="h-5 w-5" />
            <CardTitle>Session Management</CardTitle>
          </div>
          <CardDescription>
            Automatic session timeout based on user role and activity
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center justify-between">
            <div className="space-y-1">
              <h4 className="font-medium">Current Session Timeout</h4>
              <p className="text-sm text-muted-foreground">
                Role-based session duration
              </p>
            </div>
            <Badge variant="outline">
              {getTimeoutForRole()}
            </Badge>
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between text-sm">
              <span>Time Remaining</span>
              <span className={`font-mono ${showWarning ? 'text-destructive' : ''}`}>
                {formatTime(timeRemaining)}
              </span>
            </div>
            <Progress 
              value={getProgressValue()} 
              className={`h-2 ${showWarning ? 'progress-destructive' : ''}`}
            />
          </div>

          {showWarning && (
            <Alert variant="destructive">
              <LogOut className="h-4 w-4" />
              <AlertDescription className="flex items-center justify-between">
                <span>Session will expire in {formatTime(timeRemaining)}</span>
                <Button size="sm" onClick={extendSession}>
                  Extend Session
                </Button>
              </AlertDescription>
            </Alert>
          )}

          <div className="space-y-2">
            <h4 className="font-medium text-sm">Role-Based Timeout Settings</h4>
            <div className="space-y-1 text-xs text-muted-foreground">
              <div className="flex justify-between">
                <span>Admin / Clinician:</span>
                <span>3 minutes</span>
              </div>
              <div className="flex justify-between">
                <span>Patient:</span>
                <span>10 minutes</span>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <div className="flex items-center gap-2">
            <Settings className="h-5 w-5" />
            <CardTitle>Activity Monitoring</CardTitle>
          </div>
          <CardDescription>
            Session automatically resets on user interaction
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-2 text-sm text-muted-foreground">
            <p>Monitored activities include:</p>
            <ul className="list-disc list-inside space-y-1 ml-4">
              <li>Mouse movement and clicks</li>
              <li>Keyboard input</li>
              <li>Page scrolling</li>
              <li>Touch interactions</li>
              <li>API requests</li>
            </ul>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};