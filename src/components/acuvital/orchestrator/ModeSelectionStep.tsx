// @deprecated UnifiedCameraProvider migration
/**
 * ModeSelectionStep — Choose Voice or Text interaction mode.
 */

import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Mic, MessageSquare, AlertCircle } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useUnifiedCamera } from '@/camera/useUnifiedCamera';

interface ModeSelectionStepProps {
  onSelectMode: (mode: 'voice' | 'text') => void;
}

export function ModeSelectionStep({ onSelectMode }: ModeSelectionStepProps) {
  const [micAvailable, setMicAvailable] = useState<boolean | null>(null);
  const { acquireCameraStream } = useUnifiedCamera();
  const [micError, setMicError] = useState<string | null>(null);

  useEffect(() => {
    // Check microphone availability
    if (navigator.mediaDevices?.getUserMedia) {
      acquireCameraStream({ audio: true })
        .then((stream) => {
          // Stop the stream immediately — we just checked permission
          stream.getTracks().forEach(t => t.stop());
          setMicAvailable(true);
        })
        .catch((err) => {
          setMicAvailable(false);
          setMicError(err.name === 'NotAllowedError'
            ? 'Microphone permission denied. Please allow access in your browser settings.'
            : 'Microphone not detected on this device.');
        });
    } else {
      setMicAvailable(false);
      setMicError('Your browser does not support microphone access.');
    }
  }, []);

  return (
    <Card className="border-united-gold/30">
      <CardHeader className="text-center">
        <CardTitle className="text-xl text-united-navy dark:text-white">
          How would you like to interact?
        </CardTitle>
        <CardDescription>
          Choose your preferred way to complete the health scan journey
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {/* Voice Tile */}
          <button
            onClick={() => micAvailable && onSelectMode('voice')}
            disabled={micAvailable === false}
            className={cn(
              "flex flex-col items-center justify-center p-6 sm:p-8 rounded-lg border-2 transition-all duration-200",
              "min-h-[140px] touch-manipulation",
              "focus:outline-none focus:ring-2 focus:ring-united-gold/50",
              micAvailable === false
                ? "opacity-50 cursor-not-allowed border-muted bg-muted/10"
                : "border-united-blue-light hover:border-united-gold hover:shadow-lg hover:bg-united-navy hover:text-white cursor-pointer bg-white dark:bg-card"
            )}
          >
            <Mic className={cn(
              "h-10 w-10 mb-3",
              micAvailable === false ? "text-muted-foreground" : "text-united-gold"
            )} />
            <span className="font-semibold text-lg text-united-navy dark:text-white">
              Voice
            </span>
            <span className="text-xs text-muted-foreground mt-1 text-center">
              Speak with the AI scan agent
            </span>
            {micAvailable === false && (
              <div className="flex items-center gap-1 mt-2 text-xs text-red-600 dark:text-red-400">
                <AlertCircle className="h-3 w-3" />
                <span>Mic unavailable</span>
              </div>
            )}
          </button>

          {/* Text Tile */}
          <button
            onClick={() => onSelectMode('text')}
            className={cn(
              "flex flex-col items-center justify-center p-6 sm:p-8 rounded-lg border-2 transition-all duration-200",
              "min-h-[140px] touch-manipulation",
              "focus:outline-none focus:ring-2 focus:ring-united-gold/50",
              "border-united-blue-light hover:border-united-gold hover:shadow-lg hover:bg-united-navy hover:text-white cursor-pointer bg-white dark:bg-card"
            )}
          >
            <MessageSquare className="h-10 w-10 mb-3 text-united-gold" />
            <span className="font-semibold text-lg text-united-navy dark:text-white">
              Text
            </span>
            <span className="text-xs text-muted-foreground mt-1 text-center">
              Tap through guided steps
            </span>
          </button>
        </div>

        {micError && (
          <p className="text-xs text-muted-foreground mt-4 text-center">
            {micError} You can still use Text mode.
          </p>
        )}
      </CardContent>
    </Card>
  );
}
