import { useContext } from 'react';
import { CircadianPanelContext } from './CircadianPanelContext';

export function useCircadianPanels() {
  const context = useContext(CircadianPanelContext);
  if (!context) {
    throw new Error('useCircadianPanels must be used within a CircadianPanelProvider');
  }
  return context;
}
