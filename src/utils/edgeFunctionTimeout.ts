/**
 * Timeout utility for edge function calls
 * Prevents scans from hanging on slow/failed network requests
 */

import { Capacitor } from '@capacitor/core';

/**
 * Check if running in native mobile app
 */
export const isNativeApp = (): boolean => {
  return Capacitor.isNativePlatform();
};

/**
 * Get appropriate timeout based on platform
 * Mobile apps get shorter timeouts due to potentially less stable connections
 */
export const getEdgeFunctionTimeout = (): number => {
  return isNativeApp() ? 3000 : 5000; // 3s for mobile, 5s for web
};

/**
 * Wrap a promise with a timeout
 * Rejects with a timeout error if the promise doesn't resolve in time
 */
export const withTimeout = <T>(
  promise: Promise<T>,
  timeoutMs?: number,
  errorMessage = 'Operation timed out'
): Promise<T> => {
  const timeout = timeoutMs ?? getEdgeFunctionTimeout();
  
  return Promise.race([
    promise,
    new Promise<T>((_, reject) => 
      setTimeout(() => reject(new Error(errorMessage)), timeout)
    )
  ]);
};

/**
 * Execute an edge function call with automatic timeout, retry logic, and fallback
 * Returns null on timeout/error instead of throwing
 */
export const safeEdgeFunctionCall = async <T>(
  edgeFunctionPromise: Promise<T> | (() => Promise<T>),
  fallbackValue: T | null = null,
  timeoutMs?: number,
  maxRetries: number = 2
): Promise<T | null> => {
  const timeout = timeoutMs ?? getEdgeFunctionTimeout();
  
  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      // Support both direct promise and factory function for retries
      const promise = typeof edgeFunctionPromise === 'function' 
        ? edgeFunctionPromise() 
        : edgeFunctionPromise;
      
      // Increase timeout on retries (exponential backoff)
      const attemptTimeout = timeout * (attempt + 1);
      return await withTimeout(promise, attemptTimeout);
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';
      const isLastAttempt = attempt === maxRetries;
      
      if (isLastAttempt) {
        console.warn(`Edge function call failed after ${maxRetries + 1} attempts: ${errorMessage}`);
        return fallbackValue;
      }
      
      // Wait before retry with exponential backoff
      const backoffMs = Math.min(1000 * Math.pow(2, attempt), 4000);
      console.log(`Edge function attempt ${attempt + 1} failed, retrying in ${backoffMs}ms...`);
      await new Promise(resolve => setTimeout(resolve, backoffMs));
    }
  }
  
  return fallbackValue;
};

/**
 * Create a hard timeout that will force completion regardless of other state
 * Used as a safety net to ensure scans never get stuck
 */
export const createHardTimeout = (
  callback: () => void,
  timeoutMs: number
): NodeJS.Timeout => {
  return setTimeout(() => {
    console.log(`⏰ Hard timeout triggered after ${timeoutMs}ms`);
    callback();
  }, timeoutMs);
};
