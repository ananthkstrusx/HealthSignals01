/**
 * useHealthLensVoice — Voice guidance hook for HealthLens.
 * Wraps browserTTS with VoiceIntensity gating. Deterministic scripts only.
 */

import { useState, useCallback, useRef, useEffect } from 'react';
import { speakWithBrowserTTS, stopBrowserTTS } from '@/utils/browserTTS';
import { loadIntensity, saveIntensity } from '@/services/acuvital/voice/VoiceIntensityService';
import type { VoiceIntensity } from '@/services/acuvital/voice/VoiceIntensityService';
import { getHealthLensScript, type HealthLensStep, type ScriptVariant } from '@/services/healthlens/healthLensVoiceScripts';
import { useProfile } from '@/contexts/ProfileContext';

export interface HealthLensVoice {
  intensity: VoiceIntensity;
  setIntensity: (v: VoiceIntensity) => void;
  currentText: string | null;
  speakStep: (step: HealthLensStep, variant?: ScriptVariant) => void;
  stopSpeech: () => void;
}

export function useHealthLensVoice(): HealthLensVoice {
  const [intensity, setIntensityState] = useState<VoiceIntensity>('off');
  const [currentText, setCurrentText] = useState<string | null>(null);
  const { profileData } = useProfile();
  const speakingRef = useRef(false);

  const setIntensity = useCallback((v: VoiceIntensity) => {
    setIntensityState(v);
    saveIntensity(v);
    if (v === 'off') {
      stopBrowserTTS();
    }
  }, []);

  const speakStep = useCallback((step: HealthLensStep, variant: ScriptVariant = 'entry') => {
    const text = getHealthLensScript(step, variant);
    if (!text) return;

    // Always show text regardless of intensity
    setCurrentText(text);

    // Gate speech by intensity
    // Full: speak all variants; Minimal: speak only entry; Off: no speech
    const shouldSpeak = intensity === 'full' || (intensity === 'minimal' && variant === 'entry');
    if (!shouldSpeak) return;

    // Cancel any ongoing speech
    stopBrowserTTS();
    speakingRef.current = true;

    const lang = profileData?.preferred_language || 'en';
    const gender = profileData?.gender === 'male' ? 'male' : profileData?.gender === 'female' ? 'female' : undefined;

    speakWithBrowserTTS(text, { lang, gender: gender || null, rate: 0.9 }).finally(() => {
      speakingRef.current = false;
    });
  }, [intensity, profileData?.preferred_language, profileData?.gender]);

  const stopSpeech = useCallback(() => {
    stopBrowserTTS();
    speakingRef.current = false;
  }, []);

  // Stop speech on unmount
  useEffect(() => {
    return () => { stopBrowserTTS(); };
  }, []);

  return { intensity, setIntensity, currentText, speakStep, stopSpeech };
}
