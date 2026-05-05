/**
 * SECURITY FIX: Universal secure utilities for all edge functions
 * This module provides consistent error handling and type safety
 */

// Universal error handling function that all functions can use
export function safeErrorMessage(error: unknown): string {
  if (error instanceof Error) {
    return error.message;
  }
  if (typeof error === 'string') {
    return error;
  }
  return 'Unknown error occurred';
}

// Safe origin conversion for CORS headers
export function safeOrigin(origin: string | null): string | undefined {
  return origin || undefined;
}

// Safe array access for optional arrays
export function safeArray<T>(arr: T[] | undefined): T[] {
  return arr || [];
}

// Interface for workflow steps
export interface WorkflowStep {
  step_name: string;
  step_type: string;
  step_order: number;
  input_data: any;
  output_data: any;
  step_status: string;
  execution_time_ms?: number;
}