/**
 * Server-Side Remediation API
 * Triggers and monitors the remediate-synthetic-data edge function
 * for bulk remediation of 250K+ synthetic records
 */

import { supabase } from '@/integrations/supabase/client';

export interface RemediationJobStatus {
  id: string;
  run_id: string;
  status: 'pending' | 'processing' | 'completed' | 'failed';
  total_batches: number;
  current_batch: number;
  records_processed: number;
  started_at: string | null;
  completed_at: string | null;
  error_message: string | null;
  passed_threshold: boolean | null;
  last_heartbeat: string | null;
}

export interface StartRemediationResponse {
  success: boolean;
  job_id?: string;
  total_batches?: number;
  message?: string;
  error?: string;
}

/**
 * Start server-side remediation for a synthetic run
 */
export async function startServerRemediation(runId: string, userId: string): Promise<StartRemediationResponse> {
  console.log(`🚀 Starting server-side remediation for run ${runId}`);
  
  const { data, error } = await supabase.functions.invoke('remediate-synthetic-data', {
    body: {
      run_id: runId,
      user_id: userId,
      action: 'start',
    },
  });

  if (error) {
    console.error('❌ Failed to start remediation:', error);
    return { success: false, error: error.message };
  }

  return data as StartRemediationResponse;
}

/**
 * Get current remediation job status
 */
export async function getRemediationStatus(runId: string): Promise<RemediationJobStatus | null> {
  const { data, error } = await supabase.functions.invoke('remediate-synthetic-data', {
    body: {
      run_id: runId,
      action: 'status',
    },
  });

  if (error) {
    console.error('❌ Failed to get remediation status:', error);
    return null;
  }

  return data?.job as RemediationJobStatus | null;
}

/**
 * Subscribe to remediation job updates via Supabase Realtime
 */
export function subscribeToRemediationUpdates(
  runId: string,
  onUpdate: (status: RemediationJobStatus) => void
): () => void {
  const channel = supabase
    .channel(`remediation-${runId}`)
    .on(
      'postgres_changes',
      {
        event: 'UPDATE',
        schema: 'public',
        table: 'acuvital_synthetic_remediation_jobs',
        filter: `run_id=eq.${runId}`,
      },
      (payload) => {
        console.log('📊 Remediation update:', payload.new);
        onUpdate(payload.new as RemediationJobStatus);
      }
    )
    .subscribe();

  // Return unsubscribe function
  return () => {
    supabase.removeChannel(channel);
  };
}

/**
 * Poll for remediation status (fallback if realtime not available)
 */
export function pollRemediationStatus(
  runId: string,
  onUpdate: (status: RemediationJobStatus) => void,
  intervalMs: number = 5000
): () => void {
  let isPolling = true;
  
  const poll = async () => {
    if (!isPolling) return;
    
    const status = await getRemediationStatus(runId);
    if (status) {
      onUpdate(status);
      
      // Stop polling if completed or failed
      if (status.status === 'completed' || status.status === 'failed') {
        isPolling = false;
        return;
      }
    }
    
    if (isPolling) {
      setTimeout(poll, intervalMs);
    }
  };

  poll();

  // Return stop function
  return () => {
    isPolling = false;
  };
}

/**
 * Get estimated time remaining based on progress
 */
export function estimateTimeRemaining(
  status: RemediationJobStatus
): { minutes: number; seconds: number } | null {
  if (!status.started_at || status.current_batch === 0) {
    return null;
  }

  const startTime = new Date(status.started_at).getTime();
  const now = Date.now();
  const elapsed = (now - startTime) / 1000; // seconds
  
  const batchesPerSecond = status.current_batch / elapsed;
  const remainingBatches = status.total_batches - status.current_batch;
  const remainingSeconds = remainingBatches / batchesPerSecond;

  return {
    minutes: Math.floor(remainingSeconds / 60),
    seconds: Math.round(remainingSeconds % 60),
  };
}
