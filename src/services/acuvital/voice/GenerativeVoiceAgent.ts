/**
 * GenerativeVoiceAgent — Deterministic multi-module narrative generator.
 * Sits downstream of Clinical Oversight Agent + Explainability Service.
 * Produces human-readable voice utterances from validated system outputs.
 * NEVER generates medical logic — only interprets validated outputs.
 * NEVER speaks raw numeric values.
 */

import type { OrchestrationState } from '@/hooks/acuvital/useOrchestrationAgent';

// ── Module output types ────────────────────────────────────────────

export interface AcuVitalOutputs {
  hr?: number;
  hrv?: number;
  spo2?: number;
  rr?: number;
  confidence?: number;
}

export interface PhysioTraceOutputs {
  trajectoryScore?: number;
  trend?: 'stable' | 'declining' | 'improving';
}

export interface AcuRhythmOutputs {
  irregularityScore?: number;
  afibRisk?: 'low' | 'medium' | 'high';
}

export interface CPHIOutputs {
  score?: number;
  band?: 'optimal' | 'moderate' | 'elevated';
}

export interface ValidationOutputs {
  status: 'valid' | 'adjusted' | 'rejected';
  finalScore?: number;
}

export interface SessionState {
  step: OrchestrationState;
  userProfile: {
    region?: string;
    language?: string;
  };
  signalQuality?: number;
  acuvital?: AcuVitalOutputs;
  physioTrace?: PhysioTraceOutputs;
  acuRhythm?: AcuRhythmOutputs;
  cphi?: CPHIOutputs;
  validation?: ValidationOutputs;
}

export type VoiceIntent = 'guide' | 'warn' | 'explain';

export interface VoiceOutput {
  text: string;
  intent: VoiceIntent;
  interrupt: boolean;
}

// ── Signal-level voice mappings (no raw numbers) ───────────────────

const CPHI_VOICE: Record<string, string> = {
  optimal: 'Your overall health indicators are looking strong.',
  moderate: 'Your overall health indicators look fairly stable.',
  elevated: 'Some of your health indicators may need attention.',
};

const PHYSIOTRACE_VOICE: Record<string, string> = {
  stable: 'Your readings have been consistent over time.',
  declining: 'I do notice a gradual change in your trends over time.',
  improving: 'Your trends appear to be improving.',
};

const ACURHYTHM_VOICE: Record<string, string> = {
  low: 'Your heart rhythm appears regular.',
  medium: 'I noticed some irregular patterns in your rhythm.',
  high: 'There are irregular rhythm patterns that may need attention.',
};

function getSignalDrivers(av?: AcuVitalOutputs): string[] {
  if (!av) return [];
  const drivers: string[] = [];
  // HRV below typical healthy range (~20-70ms RMSSD), use qualitative only
  if (av.hrv !== undefined && av.hrv < 30) {
    drivers.push('I see a slight drop in heart rate variability, which can sometimes be linked to stress or fatigue.');
  }
  // SpO2 below normal range
  if (av.spo2 !== undefined && av.spo2 < 95) {
    drivers.push('Your oxygen levels appear slightly lower than expected.');
  }
  // RR elevated
  if (av.rr !== undefined && av.rr > 20) {
    drivers.push('Your breathing rate appears a bit elevated.');
  }
  return drivers;
}

// ── Scan-time SQI guidance ─────────────────────────────────────────

function getScanGuidance(sqi?: number): VoiceOutput | null {
  if (sqi === undefined) return null;
  if (sqi < 0.3) {
    return {
      text: 'The signal quality is quite low. Please hold your device steady and ensure good lighting.',
      intent: 'warn',
      interrupt: true,
    };
  }
  if (sqi < 0.5) {
    return {
      text: 'Please try to hold steady, I am seeing some movement.',
      intent: 'guide',
      interrupt: false,
    };
  }
  if (sqi >= 0.7) {
    return {
      text: 'Good signal quality. Keep holding steady.',
      intent: 'guide',
      interrupt: false,
    };
  }
  return null;
}

// ── Safety fallback ────────────────────────────────────────────────

const SAFETY_FALLBACK: VoiceOutput = {
  text: "I'm not fully confident in this scan result. Let's try again for better accuracy.",
  intent: 'warn',
  interrupt: true,
};

const ADJUSTED_CAVEAT: VoiceOutput = {
  text: 'Some readings had reduced confidence, so I have adjusted the interpretation accordingly. Please consider a follow-up scan for more certainty.',
  intent: 'warn',
  interrupt: false,
};

// ── Main generation function ───────────────────────────────────────

export function generateNextUtterance(state: SessionState): VoiceOutput {
  // 1. SCANNING step: only SQI-based guidance
  if (state.step === 'SPECTRASENSE_SCAN') {
    const guidance = getScanGuidance(state.signalQuality);
    if (guidance) return guidance;
    return { text: '', intent: 'guide', interrupt: false };
  }

  // 2. RESULTS step: full multi-module narrative
  if (state.step === 'RESULTS_INSIGHTS' || state.step === 'CLINICAL_OVERSIGHT') {
    // Safety gate: reject → fallback
    if (state.validation?.status === 'rejected') {
      return SAFETY_FALLBACK;
    }

    const parts: string[] = [];

    // CPHI summary (lead sentence)
    if (state.cphi?.band) {
      parts.push(CPHI_VOICE[state.cphi.band] || '');
    }

    // Signal drivers from AcuVital
    const drivers = getSignalDrivers(state.acuvital);
    if (drivers.length > 0) {
      parts.push(drivers[0]); // Keep it to 1 driver max for brevity
    }

    // PhysioTrace trajectory
    if (state.physioTrace?.trend) {
      parts.push(PHYSIOTRACE_VOICE[state.physioTrace.trend] || '');
    }

    // AcuRhythm insight
    if (state.acuRhythm?.afibRisk) {
      parts.push(ACURHYTHM_VOICE[state.acuRhythm.afibRisk] || '');
    }

    // Adjusted caveat
    if (state.validation?.status === 'adjusted') {
      return {
        text: parts.filter(Boolean).join(' ') + ' ' + ADJUSTED_CAVEAT.text,
        intent: 'warn',
        interrupt: false,
      };
    }

    const narrative = parts.filter(Boolean).join(' ');
    if (narrative) {
      return { text: narrative, intent: 'explain', interrupt: false };
    }

    return {
      text: 'Your scan is complete. The results are displayed on screen.',
      intent: 'explain',
      interrupt: false,
    };
  }

  // 3. All other steps: return empty (delegate to voiceScripts.ts)
  return { text: '', intent: 'guide', interrupt: false };
}
