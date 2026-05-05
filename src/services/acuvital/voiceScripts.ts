/**
 * voiceScripts.ts — State-aware, role-specific voice scripts for AcuVital One Scan Agent.
 * Organized by SessionRole × OrchestrationState × Variant.
 * Each entry includes i18nKey for future multilingual TTS routing.
 */

import type { OrchestrationState, SessionRole } from '@/hooks/acuvital/useOrchestrationAgent';

export interface VoiceScriptEntry {
  text: string;
  i18nKey?: string;
}

export interface VoiceScript {
  entry?: VoiceScriptEntry;
  guidance?: VoiceScriptEntry;
  reassurance?: VoiceScriptEntry;
  error?: VoiceScriptEntry;
  success?: VoiceScriptEntry;
}

type ScriptMap = Partial<Record<OrchestrationState, VoiceScript>>;

// ─── PATIENT SCRIPTS ────────────────────────────────────
const PATIENT_SCRIPTS: ScriptMap = {
  MODE_SELECTION: {
    entry: { text: "Hello. I'll quickly check if everything is ready so we can proceed safely.", i18nKey: 'voice.patient.mode_selection.entry' },
  },
  ROLE_DETECTION: {
    entry: { text: "Let me know — are you scanning for yourself, or helping someone else today?", i18nKey: 'voice.patient.role_detection.entry' },
  },
  PROFILE_CAPTURE: {
    entry: { text: "Before we begin, I need to know a little about you. This will only take a few minutes, and you can stop anytime.", i18nKey: 'voice.patient.profile_capture.entry' },
    guidance: { text: "Please answer each question as accurately as you can.", i18nKey: 'voice.patient.profile_capture.guidance' },
  },
  HEALTH_PRESCREENING: {
    entry: { text: "A few quick questions about your current state to ensure accurate results.", i18nKey: 'voice.patient.health_prescreening.entry' },
  },
  CALIBRATION: {
    entry: { text: "Let's begin calibration. Please sit comfortably and look at your screen.", i18nKey: 'voice.patient.calibration.entry' },
    guidance: { text: "Make sure the room is well lit, and your face is clearly visible.", i18nKey: 'voice.patient.calibration.guidance' },
    reassurance: { text: "I'm having trouble seeing clearly. Please move a little closer and hold still.", i18nKey: 'voice.patient.calibration.reassurance' },
    success: { text: "Great. Calibration is complete. You're now ready for a scan.", i18nKey: 'voice.patient.calibration.success' },
  },
  SPECTRASENSE_SCAN: {
    entry: { text: "We're starting the scan now. Please stay still and breathe normally.", i18nKey: 'voice.patient.spectrasense_scan.entry' },
    reassurance: { text: "I'm going to pause for a moment. This will help improve accuracy.", i18nKey: 'voice.patient.spectrasense_scan.reassurance' },
  },
  CLINICAL_OVERSIGHT: {
    entry: { text: "Your scan data is being reviewed for clinical quality.", i18nKey: 'voice.patient.clinical_oversight.entry' },
  },
  RESULTS_INSIGHTS: {
    entry: { text: "Your scan is complete. Your results are ready and will be shown next.", i18nKey: 'voice.patient.results_insights.entry' },
    guidance: { text: "If you'd like, we can review trends or repeat the scan later.", i18nKey: 'voice.patient.results_insights.guidance' },
  },
  VOICE_PREFERENCES: {
    entry: { text: "Let's set up your voice preferences so I can assist you more naturally.", i18nKey: 'voice.patient.voice_preferences.entry' },
  },
};

// ─── SENIOR SCRIPTS ─────────────────────────────────────
const SENIOR_SCRIPTS: ScriptMap = {
  MODE_SELECTION: {
    entry: { text: "Hello. I'm here to help you step by step. There's no hurry, and we can pause anytime.", i18nKey: 'voice.senior.mode_selection.entry' },
  },
  ROLE_DETECTION: {
    entry: { text: "Are you doing this yourself, or is someone helping you today?", i18nKey: 'voice.senior.role_detection.entry' },
  },
  PROFILE_CAPTURE: {
    entry: { text: "I'll ask a few simple questions so I can assist you better.", i18nKey: 'voice.senior.profile_capture.entry' },
    guidance: { text: "If anything feels confusing, just say 'pause'.", i18nKey: 'voice.senior.profile_capture.guidance' },
  },
  HEALTH_PRESCREENING: {
    entry: { text: "Just a few simple questions about how you're feeling right now.", i18nKey: 'voice.senior.health_prescreening.entry' },
  },
  CALIBRATION: {
    entry: { text: "Please sit comfortably. Take your time. When you're ready, look gently at the screen.", i18nKey: 'voice.senior.calibration.entry' },
    reassurance: { text: "You're doing well. If you feel tired, we can stop and continue later.", i18nKey: 'voice.senior.calibration.reassurance' },
    success: { text: "Wonderful. That's all done. You're ready for the scan.", i18nKey: 'voice.senior.calibration.success' },
  },
  SPECTRASENSE_SCAN: {
    entry: { text: "We'll begin now. Just relax and stay still for a short moment.", i18nKey: 'voice.senior.spectrasense_scan.entry' },
    reassurance: { text: "If you feel uncomfortable at any point, we will stop immediately.", i18nKey: 'voice.senior.spectrasense_scan.reassurance' },
  },
  RESULTS_INSIGHTS: {
    entry: { text: "We're done. I'll show you what this means in simple terms next.", i18nKey: 'voice.senior.results_insights.entry' },
    success: { text: "Thank you. You did very well today.", i18nKey: 'voice.senior.results_insights.success' },
  },
  VOICE_PREFERENCES: {
    entry: { text: "Let me set things up so I sound just right for you.", i18nKey: 'voice.senior.voice_preferences.entry' },
  },
};

// ─── CAREGIVER SCRIPTS ──────────────────────────────────
const CAREGIVER_SCRIPTS: ScriptMap = {
  MODE_SELECTION: {
    entry: { text: "Thank you for helping today. I'll guide both of you step by step.", i18nKey: 'voice.caregiver.mode_selection.entry' },
  },
  ROLE_DETECTION: {
    entry: { text: "I see you're assisting someone. Let me make sure everything is set up safely.", i18nKey: 'voice.caregiver.role_detection.entry' },
  },
  CAREGIVER_ONBOARDING: {
    entry: { text: "Before assisting, I need to confirm a few things to keep this safe.", i18nKey: 'voice.caregiver.caregiver_onboarding.entry' },
    guidance: { text: "You are not expected to interpret medical results.", i18nKey: 'voice.caregiver.caregiver_onboarding.guidance' },
  },
  PROFILE_CAPTURE: {
    entry: { text: "I'll need some information about the patient. Please help them answer if needed.", i18nKey: 'voice.caregiver.profile_capture.entry' },
  },
  HEALTH_PRESCREENING: {
    entry: { text: "A few questions about the patient's current state.", i18nKey: 'voice.caregiver.health_prescreening.entry' },
    guidance: { text: "Has the patient agreed that you can assist right now?", i18nKey: 'voice.caregiver.health_prescreening.guidance' },
  },
  CALIBRATION: {
    entry: { text: "Please help position the device so the patient's face is clearly visible.", i18nKey: 'voice.caregiver.calibration.entry' },
    guidance: { text: "Once positioned, please step slightly aside.", i18nKey: 'voice.caregiver.calibration.guidance' },
    reassurance: { text: "If the patient looks uncomfortable or asks to stop, please stop immediately.", i18nKey: 'voice.caregiver.calibration.reassurance' },
  },
  SPECTRASENSE_SCAN: {
    entry: { text: "You may remind the patient to stay still and relaxed. No other action is needed.", i18nKey: 'voice.caregiver.spectrasense_scan.entry' },
    reassurance: { text: "I'm pausing the scan to improve accuracy. Please help the patient get comfortable again.", i18nKey: 'voice.caregiver.spectrasense_scan.reassurance' },
  },
  RESULTS_INSIGHTS: {
    entry: { text: "The results will be shown to the patient. You will only see information the patient has chosen to share.", i18nKey: 'voice.caregiver.results_insights.entry' },
    success: { text: "Thank you for your assistance. Your support helps make this process smoother and safer.", i18nKey: 'voice.caregiver.results_insights.success' },
  },
  VOICE_PREFERENCES: {
    entry: { text: "Let's set up voice preferences for this session.", i18nKey: 'voice.caregiver.voice_preferences.entry' },
  },
};

// ─── EXPORTS ────────────────────────────────────────────

export const VOICE_SCRIPTS: Record<string, ScriptMap> = {
  patient: PATIENT_SCRIPTS,
  senior: SENIOR_SCRIPTS,
  caregiver: CAREGIVER_SCRIPTS,
};

export const UNIVERSAL_SAFETY_PHRASES: string[] = [
  'This is not a medical diagnosis.',
  'You can stop at any time.',
  'Your comfort comes first.',
  'We can try again later.',
  'Only calibrated scans produce clinical results.',
];

/**
 * Get the appropriate script for a given role, state, and variant.
 */
export function getVoiceScript(
  role: SessionRole,
  state: OrchestrationState,
  variant: keyof VoiceScript = 'entry'
): string | null {
  const roleKey = role ?? 'patient';
  const scripts = VOICE_SCRIPTS[roleKey];
  if (!scripts) return null;
  const stateScript = scripts[state];
  if (!stateScript) return null;
  return stateScript[variant]?.text ?? null;
}
