import { useContext } from 'react';
import { NudgingHubContext } from './NudgingHubContext';

export function useNudgingHubPanels() {
  const context = useContext(NudgingHubContext);
  if (!context) {
    throw new Error('useNudgingHubPanels must be used within a NudgingHubProvider');
  }
  return context;
}
