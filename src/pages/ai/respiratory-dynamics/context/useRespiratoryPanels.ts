import { useContext } from 'react';
import { RespiratoryContext } from './RespiratoryContext';

export function useRespiratoryPanels() {
  const context = useContext(RespiratoryContext);
  if (context === undefined) {
    throw new Error('useRespiratoryPanels must be used within RespiratoryProvider');
  }
  return context;
}
