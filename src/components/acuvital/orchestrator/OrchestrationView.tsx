/**
 * OrchestrationView — Main switch component for the Scan Agent orchestration flow.
 * Renders the current step and progress indicator.
 * Shows info banner (not blocking error) when in browser TTS fallback mode.
 * Triggers voice prompts on state transitions via promptForState().
 * Passes profile-driven country to VoicePreferencesStep.
 */

import React, { useEffect, useRef } from 'react';
import { useOrchestrationAgent } from '@/hooks/acuvital/useOrchestrationAgent';
import { useRealtimeVoice } from '@/hooks/acuvital/useRealtimeVoice';
import { useCaregiverOnboarding } from '@/hooks/acuvital/useCaregiverOnboarding';
import { useRegional } from '@/contexts/RegionalContext';
import { ModeSelectionStep } from './ModeSelectionStep';
import { RoleDetectionStep } from './RoleDetectionStep';
import { CaregiverOnboardingStep } from './CaregiverOnboardingStep';
import { VoicePreferencesStep } from './VoicePreferencesStep';
import { ProfileCaptureStep } from './ProfileCaptureStep';
import { PrescreeningStep } from './PrescreeningStep';
import { SpectraSenseScanStep } from './SpectraSenseScanStep';
import { CalibrationStep } from './CalibrationStep';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { Mic, MessageSquare, RotateCcw, Activity, Volume2, Info } from 'lucide-react';
import { VoiceIntensityControl } from '@/components/acuvital/ui/VoiceIntensityControl';

interface OrchestrationViewProps {
  userId?: string;
}

const STATE_LABELS: Record<string, string> = {
  MODE_SELECTION: 'Mode Selection',
  ROLE_DETECTION: 'Role Detection',
  CAREGIVER_ONBOARDING: 'Caregiver Onboarding',
  VOICE_PREFERENCES: 'Voice Preferences',
  PROFILE_CAPTURE: 'Profile Capture',
  HEALTH_PRESCREENING: 'Health Prescreening',
  CALIBRATION: 'Calibration',
  SPECTRASENSE_SCAN: 'SpectraSense Scan',
  CLINICAL_OVERSIGHT: 'Clinical Oversight',
  RESULTS_INSIGHTS: 'Results & Insights',
};

const PRE_VOICE_STATES = new Set(['MODE_SELECTION', 'ROLE_DETECTION', 'CAREGIVER_ONBOARDING', 'VOICE_PREFERENCES']);

export function OrchestrationView({ userId }: OrchestrationViewProps) {
  const orchestrator = useOrchestrationAgent();
  const voice = useRealtimeVoice();
  const caregiver = useCaregiverOnboarding();
  const regional = useRegional();
  const prevStateRef = useRef<string | null>(null);

  const progressPercent = ((orchestrator.currentStepIndex + 1) / orchestrator.totalSteps) * 100;

  // Trigger voice prompts when orchestration state changes (post-voice-connect states only)
  useEffect(() => {
    const currentState = orchestrator.currentState;
    if (
      voice.isConnected &&
      currentState !== prevStateRef.current &&
      !PRE_VOICE_STATES.has(currentState)
    ) {
      voice.promptForState(currentState as any, orchestrator.sessionRole);
    }
    prevStateRef.current = currentState;
  }, [orchestrator.currentState, voice.isConnected]);

  const handleReset = () => {
    voice.disconnect();
    orchestrator.reset();
  };

  const handleRoleSelect = async (role: 'patient' | 'caregiver') => {
    if (role === 'caregiver' && userId) {
      const alreadyOnboarded = await caregiver.checkOnboardingStatus(userId);
      orchestrator.selectRole('caregiver', alreadyOnboarded);
    } else {
      orchestrator.selectRole(role === 'patient' ? 'patient' : 'caregiver');
    }
  };

  const handleCaregiverComplete = async (data: Parameters<typeof orchestrator.confirmCaregiverOnboarding>[0]) => {
    if (userId) {
      const saved = await caregiver.saveOnboarding(userId, data);
      if (saved) orchestrator.confirmCaregiverOnboarding(data);
    } else {
      orchestrator.confirmCaregiverOnboarding(data);
    }
  };

  const renderStep = () => {
    switch (orchestrator.currentState) {
      case 'MODE_SELECTION':
        return <ModeSelectionStep onSelectMode={orchestrator.selectMode} />;

      case 'ROLE_DETECTION':
        return (
          <RoleDetectionStep
            onSelectRole={handleRoleSelect}
            onBack={orchestrator.goBack}
          />
        );

      case 'CAREGIVER_ONBOARDING':
        return (
          <CaregiverOnboardingStep
            onComplete={handleCaregiverComplete}
            onBack={orchestrator.goBack}
            saving={caregiver.loading}
          />
        );

      case 'VOICE_PREFERENCES':
        return (
          <VoicePreferencesStep
            onConfirm={(gender, language) => {
              orchestrator.confirmVoicePreferences(gender, language);
              voice.connect(gender, language, orchestrator.sessionRole);
            }}
            onBack={orchestrator.goBack}
            userCountry={regional.country}
          />
        );

      case 'PROFILE_CAPTURE':
        return (
          <ProfileCaptureStep
            interactionMode={orchestrator.interactionMode!}
            voiceState={voice}
            onConfirm={orchestrator.confirmProfile}
            onBack={orchestrator.goBack}
          />
        );

      case 'HEALTH_PRESCREENING':
        return (
          <PrescreeningStep
            interactionMode={orchestrator.interactionMode!}
            voiceState={voice}
            onConfirm={orchestrator.confirmPrescreening}
            onBack={orchestrator.goBack}
          />
        );

      case 'CALIBRATION':
        return (
          <CalibrationStep
            interactionMode={orchestrator.interactionMode!}
            voiceState={voice}
            onConfirm={orchestrator.confirmCalibration}
            onBack={orchestrator.goBack}
          />
        );

      case 'SPECTRASENSE_SCAN':
        return (
          <SpectraSenseScanStep
            userId={userId}
            interactionMode={orchestrator.interactionMode!}
            voiceState={voice}
            onConfirm={orchestrator.confirmScan}
            onBack={orchestrator.goBack}
          />
        );

      case 'CLINICAL_OVERSIGHT':
      case 'RESULTS_INSIGHTS':
        return (
          <Card className="border-accent/30">
            <CardContent className="py-12 text-center">
              <Activity className="h-12 w-12 text-accent mx-auto mb-4" />
              <p className="text-lg font-semibold text-foreground">
                {STATE_LABELS[orchestrator.currentState]}
              </p>
              <p className="text-sm text-muted-foreground mt-2">
                This step will be connected to the existing {STATE_LABELS[orchestrator.currentState]} module.
              </p>
              {orchestrator.currentState === 'CLINICAL_OVERSIGHT' && (
                <Button onClick={orchestrator.confirmOversight} className="mt-4">
                  Proceed to Results
                </Button>
              )}
            </CardContent>
          </Card>
        );

      default:
        return null;
    }
  };

  return (
    <div className="space-y-4">
      {/* Progress Header */}
      <Card className="border-accent/30 bg-muted/20">
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <CardTitle className="text-lg text-foreground">
                Scan Agent
              </CardTitle>
              {orchestrator.interactionMode && (
                <Badge
                  variant="outline"
                  className="flex items-center gap-1 border-accent text-foreground"
                >
                  {orchestrator.interactionMode === 'voice' ? (
                    <><Mic className="h-3 w-3" /> Voice</>
                  ) : (
                    <><MessageSquare className="h-3 w-3" /> Text</>
                  )}
                </Badge>
              )}
              {orchestrator.sessionRole === 'caregiver' && orchestrator.caregiverOnboarded && (
                <Badge variant="outline" className="text-foreground border-blue-500">
                  🟦 Onboarded
                </Badge>
              )}
              {orchestrator.sessionRole === 'caregiver' && (
                <Badge variant="outline" className="text-foreground border-yellow-500">
                  🟨 Assisted
                </Badge>
              )}
              {voice.isConnected && !voice.isFallbackMode && (
                <Badge className="bg-emerald-600 text-primary-foreground text-xs">Live</Badge>
              )}
              {voice.isFallbackMode && (
                <Badge variant="outline" className="flex items-center gap-1 border-amber-500 text-amber-600 text-xs">
                  <Volume2 className="h-3 w-3" /> Browser Voice
                </Badge>
              )}
              {orchestrator.interactionMode === 'voice' && (
                <VoiceIntensityControl
                  intensity={orchestrator.voiceIntensity}
                  onIntensityChange={orchestrator.setVoiceIntensity}
                />
              )}
            </div>
            <Button
              variant="ghost"
              size="sm"
              onClick={handleReset}
              className="text-muted-foreground hover:text-foreground"
            >
              <RotateCcw className="h-4 w-4 mr-1" />
              Reset
            </Button>
          </div>

          <div className="mt-3 space-y-1">
            <div className="flex justify-between text-xs text-muted-foreground">
              <span>Step {orchestrator.currentStepIndex + 1} of {orchestrator.totalSteps}</span>
              <span>{STATE_LABELS[orchestrator.currentState]}</span>
            </div>
            <Progress value={progressPercent} className="h-2" />
          </div>
        </CardHeader>
      </Card>

      {/* Fallback Mode Info Banner — NOT blocking */}
      {voice.isFallbackMode && (
        <Card className="border-amber-500/30 bg-amber-50/10">
          <CardContent className="py-3 flex items-center gap-2 text-sm text-amber-700 dark:text-amber-400">
            <Info className="h-4 w-4 shrink-0" />
            <span>Using browser voice — the assistant will speak prompts aloud. Use on-screen controls to respond.</span>
          </CardContent>
        </Card>
      )}

      {/* Voice Error Banner — only show non-fallback errors */}
      {voice.error && !voice.isFallbackMode && (
        <Card className="border-destructive/50 bg-destructive/5">
          <CardContent className="py-3 text-sm text-destructive">
            Voice connection error: {voice.error}
          </CardContent>
        </Card>
      )}

      {/* Current Step */}
      {renderStep()}
    </div>
  );
}
