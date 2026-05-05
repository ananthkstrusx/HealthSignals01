import { useContext } from 'react';
import { ECGContext } from './ECGContext';

export function useECGPanels() {
  const context = useContext(ECGContext);
  
  if (context === undefined) {
    throw new Error('useECGPanels must be used within an ECGProvider');
  }
  
  return context;
}
