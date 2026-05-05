/**
 * SECURITY FIX: Input validation utilities for edge functions
 * Prevents injection attacks, DoS, and type confusion
 */

import { z } from 'https://deno.land/x/zod@v3.22.4/mod.ts';

// UUID validation regex
export const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

// Common validation schemas
export const userIdSchema = z.string().uuid('Invalid user ID format');

export const emailSchema = z.string()
  .email('Invalid email format')
  .max(255, 'Email too long')
  .transform(val => val.toLowerCase().trim());

export const timeRangeSchema = z.enum(['week', 'month', 'quarter', 'year', 'all']);

export const paginationSchema = z.object({
  limit: z.number().int().min(1).max(1000).default(50),
  offset: z.number().int().min(0).default(0)
});

// Sanitization utilities
export const sanitizeString = (str: string, maxLength: number = 1000): string => {
  return str.trim().slice(0, maxLength);
};

export const sanitizeObject = (obj: any, allowedKeys: string[]): any => {
  const sanitized: any = {};
  for (const key of allowedKeys) {
    if (obj[key] !== undefined) {
      sanitized[key] = obj[key];
    }
  }
  return sanitized;
};

// Validation error handler
export const handleValidationError = (error: z.ZodError, corsHeaders: Record<string, string>): Response => {
  const firstError = error.errors[0];
  return new Response(
    JSON.stringify({
      error: 'Validation failed',
      details: firstError?.message || 'Invalid input',
      field: firstError?.path?.join('.') || 'unknown'
    }),
    {
      status: 400,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' }
    }
  );
};

// Safe error message (don't expose internal details)
export const safeErrorMessage = (error: any): string => {
  if (error instanceof Error) {
    // Don't expose full stack traces or internal paths
    return error.message.split('\n')[0].slice(0, 200);
  }
  return 'An unexpected error occurred';
};
