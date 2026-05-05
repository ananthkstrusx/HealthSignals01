/**
 * Repeatability Validator
 * 
 * Ensures identical inputs produce identical outputs.
 * 
 * For identical inputs:
 *   output(t1) == output(t2)
 * 
 * If not:
 *   system_state = INVALID
 *   STOP
 * 
 * Noise or missing data must result in suppression, not drift.
 * 
 * @version 1.0.0
 */

import { DomainType } from './universalContract';

// ============================================================================
// TYPES
// ============================================================================

export interface RepeatabilityTest {
  inputHash: string;
  outputHash: string;
  timestamp: number;
  domain: DomainType;
  parameter: string;
}

export interface RepeatabilityResult {
  isRepeatable: boolean;
  deviation: number;           // 0 = identical, 1 = completely different
  previousOutput: any | null;
  currentOutput: any;
  inputHash: string;
  message?: string;
}

// ============================================================================
// HASH CALCULATION
// ============================================================================

/**
 * Calculate a deterministic hash of any value
 */
function calculateHash(value: any): string {
  const str = JSON.stringify(value, (_, v) => {
    // Handle special cases
    if (typeof v === 'number') {
      // Round to 6 decimal places to handle floating point
      return Math.round(v * 1000000) / 1000000;
    }
    return v;
  });
  
  // Simple hash
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    const char = str.charCodeAt(i);
    hash = ((hash << 5) - hash) + char;
    hash = hash & hash;
  }
  return Math.abs(hash).toString(16).padStart(8, '0');
}

/**
 * Calculate numeric deviation between two values
 */
function calculateDeviation(prev: any, curr: any): number {
  if (prev === null && curr === null) return 0;
  if (prev === null || curr === null) return 1;
  
  if (typeof prev === 'number' && typeof curr === 'number') {
    if (prev === curr) return 0;
    const maxAbs = Math.max(Math.abs(prev), Math.abs(curr), 1);
    return Math.abs(prev - curr) / maxAbs;
  }
  
  // For objects/arrays, compare hashes
  return calculateHash(prev) === calculateHash(curr) ? 0 : 1;
}

// ============================================================================
// REPEATABILITY CACHE
// ============================================================================

/**
 * In-memory cache for repeatability testing
 * Key: domain + inputHash
 */
const repeatabilityCache: Map<string, RepeatabilityTest> = new Map();

const MAX_CACHE_SIZE = 1000;
const CACHE_TTL_MS = 5 * 60 * 1000; // 5 minutes

/**
 * Generate cache key
 */
function getCacheKey(domain: DomainType, parameter: string, inputHash: string): string {
  return `${domain}:${parameter}:${inputHash}`;
}

/**
 * Clean old cache entries
 */
function cleanCache(): void {
  const now = Date.now();
  for (const [key, test] of repeatabilityCache.entries()) {
    if (now - test.timestamp > CACHE_TTL_MS) {
      repeatabilityCache.delete(key);
    }
  }
  
  // If still too large, remove oldest entries
  if (repeatabilityCache.size > MAX_CACHE_SIZE) {
    const entries = Array.from(repeatabilityCache.entries())
      .sort((a, b) => a[1].timestamp - b[1].timestamp);
    
    const toRemove = entries.slice(0, entries.length - MAX_CACHE_SIZE);
    for (const [key] of toRemove) {
      repeatabilityCache.delete(key);
    }
  }
}

// ============================================================================
// PUBLIC API
// ============================================================================

/**
 * Validate repeatability of a computation
 * 
 * If the same inputs were seen before, the output must be identical.
 */
export function validateRepeatability(
  domain: DomainType,
  parameter: string,
  inputs: any,
  currentOutput: any
): RepeatabilityResult {
  const inputHash = calculateHash(inputs);
  const outputHash = calculateHash(currentOutput);
  const cacheKey = getCacheKey(domain, parameter, inputHash);
  
  const previousTest = repeatabilityCache.get(cacheKey);
  
  if (!previousTest) {
    // First time seeing these inputs, store for future comparison
    repeatabilityCache.set(cacheKey, {
      inputHash,
      outputHash,
      timestamp: Date.now(),
      domain,
      parameter,
    });
    
    // Clean cache periodically
    if (repeatabilityCache.size > MAX_CACHE_SIZE * 0.9) {
      cleanCache();
    }
    
    return {
      isRepeatable: true,
      deviation: 0,
      previousOutput: null,
      currentOutput,
      inputHash,
      message: 'First computation for these inputs',
    };
  }
  
  // Compare with previous output
  const isIdentical = previousTest.outputHash === outputHash;
  
  if (!isIdentical) {
    console.error(
      `[RepeatabilityValidator] VIOLATION: ${domain}.${parameter}\n` +
      `  Input hash: ${inputHash}\n` +
      `  Previous output hash: ${previousTest.outputHash}\n` +
      `  Current output hash: ${outputHash}`
    );
  }
  
  // Update cache with current result
  repeatabilityCache.set(cacheKey, {
    inputHash,
    outputHash,
    timestamp: Date.now(),
    domain,
    parameter,
  });
  
  return {
    isRepeatable: isIdentical,
    deviation: isIdentical ? 0 : 1,
    previousOutput: null, // We only store hash, not actual value
    currentOutput,
    inputHash,
    message: isIdentical 
      ? 'Output matches previous computation'
      : 'REPEATABILITY VIOLATION: Output differs for identical inputs',
  };
}

/**
 * Enforce repeatability - blocks if violation detected
 */
export function enforceRepeatability(
  domain: DomainType,
  parameter: string,
  inputs: any,
  currentOutput: any
): {
  valid: boolean;
  output: any;
  error?: string;
} {
  const result = validateRepeatability(domain, parameter, inputs, currentOutput);
  
  if (!result.isRepeatable) {
    return {
      valid: false,
      output: null,
      error: `Repeatability violation for ${domain}.${parameter}: ${result.message}`,
    };
  }
  
  return {
    valid: true,
    output: currentOutput,
  };
}

/**
 * Clear repeatability cache (for testing or reset)
 */
export function clearRepeatabilityCache(): void {
  repeatabilityCache.clear();
}

/**
 * Get cache statistics
 */
export function getRepeatabilityStats(): {
  cacheSize: number;
  oldestEntry: number | null;
  newestEntry: number | null;
} {
  let oldest: number | null = null;
  let newest: number | null = null;
  
  for (const test of repeatabilityCache.values()) {
    if (oldest === null || test.timestamp < oldest) {
      oldest = test.timestamp;
    }
    if (newest === null || test.timestamp > newest) {
      newest = test.timestamp;
    }
  }
  
  return {
    cacheSize: repeatabilityCache.size,
    oldestEntry: oldest,
    newestEntry: newest,
  };
}

/**
 * Create a deterministic input normalizer
 * Ensures inputs are always in the same format for consistent hashing
 */
export function normalizeInputs(inputs: any): any {
  if (inputs === null || inputs === undefined) {
    return null;
  }
  
  if (Array.isArray(inputs)) {
    return inputs.map(normalizeInputs);
  }
  
  if (typeof inputs === 'object') {
    // Sort keys for consistent ordering
    const sorted: Record<string, any> = {};
    const keys = Object.keys(inputs).sort();
    for (const key of keys) {
      sorted[key] = normalizeInputs(inputs[key]);
    }
    return sorted;
  }
  
  if (typeof inputs === 'number') {
    // Round to avoid floating point issues
    return Math.round(inputs * 1000000) / 1000000;
  }
  
  return inputs;
}

/**
 * Validate that a function is deterministic
 * Runs it twice with same inputs and compares outputs
 */
export function validateDeterminism<T>(
  fn: (inputs: any) => T,
  inputs: any,
  tolerance: number = 0
): {
  isDeterministic: boolean;
  output1: T;
  output2: T;
  deviation: number;
} {
  const normalizedInputs = normalizeInputs(inputs);
  const output1 = fn(normalizedInputs);
  const output2 = fn(normalizedInputs);
  
  const deviation = calculateDeviation(output1, output2);
  
  return {
    isDeterministic: deviation <= tolerance,
    output1,
    output2,
    deviation,
  };
}
