/**
 * VoiceOrchestrator — Tick-based voice delivery orchestrator.
 * Calls GenerativeVoiceAgent, gates through VoiceIntensityService,
 * and routes to TTS or UI text output.
 */

import { generateNextUtterance, type SessionState, type VoiceOutput } from './GenerativeVoiceAgent';
import { shouldSpeak, type VoiceIntensity } from './VoiceIntensityService';
import { speakWithBrowserTTS, stopBrowserTTS } from '@/utils/browserTTS';

export interface VoiceOrchestratorCallbacks {
  /** Called with text that should be displayed in the UI (when not spoken or always) */
  onTextDisplay: (text: string) => void;
  /** Language for TTS */
  language?: string;
  /** Gender for TTS voice selection */
  gender?: 'male' | 'female' | null;
  /** Speaking rate adjustment */
  rate?: number;
}

/**
 * Process a voice tick: generate utterance, apply intensity gate, deliver.
 * Returns the generated VoiceOutput for caller reference.
 */
export function tick(
  state: SessionState,
  intensity: VoiceIntensity,
  callbacks: VoiceOrchestratorCallbacks
): VoiceOutput {
  const output = generateNextUtterance(state);

  if (!output.text) return output;

  // Always emit text for UI display
  callbacks.onTextDisplay(output.text);

  // Intensity gate
  if (shouldSpeak(output.intent, intensity)) {
    speakWithBrowserTTS(output.text, {
      lang: callbacks.language || state.userProfile.language || 'en',
      gender: callbacks.gender,
      rate: callbacks.rate ?? 0.9,
    });
  }

  return output;
}

/**
 * Immediately stop any active speech output.
 */
export function stopSpeech(): void {
  stopBrowserTTS();
}
