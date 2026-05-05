/**
 * Script to systematically fix common TypeScript errors in edge functions
 */

// Fix for TS18046 - error.message on unknown type
export function safeErrorMessage(error: unknown): string {
  if (error instanceof Error) {
    return error.message;
  }
  if (typeof error === 'string') {
    return error;
  }
  return 'Unknown error occurred';
}

// Fix for TS7053 - implicit any indexing
export function createTypedObject<T>(): Record<string, T> {
  return {};
}

// Fix for TS7034 - implicit any array
export function createTypedArray<T>(): T[] {
  return [];
}

// Fix for TS2345 - origin null vs undefined
export function safeOriginForCors(origin: string | null): string | undefined {
  return origin || undefined;
}

// Common fixes export
export {
  safeOrigin,
  safeArray
} from './universalSecurityImports.ts';

export type { WorkflowStep } from './universalSecurityImports.ts';

export { getSecureCorsHeaders } from './corsSecure.ts';