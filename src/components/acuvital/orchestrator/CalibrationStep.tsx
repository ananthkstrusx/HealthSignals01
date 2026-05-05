/**
 * CalibrationStep — Wraps calibration checks with voice coaching.
 */

import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { ArrowLeft, Check, Mic, Sun, Move, Camera, RefreshCw } from 'lucide-react';
import { cn } from '@/lib/utils';
import type { RealtimeVoiceState } from '@/hooks/acuvital/useRealtimeVoice';

interface CalibrationStepProps {
  interactionMode: 'voice' | 'text';
  voiceState: RealtimeVoiceState & { sendTextMessage: (text: string) => void };
  onConfirm: (score: number) => void;
  onBack: () => void;
}

interface CalibrationCheck {
  id: string;
  label: string;
  icon: React.ElementType;
  description: string;
  passed: boolean;
}

export function CalibrationStep({ interactionMode, voiceState, onConfirm, onBack }: CalibrationStepProps) {
  const [checks, setChecks] = useState<CalibrationCheck[]>([
    { id: 'lighting', label: 'Lighting', icon: Sun, description: 'Adequate ambient lighting detected', passed: false },
    { id: 'stability', label: 'Stability', icon: Move, description: 'Device is held steady', passed: false },
    { id: 'camera', label: 'Camera', icon: Camera, description: 'Face/finger positioned correctly', passed: false },
  ]);
  const [retryCount, setRetryCount] = useState(0);
  const [isRunning, setIsRunning] = useState(false);

  const allPassed = checks.every(c => c.passed);
  const ccs = checks.filter(c => c.passed).length / checks.length;
  const maxRetries = 2;

  // Simulate calibration checks (in real impl, connected to CCS engine)
  const runCalibration = () => {
    setIsRunning(true);
    
    // Simulate sequential check passes
    const delays = [800, 1600, 2400];
    checks.forEach((check, i) => {
      setTimeout(() => {
        setChecks(prev => prev.map((c, idx) => 
          idx === i ? { ...c, passed: true } : c
        ));
        if (i === checks.length - 1) {
          setIsRunning(false);
        }
      }, delays[i]);
    });
  };

  useEffect(() => {
    // Auto-start calibration
    const timer = setTimeout(() => runCalibration(), 500);
    return () => clearTimeout(timer);
  }, [retryCount]);

  useEffect(() => {
    if (interactionMode === 'voice' && voiceState.isConnected) {
      voiceState.sendTextMessage(
        'The user is now at the Calibration step. Coach them to hold their device steady, ensure good lighting, and position their face or finger correctly in the camera frame. Speak calmly and encourage stillness.'
      );
    }
  }, [interactionMode, voiceState.isConnected]);

  const handleRetry = () => {
    if (retryCount >= maxRetries) return;
    setChecks(prev => prev.map(c => ({ ...c, passed: false })));
    setRetryCount(r => r + 1);
  };

  return (
    <Card className="border-united-gold/30">
      <CardHeader>
        <div className="flex items-center gap-2">
          <Button variant="ghost" size="sm" onClick={onBack} className="p-1">
            <ArrowLeft className="h-4 w-4" />
          </Button>
          <div>
            <CardTitle className="text-lg text-united-navy dark:text-white">
              Calibration
            </CardTitle>
            <CardDescription>
              {interactionMode === 'voice'
                ? 'Follow the voice agent\'s guidance'
                : 'Preparing your device for scanning'}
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
              {voiceState.isSpeaking ? 'Listening...' : 'Voice agent coaching'}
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

        {/* CCS Score */}
        <div className="text-center">
          <p className="text-sm text-muted-foreground mb-2">Calibration Confidence Score</p>
          <div className="text-3xl font-bold text-united-navy dark:text-white">
            {Math.round(ccs * 100)}%
          </div>
          <Progress value={ccs * 100} className="h-2 mt-2" />
        </div>

        {/* Check items */}
        <div className="space-y-3">
          {checks.map((check) => {
            const Icon = check.icon;
            return (
              <div
                key={check.id}
                className={cn(
                  "flex items-center gap-3 p-3 rounded-lg border-2 transition-all",
                  check.passed
                    ? "border-green-500/50 bg-green-50 dark:bg-green-900/20"
                    : isRunning
                      ? "border-united-gold/30 bg-united-blue-muted/10 animate-pulse"
                      : "border-muted bg-muted/10"
                )}
              >
                <Icon className={cn(
                  "h-5 w-5 flex-shrink-0",
                  check.passed ? "text-green-600" : "text-muted-foreground"
                )} />
                <div className="flex-1">
                  <p className="text-sm font-medium text-united-navy dark:text-white">
                    {check.label}
                  </p>
                  <p className="text-xs text-muted-foreground">{check.description}</p>
                </div>
                {check.passed && (
                  <Check className="h-5 w-5 text-green-600" />
                )}
              </div>
            );
          })}
        </div>

        {/* Actions */}
        <div className="flex gap-2">
          {!allPassed && !isRunning && retryCount < maxRetries && (
            <Button
              variant="outline"
              onClick={handleRetry}
              className="flex-1 border-united-gold text-united-navy"
            >
              <RefreshCw className="h-4 w-4 mr-2" />
              Retry ({maxRetries - retryCount} left)
            </Button>
          )}
          <Button
            onClick={() => onConfirm(ccs)}
            disabled={!allPassed}
            className={cn(
              "bg-united-navy hover:bg-united-navy/90 text-white",
              !allPassed && !isRunning ? "flex-1" : "w-full"
            )}
            size="lg"
          >
            <Check className="h-4 w-4 mr-2" />
            Start Scan
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
