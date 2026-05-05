import { useContext } from 'react';
import { MultiScanContext } from './MultiScanContext';

export function useMultiScanPanels() {
  const context = useContext(MultiScanContext);
  
  if (context === undefined) {
    throw new Error('useMultiScanPanels must be used within a MultiScanProvider');
  }
  
  return context;
}
