import { SeniorCareProvider } from './context/SeniorCareContext';
import { SeniorCarePanelLayout } from './layouts/SeniorCarePanelLayout';
import { CircadianRhythmProvider } from '@/contexts/CircadianRhythmContext';

/**
 * Forecura Senior Care Hub - Main Entry Point
 * Provides SeniorCareContext for panel state management
 */
export function ForecuraSeniorCareHubPanels() {
  return (
    <CircadianRhythmProvider>
      <SeniorCareProvider>
        <SeniorCarePanelLayout />
      </SeniorCareProvider>
    </CircadianRhythmProvider>
  );
}

export default ForecuraSeniorCareHubPanels;
