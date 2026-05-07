// @deprecated UnifiedCameraProvider migration
import { useState, useRef, useCallback, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { useUnifiedCamera } from '@/camera/useUnifiedCamera';

const MAX_DURATION_SECONDS = 180; // 3 minutes

interface UseEmotionalClipRecorderReturn {
  clipType: 'voice' | 'video' | null;
  isRecording: boolean;
  isPreviewing: boolean;
  recordedBlob: Blob | null;
  previewUrl: string | null;
  durationSeconds: number;
  maxDuration: number;
  error: string | null;
  isUploading: boolean;
  uploadProgress: number;
  videoRef: React.RefObject<HTMLVideoElement>;
  canvasRef: React.RefObject<HTMLCanvasElement>;
  startVoiceRecording: () => Promise<void>;
  startVideoRecording: () => Promise<void>;
  stopRecording: () => void;
  discardRecording: () => void;
  uploadClip: (recipientId: string, senderType: 'senior' | 'family', caption?: string) => Promise<string | null>;
}

export function useEmotionalClipRecorder(): UseEmotionalClipRecorderReturn {
  const { acquireCameraStream } = useUnifiedCamera();

  const { user } = useAuth();
  const [clipType, setClipType] = useState<'voice' | 'video' | null>(null);
  const [isRecording, setIsRecording] = useState(false);
  const [isPreviewing, setIsPreviewing] = useState(false);
  const [recordedBlob, setRecordedBlob] = useState<Blob | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [durationSeconds, setDurationSeconds] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);

  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const timerRef = useRef<NodeJS.Timeout | null>(null);
  const startTimeRef = useRef<number>(0);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
      if (streamRef.current) {
        streamRef.current.getTracks().forEach(track => track.stop());
      }
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  const stopMediaStream = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(track => track.stop());
      streamRef.current = null;
    }
  }, []);

  const startRecording = useCallback(async (type: 'voice' | 'video') => {
    try {
      setError(null);
      setClipType(type);
      chunksRef.current = [];

      const constraints: MediaStreamConstraints = type === 'video' 
        ? { video: { facingMode: 'user', width: 640, height: 480 }, audio: true }
        : { audio: true };

      const stream = await acquireCameraStream(constraints);
      streamRef.current = stream;

      // For video, show preview
      if (type === 'video' && videoRef.current) {
        videoRef.current.srcObject = stream;
        videoRef.current.muted = true;
        await videoRef.current.play();
      }

      const mimeType = MediaRecorder.isTypeSupported('video/webm;codecs=vp9,opus')
        ? 'video/webm;codecs=vp9,opus'
        : MediaRecorder.isTypeSupported('video/webm')
          ? 'video/webm'
          : 'video/mp4';

      const mediaRecorder = new MediaRecorder(stream, { mimeType });
      mediaRecorderRef.current = mediaRecorder;

      mediaRecorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          chunksRef.current.push(event.data);
        }
      };

      mediaRecorder.onstop = () => {
        const blob = new Blob(chunksRef.current, { type: type === 'video' ? 'video/webm' : 'audio/webm' });
        setRecordedBlob(blob);
        const url = URL.createObjectURL(blob);
        setPreviewUrl(url);
        setIsPreviewing(true);
        stopMediaStream();
      };

      mediaRecorder.start(1000);
      setIsRecording(true);
      startTimeRef.current = Date.now();

      // Start timer
      timerRef.current = setInterval(() => {
        const elapsed = Math.floor((Date.now() - startTimeRef.current) / 1000);
        setDurationSeconds(elapsed);

        // Auto-stop at max duration
        if (elapsed >= MAX_DURATION_SECONDS) {
          stopRecording();
        }
      }, 1000);

    } catch (err) {
      console.error('Recording error:', err);
      setError(err instanceof Error ? err.message : 'Failed to start recording. Please check permissions.');
      stopMediaStream();
    }
  }, [stopMediaStream]);

  const startVoiceRecording = useCallback(() => startRecording('voice'), [startRecording]);
  const startVideoRecording = useCallback(() => startRecording('video'), [startRecording]);

  const stopRecording = useCallback(() => {
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }

    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      mediaRecorderRef.current.stop();
    }

    setIsRecording(false);
  }, []);

  const discardRecording = useCallback(() => {
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setRecordedBlob(null);
    setPreviewUrl(null);
    setIsPreviewing(false);
    setDurationSeconds(0);
    setClipType(null);
    setError(null);
    stopMediaStream();
  }, [previewUrl, stopMediaStream]);

  const generateThumbnail = useCallback(async (): Promise<Blob | null> => {
    if (clipType !== 'video' || !previewUrl) return null;

    return new Promise((resolve) => {
      const video = document.createElement('video');
      video.src = previewUrl;
      video.currentTime = 1; // Get frame at 1 second

      video.onloadeddata = () => {
        const canvas = document.createElement('canvas');
        canvas.width = 320;
        canvas.height = 240;
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
          canvas.toBlob((blob) => resolve(blob), 'image/jpeg', 0.7);
        } else {
          resolve(null);
        }
      };

      video.onerror = () => resolve(null);
    });
  }, [clipType, previewUrl]);

  const uploadClip = useCallback(async (
    recipientId: string, 
    senderType: 'senior' | 'family',
    caption?: string
  ): Promise<string | null> => {
    if (!recordedBlob || !user?.id || !clipType) {
      setError('No recording to upload');
      return null;
    }

    try {
      setIsUploading(true);
      setUploadProgress(0);

      const timestamp = Date.now();
      const extension = clipType === 'video' ? 'webm' : 'webm';
      const storagePath = `${user.id}/${clipType}_${timestamp}.${extension}`;

      // Upload main clip
      setUploadProgress(30);
      const { error: uploadError } = await supabase.storage
        .from('emotional-connect')
        .upload(storagePath, recordedBlob, {
          contentType: clipType === 'video' ? 'video/webm' : 'audio/webm',
          upsert: false
        });

      if (uploadError) throw uploadError;

      // Upload thumbnail for video
      let thumbnailPath: string | null = null;
      if (clipType === 'video') {
        setUploadProgress(60);
        const thumbnail = await generateThumbnail();
        if (thumbnail) {
          const thumbPath = `${user.id}/thumb_${timestamp}.jpg`;
          const { error: thumbError } = await supabase.storage
            .from('emotional-connect')
            .upload(thumbPath, thumbnail, {
              contentType: 'image/jpeg',
              upsert: false
            });
          if (!thumbError) thumbnailPath = thumbPath;
        }
      }

      setUploadProgress(80);

      // Create database record
      const { data, error: dbError } = await supabase
        .from('emotional_connect_clips')
        .insert({
          sender_id: user.id,
          recipient_id: recipientId,
          sender_type: senderType,
          clip_type: clipType,
          storage_path: storagePath,
          duration_seconds: durationSeconds,
          thumbnail_path: thumbnailPath,
          caption: caption || null
        })
        .select('id')
        .single();

      if (dbError) throw dbError;

      setUploadProgress(100);
      discardRecording();
      
      return data?.id || null;

    } catch (err) {
      console.error('Upload error:', err);
      setError(err instanceof Error ? err.message : 'Failed to upload clip');
      return null;
    } finally {
      setIsUploading(false);
    }
  }, [recordedBlob, user?.id, clipType, durationSeconds, generateThumbnail, discardRecording]);

  return {
    clipType,
    isRecording,
    isPreviewing,
    recordedBlob,
    previewUrl,
    durationSeconds,
    maxDuration: MAX_DURATION_SECONDS,
    error,
    isUploading,
    uploadProgress,
    videoRef,
    canvasRef,
    startVoiceRecording,
    startVideoRecording,
    stopRecording,
    discardRecording,
    uploadClip
  };
}
