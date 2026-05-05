/**
 * Parallel Batch Loader Utility
 * 
 * Loads large datasets in parallel chunks with timeout handling,
 * retry logic, and configurable delays to prevent browser timeouts
 * and database connection pool exhaustion during ML coefficient generation.
 */

import { withTimeout, createHardTimeout } from './edgeFunctionTimeout';

export interface ParallelLoaderConfig<T> {
  totalBatches: number;
  loadBatch: (index: number) => Promise<T[]>;
  batchIndices?: number[];           // Optional: explicit batch indices to load (for sparse data)
  chunkSize?: number;              // Default: 10
  timeoutPerChunk?: number;        // Default: 60000ms
  hardTimeout?: number;            // Default: 300000ms (5 min)
  maxRetries?: number;             // Default: 2 - retries per batch
  delayBetweenChunks?: number;     // Default: 300ms - pause between chunks
  continueOnChunkFailure?: boolean; // Default: true - try remaining chunks
  onProgress?: (percent: number, loaded: number, total: number) => void;
  onChunkComplete?: (chunkIndex: number, itemsLoaded: number) => void;
}

export interface ParallelLoaderResult<T> {
  data: T[];
  success: boolean;
  completedBatches: number;
  totalBatches: number;
  timedOut: boolean;
  failedChunks: number;
  error?: string;
}

/**
 * Load a single batch with retry logic and exponential backoff
 */
async function loadBatchWithRetry<T>(
  loadBatch: (index: number) => Promise<T[]>,
  index: number,
  maxRetries: number
): Promise<{ data: T[]; success: boolean }> {
  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      const data = await loadBatch(index);
      return { data, success: true };
    } catch (err) {
      const isLastAttempt = attempt === maxRetries;
      if (isLastAttempt) {
        console.warn(`Batch ${index} failed after ${maxRetries + 1} attempts:`, err);
        return { data: [], success: false };
      }
      // Exponential backoff: 500ms, 1000ms, 2000ms
      const backoffMs = 500 * Math.pow(2, attempt);
      console.log(`Batch ${index} attempt ${attempt + 1} failed, retrying in ${backoffMs}ms...`);
      await new Promise(r => setTimeout(r, backoffMs));
    }
  }
  return { data: [], success: false };
}

/**
 * Load batches in parallel chunks with timeout safety, retry logic, and delays
 * 
 * @param config - Configuration for parallel loading
 * @returns Result containing data and status
 */
export async function loadBatchesInParallel<T>(
  config: ParallelLoaderConfig<T>
): Promise<ParallelLoaderResult<T>> {
  const {
    totalBatches,
    loadBatch,
    batchIndices,
    chunkSize = 10,
    timeoutPerChunk = 60000,
    hardTimeout = 300000,
    maxRetries = 2,
    delayBetweenChunks = 300,
    continueOnChunkFailure = true,
    onProgress,
    onChunkComplete,
  } = config;

  // Use explicit indices if provided, otherwise generate sequential 0..N-1
  const indicesToLoad = batchIndices ?? Array.from({ length: totalBatches }, (_, i) => i);
  const actualTotalBatches = indicesToLoad.length;

  // Handle edge case of 0 batches
  if (actualTotalBatches === 0) {
    return {
      data: [],
      success: true,
      completedBatches: 0,
      totalBatches: 0,
      timedOut: false,
      failedChunks: 0,
    };
  }

  const results: T[] = [];
  let completedBatches = 0;
  let timedOut = false;
  let hardTimeoutTriggered = false;
  let failedChunks = 0;

  // Hard timeout safety net
  const hardTimeoutHandle = createHardTimeout(() => {
    hardTimeoutTriggered = true;
    console.warn('⚠️ Hard timeout triggered - returning partial results');
  }, hardTimeout);

  try {
    const totalChunks = Math.ceil(actualTotalBatches / chunkSize);
    console.log(`📦 Starting parallel load: ${actualTotalBatches} batches in ${totalChunks} chunks of ${chunkSize} (delay: ${delayBetweenChunks}ms, retries: ${maxRetries})`);
    
    for (let chunkIdx = 0; chunkIdx < totalChunks && !hardTimeoutTriggered; chunkIdx++) {
      const startPos = chunkIdx * chunkSize;
      const endPos = Math.min(startPos + chunkSize, actualTotalBatches);
      
      // Create parallel promises WITH RETRY for this chunk using actual indices
      const batchPromises: Promise<{ data: T[]; success: boolean }>[] = [];
      for (let pos = startPos; pos < endPos; pos++) {
        const actualIndex = indicesToLoad[pos];
        batchPromises.push(loadBatchWithRetry(loadBatch, actualIndex, maxRetries));
      }
      
      try {
        // Load chunk in parallel with timeout
        const chunkResults = await withTimeout(
          Promise.all(batchPromises),
          timeoutPerChunk,
          `Chunk ${chunkIdx + 1}/${totalChunks} timed out`
        );
        
        // Aggregate results, track failures
        let chunkSuccesses = 0;
        for (const { data, success } of chunkResults) {
          results.push(...data);
          if (success) chunkSuccesses++;
        }
        
        completedBatches = endPos;
        onChunkComplete?.(chunkIdx, results.length);
        onProgress?.(
          Math.round((endPos / actualTotalBatches) * 100),
          results.length,
          actualTotalBatches
        );
        
        // Log progress every 10 chunks or on last chunk
        if ((chunkIdx + 1) % 10 === 0 || chunkIdx === totalChunks - 1) {
          console.log(`📊 Progress: ${completedBatches}/${actualTotalBatches} batches (${Math.round((completedBatches / actualTotalBatches) * 100)}%), ${results.length} records loaded`);
        }
        
      } catch (chunkError) {
        console.warn(`⚠️ Chunk ${chunkIdx + 1}/${totalChunks} failed:`, chunkError);
        failedChunks++;
        
        if (!continueOnChunkFailure) {
          timedOut = true;
          break;
        }
        // Continue to next chunk, mark progress up to this point
        completedBatches = startPos;
      }
      
      // Delay between chunks to prevent database flooding
      if (delayBetweenChunks > 0 && chunkIdx < totalChunks - 1 && !hardTimeoutTriggered) {
        await new Promise(r => setTimeout(r, delayBetweenChunks));
      }
    }
    
    clearTimeout(hardTimeoutHandle);
    
    const finalSuccess = completedBatches === actualTotalBatches && failedChunks === 0;
    console.log(`${finalSuccess ? '✅' : '⚠️'} Parallel load complete: ${completedBatches}/${actualTotalBatches} batches, ${results.length} records, ${failedChunks} failed chunks`);
    
    return {
      data: results,
      success: finalSuccess,
      completedBatches,
      totalBatches: actualTotalBatches,
      timedOut: timedOut || hardTimeoutTriggered,
      failedChunks,
    };
    
  } catch (error) {
    clearTimeout(hardTimeoutHandle);
    console.error('❌ Parallel loader error:', error);
    return {
      data: results,
      success: false,
      completedBatches,
      totalBatches,
      timedOut: true,
      failedChunks,
      error: error instanceof Error ? error.message : 'Unknown error',
    };
  }
}

/**
 * Calculate minimum acceptable threshold for partial data
 * Used to determine if coefficient generation can continue with partial data
 */
export function meetsMinimumThreshold(
  result: ParallelLoaderResult<unknown>,
  minimumRatio: number = 0.5
): boolean {
  return result.completedBatches >= result.totalBatches * minimumRatio;
}
