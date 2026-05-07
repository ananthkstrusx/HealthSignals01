// @deprecated UnifiedCameraProvider migration
// Legacy compatibility wrapper around centralized camera provider

import {
  useRef,
  useEffect,
  useCallback
} from 'react';

import {
  useUnifiedCamera as useProviderCamera
} from '@/camera/useUnifiedCamera';

export const useUnifiedCamera = () => {

  const {
    stream,
    isActive,
    startCamera: providerStartCamera,
    stopCamera: providerStopCamera
  } = useProviderCamera();

  const videoRef =
    useRef<HTMLVideoElement>(null);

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

      await providerStartCamera(
        'user'
      );

      if (
        videoRef.current
      ) {

        await videoRef.current.play();

      }

    }, [
      providerStartCamera
    ]);

  const stopCamera =
    useCallback(() => {

      providerStopCamera();

      if (
        videoRef.current
      ) {

        videoRef.current.srcObject =
          null;

      }

    }, [
      providerStopCamera
    ]);

  const handleVideo =
    useCallback(() => {

      console.log(
        'Legacy handleVideo called'
      );

    }, []);

  return {

    hasCamera: !!stream,

    videoRef,

    startCamera,

    stopCamera,

    isCameraActive: isActive,

    handleVideo,

    cameraError: null

  };

};
