// @deprecated UnifiedCameraProvider migration
import { useCallback, useEffect, useRef, useState } from "react";
import { useUnifiedCamera } from '@/camera/useUnifiedCamera';

interface UseAudioRecorder {
  isRecording: boolean;
  audioBlob: Blob | null;
  audioUrl: string | null;
  error: string | null;
  durationMs: number;
  start: () => Promise<void>;
  stop: () => Promise<void>;
  reset: () => void;
}

export const useAudioRecorder = (): UseAudioRecorder => {
  const [isRecording, setIsRecording] = useState(false);
  const [audioBlob, setAudioBlob] = useState<Blob | null>(null);
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [durationMs, setDurationMs] = useState(0);

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<BlobPart[]>([]);
  const timerRef = useRef<number | null>(null);

  const clearTimer = () => {
    if (timerRef.current) window.clearInterval(timerRef.current);
    timerRef.current = null;
  };

  const start = useCallback(async () => {
    try {
      setError(null);
      setAudioBlob(null);
      setAudioUrl(null);
      setDurationMs(0);

      const stream = await acquireCameraStream({ audio: true });
      const mediaRecorder = new MediaRecorder(stream, { mimeType: "audio/webm" });
      mediaRecorderRef.current = mediaRecorder;
      chunksRef.current = [];

      mediaRecorder.ondataavailable = (e) => {
        if (e.data && e.data.size > 0) chunksRef.current.push(e.data);
      };

      mediaRecorder.onstop = () => {
        const blob = new Blob(chunksRef.current, { type: "audio/webm" });
        setAudioBlob(blob);
        const url = URL.createObjectURL(blob);
        setAudioUrl(url);
        // stop tracks
        mediaRecorder.stream.getTracks().forEach((t) => t.stop());
      };

      mediaRecorder.start(100);
      setIsRecording(true);

      // simple duration timer
      clearTimer();
      timerRef.current = window.setInterval(() => {
        setDurationMs((d) => d + 1000);
      }, 1000);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not start recording");
      setIsRecording(false);
    }
  }, []);

  const stop = useCallback(async () => {
    if (!mediaRecorderRef.current) return;
    try {
      mediaRecorderRef.current.stop();
    } finally {
      setIsRecording(false);
      clearTimer();
    }
  }, []);

  const reset = useCallback(() => {
    setIsRecording(false);
    setAudioBlob(null);
    if (audioUrl) URL.revokeObjectURL(audioUrl);
    setAudioUrl(null);
    setError(null);
    setDurationMs(0);
    chunksRef.current = [];
    clearTimer();
  }, [audioUrl]);

  useEffect(() => {
    return () => {
      // cleanup
      reset();
      mediaRecorderRef.current?.stream.getTracks().forEach((t) => t.stop());
    };
  }, [reset]);

  return { isRecording, audioBlob, audioUrl, error, durationMs, start, stop, reset };
};
