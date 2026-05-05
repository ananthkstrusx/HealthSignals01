/**
 * SECURITY FIX: Centralized error handling with proper type safety
 */

export interface SecureError {
  message: string;
  code?: string;
  timestamp: string;
  requestId?: string;
}

export function createSecureErrorResponse(
  error: unknown, 
  status: number = 500,
  corsHeaders: Record<string, string> = {}
): Response {
  let errorMessage = 'Internal server error';
  let errorCode = 'UNKNOWN_ERROR';

  if (error instanceof Error) {
    errorMessage = error.message;
  } else if (typeof error === 'string') {
    errorMessage = error;
  }

  const secureError: SecureError = {
    message: errorMessage,
    code: errorCode,
    timestamp: new Date().toISOString(),
    requestId: crypto.randomUUID()
  };

  return new Response(
    JSON.stringify(secureError),
    {
      status,
      headers: {
        'Content-Type': 'application/json',
        ...corsHeaders
      }
    }
  );
}

export function handleSecureError(error: unknown): string {
  if (error instanceof Error) {
    return error.message;
  }
  if (typeof error === 'string') {
    return error;
  }
  return 'Unknown error occurred';
}