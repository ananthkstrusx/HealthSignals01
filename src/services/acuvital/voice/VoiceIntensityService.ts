/**
 * VoiceIntensityService — 3-tier voice intensity gate.
 * Full: all intents spoken. Minimal: only explain+warn spoken. Off: nothing spoken.
 * Persists user preference to localStorage.
 */

import type { VoiceIntent } from './GenerativeVoiceAgent';

export type VoiceIntensity = 'full' | 'minimal' | 'off';

const STORAGE_KEY = 'acuvital_voice_intensity';

// Intent → should speak matrix
const SPEAK_MATRIX: Record<VoiceIntensity, Set<VoiceIntent>> = {
  full: new Set(['guide', 'explain', 'warn']),
  minimal: new Set(['explain', 'warn']),
  off: new Set(),
};

export function shouldSpeak(intent: VoiceIntent, intensity: VoiceIntensity): boolean {
  return SPEAK_MATRIX[intensity].has(intent);
}

export function loadIntensity(): VoiceIntensity {
  if (typeof window === 'undefined') return 'full';
  const stored = localStorage.getItem(STORAGE_KEY);
  if (stored === 'full' || stored === 'minimal' || stored === 'off') return stored;
  return 'full';
}

export function saveIntensity(intensity: VoiceIntensity): void {
  if (typeof window === 'undefined') return;
  localStorage.setItem(STORAGE_KEY, intensity);
}
