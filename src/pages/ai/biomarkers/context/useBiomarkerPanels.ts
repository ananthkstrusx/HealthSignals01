import { useContext } from 'react';
import { BiomarkerContext } from './BiomarkerContext';

export function useBiomarkerPanels() {
  const context = useContext(BiomarkerContext);
  
  if (!context) {
    throw new Error('useBiomarkerPanels must be used within a BiomarkerProvider');
  }
  
  return context;
}
