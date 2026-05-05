import { AIBVMProvider } from './context/AIBVMContext';
import { AIBVMPanelLayout } from './layouts/AIBVMPanelLayout';

export default function AIBVMPanels() {
  return (
    <AIBVMProvider>
      <AIBVMPanelLayout />
    </AIBVMProvider>
  );
}
