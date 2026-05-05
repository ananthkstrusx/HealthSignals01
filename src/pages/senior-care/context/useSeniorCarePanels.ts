import { useContext } from 'react';
import { SeniorCareContext } from './SeniorCareContext';

export function useSeniorCarePanels() {
  const context = useContext(SeniorCareContext);
  
  if (context === undefined) {
    throw new Error('useSeniorCarePanels must be used within a SeniorCareProvider');
  }
  
  return context;
}
