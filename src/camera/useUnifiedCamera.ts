import { useContext } from 'react';
import { CameraContext } from './CameraContext';

export const useUnifiedCamera = () => {
  const context = useContext(CameraContext);

  if (!context) {
    throw new Error(
      'useUnifiedCamera must be used inside CameraProvider'
    );
  }

  return context;
};
