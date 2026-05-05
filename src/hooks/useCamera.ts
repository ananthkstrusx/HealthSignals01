
import { useState, useRef, useCallback } from 'react';

export const useCamera = () => {
  const [hasCamera, setHasCamera] = useState(false);
  const [isCameraActive, setIsCameraActive] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const startCamera = useCallback(async () => {
    try {
      setCameraError(null);
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'user' },
        audio: false
      });
      
      streamRef.current = stream;
      setHasCamera(true);
      
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
        setIsCameraActive(true);
      }
    } catch (error) {
      console.error('Camera access failed:', error);
      setCameraError('Camera access denied. Please allow camera access and try again.');
      setIsCameraActive(false);
      setHasCamera(false);
    }
  }, []);

  const stopCamera = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    
    setIsCameraActive(false);
    setCameraError(null);
  }, []);

  const handleVideo = useCallback(() => {
    // Video handling logic can be implemented here
    console.log('Video handling called');
  }, []);

  return {
    hasCamera,
    videoRef,
    startCamera,
    stopCamera,
    isCameraActive,
    handleVideo,
    cameraError
  };
};
