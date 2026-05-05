/**
 * SECURITY FIX: Rate limiting component to prevent abuse
 */

import React, { useState, useEffect } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { AlertTriangle } from 'lucide-react';

interface RateLimitGuard {
  children: React.ReactNode;
  maxRequests?: number;
  windowMs?: number;
  component?: string;
}

interface RateLimitState {
  requests: number[];
  blocked: boolean;
  resetTime?: Date;
}

const rateLimitStore: Map<string, RateLimitState> = new Map();

export const RateLimitGuard: React.FC<RateLimitGuard> = ({
  children,
  maxRequests = 10,
  windowMs = 60000, // 1 minute
  component = 'unknown'
}) => {
  const { user } = useAuth();
  const [isBlocked, setIsBlocked] = useState(false);
  const [resetTime, setResetTime] = useState<Date | null>(null);

  useEffect(() => {
    if (!user?.id) return;

    const key = `${user.id}-${component}`;
    const now = Date.now();
    
    // Get or create rate limit state
    let state = rateLimitStore.get(key) || { requests: [], blocked: false };
    
    // Remove old requests outside the window
    state.requests = state.requests.filter(time => now - time < windowMs);
    
    // Check if we should block
    if (state.requests.length >= maxRequests) {
      state.blocked = true;
      state.resetTime = new Date(now + windowMs);
      setIsBlocked(true);
      setResetTime(state.resetTime);
    } else {
      state.blocked = false;
      setIsBlocked(false);
      setResetTime(null);
    }
    
    // Update store
    rateLimitStore.set(key, state);
    
    // Auto-reset after window
    if (state.blocked && state.resetTime) {
      const timeout = setTimeout(() => {
        const currentState = rateLimitStore.get(key);
        if (currentState) {
          currentState.blocked = false;
          currentState.requests = [];
          rateLimitStore.set(key, currentState);
          setIsBlocked(false);
          setResetTime(null);
        }
      }, state.resetTime.getTime() - now);
      
      return () => clearTimeout(timeout);
    }
  }, [user?.id, component, maxRequests, windowMs]);

  // Function to record a new request
  const recordRequest = () => {
    if (!user?.id) return false;
    
    const key = `${user.id}-${component}`;
    const state = rateLimitStore.get(key);
    
    if (state?.blocked) return false;
    
    const now = Date.now();
    const updatedState = state || { requests: [], blocked: false };
    updatedState.requests.push(now);
    rateLimitStore.set(key, updatedState);
    
    return true;
  };

  // Expose recordRequest through React context or ref
  React.useImperativeHandle(React.createRef(), () => ({
    recordRequest
  }));

  if (isBlocked) {
    return (
      <Alert variant="destructive" className="m-4">
        <AlertTriangle className="h-4 w-4" />
        <AlertDescription>
          Rate limit exceeded for {component}. Please try again {resetTime ? `after ${resetTime.toLocaleTimeString()}` : 'later'}.
        </AlertDescription>
      </Alert>
    );
  }

  return <>{children}</>;
};

// Hook for manual rate limiting
export const useRateLimit = (component: string, maxRequests = 10, windowMs = 60000) => {
  const { user } = useAuth();
  
  const checkRateLimit = (): boolean => {
    if (!user?.id) return false;
    
    const key = `${user.id}-${component}`;
    const now = Date.now();
    
    let state = rateLimitStore.get(key) || { requests: [], blocked: false };
    
    // Remove old requests
    state.requests = state.requests.filter(time => now - time < windowMs);
    
    // Check limit
    if (state.requests.length >= maxRequests) {
      return false;
    }
    
    // Record request
    state.requests.push(now);
    rateLimitStore.set(key, state);
    
    return true;
  };
  
  return { checkRateLimit };
};