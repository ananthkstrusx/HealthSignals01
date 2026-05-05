import { useContext } from 'react';
import { AIBVMContext } from './AIBVMContext';

export function useAIBVMPanels() {
  const context = useContext(AIBVMContext);
  
  if (context === undefined) {
    throw new Error('useAIBVMPanels must be used within an AIBVMProvider');
  }
  
  return context;
}
