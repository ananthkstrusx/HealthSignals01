/**
 * SpectraSenseScanStep — Renders the real rPPG scan interface
 * inside the Orchestration Agent flow.
 */

import React, { useState, useEffect } from 'react';
import { SimpleScanInterface } from '@/components/biomarkers/scan/SimpleScanInterface';
import { ScanModeToggle, type ScanMode } from '@/components/acuvital/ui/ScanModeToggle';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { ArrowLeft } from 'lucide-react';

interface SpectraSenseScanStepProps {
  userId?: string;
  interactionMode: 'voice' | 'text';
  voiceState: {
    isConnected: boolean;
    sendTextMessage: (msg: string) => void;
    transcript: string;
  };
  onConfirm: () => void;
  onBack: () => void;
}

export function SpectraSenseScanStep({
  userId,
  interactionMode,
  voiceState,
  onConfirm,
  onBack,
}: SpectraSenseScanStepProps) {
  const [scanMode, setScanMode] = useState<ScanMode>('uncalibrated');

  // In voice mode, send coaching instruction to Realtime agent on mount
  useEffect(() => {
    if (interactionMode === 'voice' && voiceState.isConnected) {
      voiceState.sendTextMessage(
        'The user is now performing a SpectraSense rPPG scan. Coach them to remain still, keep their face centred, and breathe normally. Do not recite numeric values.'
      );
    }
  }, [interactionMode, voiceState.isConnected]);

  const handleScanComplete = (results: any) => {
    console.log('🎯 SpectraSenseScanStep: scan completed, advancing state machine');
    onConfirm();
  };

  return (
    <div className="space-y-4">
      {/* Back button */}
      <Button
        variant="ghost"
        size="sm"
        onClick={onBack}
        className="text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="h-4 w-4 mr-1" />
        Back to Calibration
      </Button>

      {/* Scan mode toggle */}
      <ScanModeToggle
        mode={scanMode}
        onModeChange={setScanMode}
        className="border-[hsl(var(--united-gold))]/30"
      />

      {/* Voice transcript */}
      {interactionMode === 'voice' && voiceState.transcript && (
        <Card className="border-[hsl(var(--united-gold))]/30 bg-[hsl(var(--united-blue-muted))]/20">
          <CardContent className="py-3 text-sm text-muted-foreground italic">
            🎙️ {voiceState.transcript}
          </CardContent>
        </Card>
      )}

      {/* Actual rPPG scan interface */}
      <SimpleScanInterface
        userId={userId}
        onScanComplete={handleScanComplete}
        isAcuVitalOne={true}
        scanMode={scanMode}
      />
    </div>
  );
}
