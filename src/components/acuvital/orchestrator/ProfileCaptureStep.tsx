/**
 * ProfileCaptureStep — Collect user profile data for scan context.
 */

import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { ArrowLeft, Check, Mic } from 'lucide-react';
import { cn } from '@/lib/utils';
import type { ProfileData } from '@/hooks/acuvital/useOrchestrationAgent';
import type { RealtimeVoiceState } from '@/hooks/acuvital/useRealtimeVoice';

interface ProfileCaptureStepProps {
  interactionMode: 'voice' | 'text';
  voiceState: RealtimeVoiceState & { sendTextMessage: (text: string) => void };
  onConfirm: (data: ProfileData) => void;
  onBack: () => void;
}

const AGE_RANGES = ['18-25', '26-35', '36-45', '46-55', '56-65', '66-75', '75+'];
const SEX_OPTIONS = ['Male', 'Female', 'Other'];
const HEIGHT_RANGES = ['< 150 cm', '150-160 cm', '161-170 cm', '171-180 cm', '181-190 cm', '> 190 cm'];
const WEIGHT_RANGES = ['< 50 kg', '50-60 kg', '61-70 kg', '71-80 kg', '81-90 kg', '91-100 kg', '> 100 kg'];

export function ProfileCaptureStep({ interactionMode, voiceState, onConfirm, onBack }: ProfileCaptureStepProps) {
  const [profile, setProfile] = useState<ProfileData>({});

  const canContinue = profile.ageRange && profile.sexAtBirth && profile.heightRange && profile.weightRange;

  // In voice mode, prompt the agent to ask questions
  React.useEffect(() => {
    if (interactionMode === 'voice' && voiceState.isConnected) {
      voiceState.sendTextMessage(
        'The user is now at the Profile Capture step. Ask them for their age range, sex at birth, approximate height, and approximate weight. Ask one question at a time. Start with age range.'
      );
    }
  }, [interactionMode, voiceState.isConnected]);

  return (
    <Card className="border-united-gold/30">
      <CardHeader>
        <div className="flex items-center gap-2">
          <Button variant="ghost" size="sm" onClick={onBack} className="p-1">
            <ArrowLeft className="h-4 w-4" />
          </Button>
          <div>
            <CardTitle className="text-lg text-united-navy dark:text-white">
              Profile Capture
            </CardTitle>
            <CardDescription>
              {interactionMode === 'voice'
                ? 'Answer the voice agent or fill in below'
                : 'Provide your basic health profile'}
            </CardDescription>
          </div>
        </div>
        {interactionMode === 'voice' && voiceState.isConnected && (
          <div className="flex items-center gap-2 mt-2">
            <div className={cn(
              "w-2 h-2 rounded-full",
              voiceState.isSpeaking ? "bg-green-500 animate-pulse" : "bg-green-500"
            )} />
            <span className="text-xs text-muted-foreground">
              {voiceState.isSpeaking ? 'Listening...' : 'Voice agent connected'}
            </span>
          </div>
        )}
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Voice transcript display */}
        {interactionMode === 'voice' && voiceState.transcript && (
          <div className="p-3 bg-united-blue-muted/20 rounded-lg border border-united-gold/20">
            <div className="flex items-center gap-2 mb-1">
              <Mic className="h-3 w-3 text-united-gold" />
              <span className="text-xs font-medium text-united-navy dark:text-white">Agent</span>
            </div>
            <p className="text-sm text-muted-foreground">{voiceState.transcript}</p>
          </div>
        )}

        {/* Form Fields */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-2">
            <label className="text-sm font-medium text-united-navy dark:text-white">Age Range *</label>
            <Select value={profile.ageRange} onValueChange={(v) => setProfile(p => ({ ...p, ageRange: v }))}>
              <SelectTrigger className="border-united-blue-light">
                <SelectValue placeholder="Select age range" />
              </SelectTrigger>
              <SelectContent>
                {AGE_RANGES.map(r => <SelectItem key={r} value={r}>{r}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <label className="text-sm font-medium text-united-navy dark:text-white">Sex at Birth *</label>
            <Select value={profile.sexAtBirth} onValueChange={(v) => setProfile(p => ({ ...p, sexAtBirth: v }))}>
              <SelectTrigger className="border-united-blue-light">
                <SelectValue placeholder="Select" />
              </SelectTrigger>
              <SelectContent>
                {SEX_OPTIONS.map(s => <SelectItem key={s} value={s}>{s}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <label className="text-sm font-medium text-united-navy dark:text-white">Height Range *</label>
            <Select value={profile.heightRange} onValueChange={(v) => setProfile(p => ({ ...p, heightRange: v }))}>
              <SelectTrigger className="border-united-blue-light">
                <SelectValue placeholder="Select height" />
              </SelectTrigger>
              <SelectContent>
                {HEIGHT_RANGES.map(h => <SelectItem key={h} value={h}>{h}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <label className="text-sm font-medium text-united-navy dark:text-white">Weight Range *</label>
            <Select value={profile.weightRange} onValueChange={(v) => setProfile(p => ({ ...p, weightRange: v }))}>
              <SelectTrigger className="border-united-blue-light">
                <SelectValue placeholder="Select weight" />
              </SelectTrigger>
              <SelectContent>
                {WEIGHT_RANGES.map(w => <SelectItem key={w} value={w}>{w}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
        </div>

        <Button
          onClick={() => canContinue && onConfirm(profile)}
          disabled={!canContinue}
          className="w-full bg-united-navy hover:bg-united-navy/90 text-white"
          size="lg"
        >
          <Check className="h-4 w-4 mr-2" />
          Continue
        </Button>
      </CardContent>
    </Card>
  );
}
