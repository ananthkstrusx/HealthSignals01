/**
 * AcuVital One — Neural rPPG Engine (Phase C)
 * 
 * Calls a server-side neural model via Supabase Edge Function to predict
 * a PPG waveform from ROI pixel data. The neural model extracts signal features
 * only (per ML guardrails — no end-to-end vitals prediction).
 * 
 * The neural path is entirely optional — pipeline works identically without it.
 */

import { supabase } from '@/integrations/supabase/client';

export interface NeuralRppgInput {
  /** Compressed ROI pixel data (mean R/G/B per frame per ROI) */
  roiData: {
    region: string;
    R: number[];
    G: number[];
    B: number[];
  }[];
  /** Timestamps (ms) for each frame */
  timestamps: number[];
  /** Sampling rate in Hz */
  samplingRate: number;
}

export interface NeuralRppgOutput {
  /** Predicted PPG waveform (same length as input frames) */
  predictedWaveform: number[];
  /** Model confidence in the prediction (0-1) */
  confidence: number;
  /** Model version string */
  modelVersion: string;
  /** Processing time on server (ms) */
  serverProcessingMs: number;
}

/**
 * Call the neural rPPG inference edge function.
 * Returns null if the service is unavailable or fails (graceful skip).
 */
export async function runNeuralRppgInference(
  input: NeuralRppgInput
): Promise<NeuralRppgOutput | null> {
  try {
    console.log('🧠 Neural rPPG: Sending inference request...');

    const { data, error } = await supabase.functions.invoke('neural-rppg-inference', {
      body: {
        roiData: input.roiData,
        timestamps: input.timestamps,
        samplingRate: input.samplingRate,
      },
    });

    if (error) {
      console.warn('🧠 Neural rPPG: Edge function error (graceful skip):', error.message);
      return null;
    }

    if (!data || !data.predictedWaveform || !Array.isArray(data.predictedWaveform)) {
      console.warn('🧠 Neural rPPG: Invalid response format (graceful skip)');
      return null;
    }

    console.log('🧠 Neural rPPG: Inference complete', {
      waveformLength: data.predictedWaveform.length,
      confidence: data.confidence,
      modelVersion: data.modelVersion,
    });

    return {
      predictedWaveform: data.predictedWaveform,
      confidence: data.confidence ?? 0,
      modelVersion: data.modelVersion ?? 'unknown',
      serverProcessingMs: data.serverProcessingMs ?? 0,
    };
  } catch (err) {
    console.warn('🧠 Neural rPPG: Request failed (graceful skip):', err);
    return null;
  }
}
