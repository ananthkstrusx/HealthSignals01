import { ECGProvider } from './context/ECGContext';
import { ECGPanelLayout } from './layouts/ECGPanelLayout';

export function AIECGPanels() {
  return (
    <ECGProvider>
      <ECGPanelLayout />
    </ECGProvider>
  );
}

export default AIECGPanels;
