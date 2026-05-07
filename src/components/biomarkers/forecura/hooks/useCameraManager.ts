import {
  useRef,
  useState,
  useCallback,
  useEffect
} from 'react';

import {
  useUnifiedCamera
} from '@/camera/useUnifiedCamera';

export const useUnifiedCameraManager = () => {

  const videoRef =
    useRef<HTMLVideoElement>(null);

  const canvasRef =
    useRef<HTMLCanvasElement>(null);

  const [
    cameraError,
    setCameraError
  ] = useState<string | null>(null);

  const {
    stream,
    isActive: isCameraActive,
    startCamera: providerStartCamera,
    stopCamera: providerStopCamera
  } = useUnifiedCamera();

  useEffect(() => {

    if (
      videoRef.current
    ) {

      videoRef.current.srcObject =
        stream;

    }

  }, [stream]);

  const startCamera =
    useCallback(async () => {

      try {

        setCameraError(null);

        console.log(
          'Starting unified camera...'
        );

        await providerStartCamera(
          'user'
        );

        if (
          videoRef.current
        ) {

          await videoRef.current.play();

        }

        console.log(
          'Unified camera started successfully'
        );

      } catch (error) {

        console.error(
          'Camera access failed:',
          error
        );

        setCameraError(
          'Camera access denied. Please allow camera access and try again.'
        );

      }

    }, [
      providerStartCamera
    ]);

  const stopCamera =
    useCallback(() => {

      console.log(
        'Stopping unified camera...'
      );

      providerStopCamera();

      if (
        videoRef.current
      ) {

        videoRef.current.srcObject =
          null;

      }

      setCameraError(null);

    }, [
      providerStopCamera
    ]);

  const captureFrame =
    useCallback(() => {

      if (
        !videoRef.current ||
        !canvasRef.current ||
        !isCameraActive
      ) {

        return null;

      }

      const canvas =
        canvasRef.current;

      const video =
        videoRef.current;

      const ctx =
        canvas.getContext('2d');

      if (!ctx) {
        return null;
      }

      canvas.width =
        video.videoWidth;

      canvas.height =
        video.videoHeight;

      ctx.drawImage(
        video,
        0,
        0
      );

      return ctx.getImageData(
        0,
        0,
        canvas.width,
        canvas.height
      );

    }, [
      isCameraActive
    ]);

  return {
    videoRef,
    canvasRef,
    isCameraActive,
    cameraError,
    startCamera,
    stopCamera,
    captureFrame
  };

};
