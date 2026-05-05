import { CircadianRhythmProvider } from '@/contexts/CircadianRhythmContext';
import { MultiScanProvider } from './context/MultiScanContext';
import { MultiScanPanelLayout } from './layouts/MultiScanPanelLayout';

export function AIBiomarkersMultiPanels() {
  return (
    <CircadianRhythmProvider>
      <MultiScanProvider>
        <MultiScanPanelLayout />
      </MultiScanProvider>
    </CircadianRhythmProvider>
  );
}

export default AIBiomarkersMultiPanels;
