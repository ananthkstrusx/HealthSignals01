/**
 * Processing Router
 * Routes VitalFusion processing to either local (offline) or server (online) based on deployment mode
 */

import { supabase } from '@/integrations/supabase/client';
import { shouldUseLocalProcessing } from '@/services/deploymentModeService';
import {
  processLocalFusion,
  FusionInput,
  FusionResult,
  FusedState,
  StabilityData,
  InsightMoment,
} from './localFusionEngine';

export type { FusionInput, FusionResult, FusedState, StabilityData, InsightMoment };

/**
 * Server-side fusion processing via Edge Function
 */
async function processServerFusion(input: FusionInput): Promise<FusionResult> {
  const startTime = performance.now();

  const { data, error } = await supabase.functions.invoke('vitalfusion-fusion-engine', {
    body: {
      patientId: input.patientId,
      admissionId: input.admissionId,
      deviceObservations: input.deviceObservations,
      vitalfusionScreening: input.vitalfusionScreening,
      computeStabilityIndex: input.computeStabilityIndex ?? true,
      generateInsights: input.generateInsights ?? true,
    },
  });

  if (error) {
    console.error('Server fusion error:', error);
    throw new Error(`Server fusion failed: ${error.message}`);
  }

  const processingTimeMs = Math.round(performance.now() - startTime);

  return {
    fusedState: data.fusedState,
    concordanceScores: data.concordanceScores || {},
    stabilityData: data.stabilityData,
    insights: data.insights || [],
    processingTimeMs,
  };
}

/**
 * Main processing router - automatically routes based on deployment mode
 */
export async function processVitalFusion(input: FusionInput): Promise<FusionResult> {
  const useLocalProcessing = shouldUseLocalProcessing();

  if (useLocalProcessing) {
    console.log('[ProcessingRouter] Using local (offline) fusion engine');
    return processLocalFusion(input);
  } else {
    console.log('[ProcessingRouter] Using server (online) fusion engine');
    try {
      return await processServerFusion(input);
    } catch (error) {
      // Fallback to local processing if server fails and we're in hybrid mode
      if (!navigator.onLine) {
        console.warn('[ProcessingRouter] Server unavailable, falling back to local processing');
        return processLocalFusion(input);
      }
      throw error;
    }
  }
}

/**
 * Force local processing (for testing or specific use cases)
 */
export async function processVitalFusionLocal(input: FusionInput): Promise<FusionResult> {
  return processLocalFusion(input);
}

/**
 * Force server processing (for explicit server-side needs)
 */
export async function processVitalFusionServer(input: FusionInput): Promise<FusionResult> {
  return processServerFusion(input);
}

/**
 * Quick fusion for real-time display (minimal processing)
 */
export async function quickFusion(
  vitals: {
    heartRate?: number;
    spo2?: number;
    bloodPressure?: { systolic: number; diastolic: number };
    respiratoryRate?: number;
    temperature?: number;
  },
  patientId: string
): Promise<FusedState> {
  const useLocalProcessing = shouldUseLocalProcessing();

  // For quick fusion, always use local processing
  if (useLocalProcessing || true) {
    const input: FusionInput = {
      patientId,
      deviceObservations: [],
      vitalfusionScreening: { vitals },
      computeStabilityIndex: false,
      generateInsights: false,
    };

    const result = await processLocalFusion(input);
    return result.fusedState;
  }
}

/**
 * Check if processing is available
 */
export function isProcessingAvailable(): {
  local: boolean;
  server: boolean;
  recommended: 'local' | 'server';
} {
  const useLocal = shouldUseLocalProcessing();
  const isOnline = navigator.onLine;

  return {
    local: true, // Local is always available
    server: isOnline,
    recommended: useLocal ? 'local' : 'server',
  };
}
