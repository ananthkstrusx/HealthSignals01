import {
  createContext
} from 'react';

export type CameraFacingMode =
  | 'user'
  | 'environment';

export interface CameraContextValue {
  stream: MediaStream | null;

  isActive: boolean;

  currentFacingMode: CameraFacingMode;

  startCamera: (
    facingMode?: CameraFacingMode
  ) => Promise<void>;

  stopCamera: () => void;

  switchCamera: () => Promise<void>;
}

export const CameraContext =
  createContext<CameraContextValue | null>(
    null
  );
