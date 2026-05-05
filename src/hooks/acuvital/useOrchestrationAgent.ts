/**
 * useOrchestrationAgent — 10-state sequential state machine for AcuVital One Scan Agent.
 * Controls the full scan journey from mode selection through results.
 * Includes ROLE_DETECTION and CAREGIVER_ONBOARDING gates.
 */

import { useState, useCallback } from 'react';
import type { VoiceIntensity } from '@/services/acuvital/voice/VoiceIntensityService';
import { loadIntensity, saveIntensity } from '@/services/acuvital/voice/VoiceIntensityService';

export type OrchestrationState =
  | 'MODE_SELECTION'
  | 'ROLE_DETECTION'
  | 'CAREGIVER_ONBOARDING'
  | 'VOICE_PREFERENCES'
  | 'PROFILE_CAPTURE'
  | 'HEALTH_PRESCREENING'
  | 'CALIBRATION'
  | 'SPECTRASENSE_SCAN'
  | 'CLINICAL_OVERSIGHT'
  | 'RESULTS_INSIGHTS';

export type InteractionMode = 'voice' | 'text' | null;
export type VoiceGender = 'male' | 'female' | null;
export type SessionRole = 'patient' | 'senior' | 'caregiver' | null;

export interface ProfileData {
  ageRange?: string;
  sexAtBirth?: string;
  heightRange?: string;
  weightRange?: string;
  conditions?: string[];
  medications?: string[];
}

export interface PrescreeningData {
  recentExercise?: boolean;
  caffeine?: boolean;
  illness?: boolean;
  restedPosture?: boolean;
}

export interface CaregiverOnboardingData {
  fullName: string;
  country?: string;
  region?: string;
  relationshipToPatient: string;
  facilityId?: string;
  caregiverFrequency?: string;
  careSetting?: string;
  involvementLevel?: string;
  comfortableInstructions: boolean;
  comfortablePositioning: boolean;
  comfortableStopping: boolean;
  safetyAcknowledged: boolean;
  consentBoundaryAcknowledged: boolean;
}

const STATE_ORDER: OrchestrationState[] = [
  'MODE_SELECTION',
  'ROLE_DETECTION',
  'CAREGIVER_ONBOARDING',
  'VOICE_PREFERENCES',
  'PROFILE_CAPTURE',
  'HEALTH_PRESCREENING',
  'CALIBRATION',
  'SPECTRASENSE_SCAN',
  'CLINICAL_OVERSIGHT',
  'RESULTS_INSIGHTS',
];

export function useOrchestrationAgent() {
  const [currentState, setCurrentState] = useState<OrchestrationState>('MODE_SELECTION');
  const [interactionMode, setInteractionMode] = useState<InteractionMode>(null);
  const [voiceGender, setVoiceGender] = useState<VoiceGender>(null);
  const [voiceLanguage, setVoiceLanguage] = useState<string | null>(null);
  const [profileData, setProfileData] = useState<ProfileData>({});
  const [prescreeningData, setPrescreeningData] = useState<PrescreeningData>({});
  const [calibrationScore, setCalibrationScore] = useState<number | null>(null);
  const [sessionRole, setSessionRole] = useState<SessionRole>(null);
  const [caregiverOnboarded, setCaregiverOnboarded] = useState(false);
  const [caregiverData, setCaregiverData] = useState<CaregiverOnboardingData | null>(null);
  const [voiceIntensity, setVoiceIntensityState] = useState<VoiceIntensity>(loadIntensity());
  const [lastGeneratedText, setLastGeneratedText] = useState<string>('');

  const setVoiceIntensity = useCallback((intensity: VoiceIntensity) => {
    setVoiceIntensityState(intensity);
    saveIntensity(intensity);
  }, []);

  const currentStepIndex = STATE_ORDER.indexOf(currentState);
  const totalSteps = STATE_ORDER.length;

  const selectMode = useCallback((mode: 'voice' | 'text') => {
    setInteractionMode(mode);
    if (mode === 'text') setVoiceIntensity('off');
    setCurrentState('ROLE_DETECTION');
  }, [setVoiceIntensity]);

  const selectRole = useCallback((role: SessionRole, alreadyOnboarded?: boolean) => {
    setSessionRole(role);
    if (role === 'caregiver' && !alreadyOnboarded) {
      setCaregiverOnboarded(false);
      setCurrentState('CAREGIVER_ONBOARDING');
    } else {
      if (role === 'caregiver') setCaregiverOnboarded(true);
      // Skip to VOICE_PREFERENCES or PROFILE_CAPTURE based on mode
      if (interactionMode === 'text') {
        setCurrentState('PROFILE_CAPTURE');
      } else {
        setCurrentState('VOICE_PREFERENCES');
      }
    }
  }, [interactionMode]);

  const confirmCaregiverOnboarding = useCallback((data: CaregiverOnboardingData) => {
    setCaregiverData(data);
    setCaregiverOnboarded(true);
    if (interactionMode === 'text') {
      setCurrentState('PROFILE_CAPTURE');
    } else {
      setCurrentState('VOICE_PREFERENCES');
    }
  }, [interactionMode]);

  const confirmVoicePreferences = useCallback((gender: VoiceGender, language: string) => {
    setVoiceGender(gender);
    setVoiceLanguage(language);
    setCurrentState('PROFILE_CAPTURE');
  }, []);

  const confirmProfile = useCallback((data: ProfileData) => {
    setProfileData(data);
    setCurrentState('HEALTH_PRESCREENING');
  }, []);

  const confirmPrescreening = useCallback((data: PrescreeningData) => {
    setPrescreeningData(data);
    setCurrentState('CALIBRATION');
  }, []);

  const confirmCalibration = useCallback((score: number) => {
    setCalibrationScore(score);
    setCurrentState('SPECTRASENSE_SCAN');
  }, []);

  const confirmScan = useCallback(() => {
    setCurrentState('CLINICAL_OVERSIGHT');
  }, []);

  const confirmOversight = useCallback(() => {
    setCurrentState('RESULTS_INSIGHTS');
  }, []);

  const goBack = useCallback(() => {
    const idx = STATE_ORDER.indexOf(currentState);
    if (idx <= 0) return;

    // Text mode skips VOICE_PREFERENCES
    if (currentState === 'PROFILE_CAPTURE' && interactionMode === 'text') {
      if (sessionRole === 'caregiver' && caregiverOnboarded) {
        // Back to role detection (caregiver already onboarded, skip onboarding)
        setCurrentState('ROLE_DETECTION');
      } else if (sessionRole === 'caregiver') {
        setCurrentState('CAREGIVER_ONBOARDING');
      } else {
        setCurrentState('ROLE_DETECTION');
      }
      return;
    }

    // Going back from VOICE_PREFERENCES
    if (currentState === 'VOICE_PREFERENCES') {
      if (sessionRole === 'caregiver' && !caregiverOnboarded) {
        setCurrentState('CAREGIVER_ONBOARDING');
      } else {
        setCurrentState('ROLE_DETECTION');
      }
      return;
    }

    // Going back from CAREGIVER_ONBOARDING
    if (currentState === 'CAREGIVER_ONBOARDING') {
      setCurrentState('ROLE_DETECTION');
      return;
    }

    // Going back from ROLE_DETECTION
    if (currentState === 'ROLE_DETECTION') {
      setCurrentState('MODE_SELECTION');
      return;
    }

    setCurrentState(STATE_ORDER[idx - 1]);
  }, [currentState, interactionMode, sessionRole, caregiverOnboarded]);

  const reset = useCallback(() => {
    setCurrentState('MODE_SELECTION');
    setInteractionMode(null);
    setVoiceGender(null);
    setVoiceLanguage(null);
    setProfileData({});
    setPrescreeningData({});
    setCalibrationScore(null);
    setSessionRole(null);
    setCaregiverOnboarded(false);
    setCaregiverData(null);
    setVoiceIntensity('full');
    setLastGeneratedText('');
  }, [setVoiceIntensity]);

  return {
    currentState,
    currentStepIndex,
    totalSteps,
    interactionMode,
    voiceGender,
    voiceLanguage,
    profileData,
    prescreeningData,
    calibrationScore,
    sessionRole,
    caregiverOnboarded,
    caregiverData,
    selectMode,
    selectRole,
    confirmCaregiverOnboarding,
    confirmVoicePreferences,
    confirmProfile,
    confirmPrescreening,
    confirmCalibration,
    confirmScan,
    confirmOversight,
    goBack,
    reset,
    voiceIntensity,
    setVoiceIntensity,
    lastGeneratedText,
    setLastGeneratedText,
  };
}
