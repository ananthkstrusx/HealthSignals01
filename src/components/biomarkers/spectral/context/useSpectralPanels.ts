import { useContext } from 'react';
import { SpectralContext } from './SpectralContext';

export function useSpectralPanels() {
  const context = useContext(SpectralContext);
  if (!context) {
    throw new Error('useSpectralPanels must be used within a SpectralProvider');
  }
  return context;
}
