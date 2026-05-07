import React, {
  useCallback,
  useMemo,
  useRef,
  useState
} from 'react';

import {
  CameraContext
} from './CameraContext';

interface CameraProviderProps {
  children: React.ReactNode;
}

export type CameraFacingMode =
  | 'user'
  | 'environment';

export const CameraProvider: React.FC<
  CameraProviderProps
> = ({ children }) => {

  const streamRef =
    useRef<MediaStream | null>(null);

  const [isActive, setIsActive] =
    useState(false);

  const [currentFacingMode, setCurrentFacingMode] =
    useState<CameraFacingMode>('user');

  const stopCamera = useCallback(() => {

    if (streamRef.current) {

      streamRef.current
        .getTracks()
        .forEach(track => track.stop());

      streamRef.current = null;
    }

    setIsActive(false);

  }, []);

  const startCamera = useCallback(async (
    facingMode: CameraFacingMode = 'user'
  ) => {

    try {

      // Prevent duplicate active streams
      if (streamRef.current) {

        // Restart if switching cameras
        if (facingMode !== currentFacingMode) {
          stopCamera();
        } else {
          return;
        }

      }

      const stream =
        await navigator.mediaDevices.getUserMedia({
          audio: false,
          video: {
            facingMode,
            width: { ideal: 640 },
            height: { ideal: 480 },
            frameRate: {
              ideal: 24,
              max: 30
            }
          }
        });

      streamRef.current = stream;

      setCurrentFacingMode(facingMode);

      setIsActive(true);

      console.log(
        `📷 Camera started (${facingMode})`
      );

    } catch (error) {

      console.error(
        '❌ CameraProvider startCamera failed:',
        error
      );

      throw error;

    }

  }, [
    currentFacingMode,
    stopCamera
  ]);

  const switchCamera = useCallback(async () => {

    const nextMode =
      currentFacingMode === 'user'
        ? 'environment'
        : 'user';

    await startCamera(nextMode);

  }, [
    currentFacingMode,
    startCamera
  ]);

  const value = useMemo(() => ({
    stream: streamRef.current,
    isActive,
    currentFacingMode,
    startCamera,
    stopCamera,
    switchCamera
  }), [
    isActive,
    currentFacingMode,
    startCamera,
    stopCamera,
    switchCamera
  ]);

  return (
    <CameraContext.Provider value={value}>
      {children}
    </CameraContext.Provider>
  );
};
