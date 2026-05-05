/**
 * SECURITY FIX: Secure logging utilities that prevent sensitive data exposure
 */

export interface LogContext {
  userId?: string;
  requestId?: string;
  timestamp: string;
  operation: string;
}

export interface SafeLogData {
  keys?: string[];
  count?: number;
  type?: string;
  size?: number;
}

/**
 * Safely log object metadata without exposing sensitive content
 */
export const logSafely = (message: string, data: any, context?: Partial<LogContext>) => {
  const safeData: SafeLogData = {};
  
  if (data && typeof data === 'object') {
    safeData.keys = Object.keys(data);
    safeData.count = Array.isArray(data) ? data.length : Object.keys(data).length;
    safeData.type = Array.isArray(data) ? 'array' : 'object';
  }
  
  const logContext: LogContext = {
    timestamp: new Date().toISOString(),
    operation: 'unknown',
    ...context
  };
  
  console.log(message, {
    ...logContext,
    data: safeData
  });
};

/**
 * Log API call metadata without exposing request/response data
 */
export const logApiCall = (
  apiName: string, 
  payload: any, 
  context?: { userId?: string; targetUrl?: string }
) => {
  logSafely(`API Call: ${apiName}`, payload, {
    operation: 'api_call',
    ...context
  });
};

/**
 * Log error without exposing sensitive data
 */
export const logSecureError = (
  error: Error | string, 
  context?: Partial<LogContext>
) => {
  const errorMessage = error instanceof Error ? error.message : error;
  console.error('Secure Error Log:', {
    message: errorMessage,
    timestamp: new Date().toISOString(),
    operation: 'error',
    ...context
  });
};