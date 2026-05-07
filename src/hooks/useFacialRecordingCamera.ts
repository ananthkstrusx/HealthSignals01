// @deprecated UnifiedCameraProvider migration

import { useRef, useState, useCallback, useEffect } from 'react';
import { useUnifiedCamera } from '@/camera/useUnifiedCamera';

export const useFacialRecordingCamera = () => {
  const { acquireCameraStream } = useUnifiedCamera();

  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const recordedChunksRef = useRef<Blob[]>([]);
  const timerRef = useRef<NodeJS.Timeout | null>(null);
  
  const [isActive, setIsActive] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const [hasPermission, setHasPermission] = useState<boolean | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [timeRemaining, setTimeRemaining] = useState(120); // 2 minutes
  const [recordedBlob, setRecordedBlob] = useState<Blob | null>(null);

  const initializeCamera = useCallback(async () => {
    try {
      setError(null);
      console.log('🎥 Initializing facial recording camera...');
      
      const constraints = {
        video: {
          facingMode: 'user',
          width: { ideal: 640 },
          height: { ideal: 480 }
        },
        audio: false
      };

      const stream = await acquireCameraStream(constraints);
      streamRef.current = stream;
      
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        videoRef.current.style.transform = 'scaleX(-1)';
        videoRef.current.style.objectFit = 'cover';
        
        await videoRef.current.play();
        console.log('✅ Facial recording camera initialized successfully');
      }
      
      setHasPermission(true);
      setIsActive(true);
      return true;
    } catch (err: any) {
      console.error('❌ Facial recording camera initialization failed:', err);
      setHasPermission(false);
      setError(err.message || 'Camera access failed');
      setIsActive(false);
      return false;
    }
  }, []);

  const startRecording = useCallback(async () => {
    if (!streamRef.current || !isActive) {
      setError('Camera not initialized');
      return false;
    }

    try {
      recordedChunksRef.current = [];
      setRecordedBlob(null);
      
      const mediaRecorder = new MediaRecorder(streamRef.current, {
        mimeType: 'video/webm;codecs=vp8'
      });
      
      mediaRecorderRef.current = mediaRecorder;
      
      mediaRecorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          recordedChunksRef.current.push(event.data);
        }
      };
      
      mediaRecorder.onstop = () => {
        const blob = new Blob(recordedChunksRef.current, {
          type: 'video/webm'
        });
        setRecordedBlob(blob);
        console.log('✅ Recording completed, blob size:', blob.size);
      };
      
      mediaRecorder.start(1000); // Capture data every second
      setIsRecording(true);
      setTimeRemaining(120);
      
      // Start 2-minute timer
      timerRef.current = setInterval(() => {
        setTimeRemaining((prev) => {
          if (prev <= 1) {
            stopRecording();
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
      
      console.log('🎬 Started 2-minute facial expression recording');
      return true;
    } catch (err: any) {
      console.error('❌ Failed to start recording:', err);
      setError('Failed to start recording: ' + err.message);
      return false;
    }
  }, [isActive]);

  const stopRecording = useCallback(() => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop();
    }
    
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
    
    setIsRecording(false);
    setTimeRemaining(120);
    console.log('🛑 Facial expression recording stopped');
  }, [isRecording]);

  const cleanup = useCallback(() => {
    console.log('🧹 Cleaning up facial recording camera...');
    
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
    
    if (mediaRecorderRef.current) {
      mediaRecorderRef.current.stop();
      mediaRecorderRef.current = null;
    }
    
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(track => track.stop());
      streamRef.current = null;
    }
    
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    
    setIsActive(false);
    setIsRecording(false);
    setHasPermission(null);
    setError(null);
    setTimeRemaining(120);
    setRecordedBlob(null);
  }, []);

  const resetRecording = useCallback(() => {
    setRecordedBlob(null);
    setTimeRemaining(120);
    recordedChunksRef.current = [];
  }, []);

  useEffect(() => {
    return cleanup;
  }, [cleanup]);

  return {
    videoRef,
    isActive,
    isRecording,
    hasPermission,
    error,
    timeRemaining,
    recordedBlob,
    initializeCamera,
    startRecording,
    stopRecording,
    cleanup,
    resetRecording,
    streamRef: streamRef.current
  };
};
