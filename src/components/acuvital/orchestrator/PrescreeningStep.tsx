/**
 * PrescreeningStep — Per-scan health prescreening questions.
 */

import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { ArrowLeft, Check, Mic, AlertTriangle } from 'lucide-react';
import { cn } from '@/lib/utils';
import type { PrescreeningData } from '@/hooks/acuvital/useOrchestrationAgent';
import type { RealtimeVoiceState } from '@/hooks/acuvital/useRealtimeVoice';

interface PrescreeningStepProps {
  interactionMode: 'voice' | 'text';
  voiceState: RealtimeVoiceState & { sendTextMessage: (text: string) => void };
  onConfirm: (data: PrescreeningData) => void;
  onBack: () => void;
}

interface ToggleQuestionProps {
  question: string;
  value: boolean | undefined;
  onChange: (val: boolean) => void;
  warningIf?: boolean;
  warningText?: string;
}

function ToggleQuestion({ question, value, onChange, warningIf, warningText }: ToggleQuestionProps) {
  return (
    <div className="space-y-2">
      <p className="text-sm font-medium text-united-navy dark:text-white">{question}</p>
      <div className="flex gap-2">
        <button
          onClick={() => onChange(true)}
          className={cn(
            "flex-1 py-2.5 rounded-lg border-2 text-sm font-medium transition-all touch-manipulation",
            value === true
              ? "bg-united-navy text-white border-united-gold"
              : "bg-white dark:bg-card border-united-blue-light hover:border-united-gold text-united-navy dark:text-white"
          )}
        >
          Yes
        </button>
        <button
          onClick={() => onChange(false)}
          className={cn(
            "flex-1 py-2.5 rounded-lg border-2 text-sm font-medium transition-all touch-manipulation",
            value === false
              ? "bg-united-navy text-white border-united-gold"
              : "bg-white dark:bg-card border-united-blue-light hover:border-united-gold text-united-navy dark:text-white"
          )}
        >
          No
        </button>
      </div>
      {warningIf && value === true && warningText && (
        <div className="flex items-center gap-2 p-2 bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800 rounded-md">
          <AlertTriangle className="h-4 w-4 text-amber-600 flex-shrink-0" />
          <p className="text-xs text-amber-700 dark:text-amber-300">{warningText}</p>
        </div>
      )}
    </div>
  );
}

export function PrescreeningStep({ interactionMode, voiceState, onConfirm, onBack }: PrescreeningStepProps) {
  const [data, setData] = useState<PrescreeningData>({});

  const allAnswered = data.recentExercise !== undefined &&
    data.caffeine !== undefined &&
    data.illness !== undefined &&
    data.restedPosture !== undefined;

  // Risk conditions that suggest delaying scan
  const hasRiskCondition = data.recentExercise === true || data.illness === true;

  React.useEffect(() => {
    if (interactionMode === 'voice' && voiceState.isConnected) {
      voiceState.sendTextMessage(
        'The user is now at Health Prescreening. Ask these questions one at a time: 1) Have you exercised in the last 30 minutes? 2) Have you consumed caffeine or nicotine in the last hour? 3) Are you currently feeling unwell or have a fever? 4) Are you sitting in a relaxed, rested posture?'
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
              Health Prescreening
            </CardTitle>
            <CardDescription>
              {interactionMode === 'voice'
                ? 'Answer the voice agent or tap below'
                : 'Quick check before your scan'}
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
      <CardContent className="space-y-5">
        {interactionMode === 'voice' && voiceState.transcript && (
          <div className="p-3 bg-united-blue-muted/20 rounded-lg border border-united-gold/20">
            <div className="flex items-center gap-2 mb-1">
              <Mic className="h-3 w-3 text-united-gold" />
              <span className="text-xs font-medium text-united-navy dark:text-white">Agent</span>
            </div>
            <p className="text-sm text-muted-foreground">{voiceState.transcript}</p>
          </div>
        )}

        <ToggleQuestion
          question="Have you exercised in the last 30 minutes?"
          value={data.recentExercise}
          onChange={(v) => setData(d => ({ ...d, recentExercise: v }))}
          warningIf={true}
          warningText="Recent exercise may affect vital sign readings. Consider waiting 15-30 minutes for more accurate results."
        />

        <ToggleQuestion
          question="Have you consumed caffeine or nicotine in the last hour?"
          value={data.caffeine}
          onChange={(v) => setData(d => ({ ...d, caffeine: v }))}
          warningIf={true}
          warningText="Stimulants may temporarily elevate heart rate and blood pressure readings."
        />

        <ToggleQuestion
          question="Are you currently feeling unwell or have a fever?"
          value={data.illness}
          onChange={(v) => setData(d => ({ ...d, illness: v }))}
          warningIf={true}
          warningText="Illness can significantly affect baseline readings. Consider scanning when you feel better for baseline accuracy."
        />

        <ToggleQuestion
          question="Are you sitting in a relaxed, rested posture?"
          value={data.restedPosture}
          onChange={(v) => setData(d => ({ ...d, restedPosture: v }))}
        />

        {hasRiskCondition && allAnswered && (
          <div className="p-3 bg-amber-50 dark:bg-amber-900/20 border border-amber-300 dark:border-amber-700 rounded-lg">
            <div className="flex items-center gap-2 mb-1">
              <AlertTriangle className="h-4 w-4 text-amber-600" />
              <span className="text-sm font-medium text-amber-700 dark:text-amber-300">
                Conditions detected that may affect scan accuracy
              </span>
            </div>
            <p className="text-xs text-amber-600 dark:text-amber-400">
              You can still proceed, but results may show elevated readings.
            </p>
          </div>
        )}

        <Button
          onClick={() => allAnswered && onConfirm(data)}
          disabled={!allAnswered}
          className="w-full bg-united-navy hover:bg-united-navy/90 text-white"
          size="lg"
        >
          <Check className="h-4 w-4 mr-2" />
          {hasRiskCondition ? 'Proceed Anyway' : 'Continue'}
        </Button>
      </CardContent>
    </Card>
  );
}
