import { BioResiliencePanel as BioResilienceComponent } from '@/components/biomarkers/bioresilience/BioResiliencePanel';
import { useBiomarkerPanels } from '../context/useBiomarkerPanels';

export function BioResiliencePanel() {
  const { userId } = useBiomarkerPanels();

  return (
    <div className="w-full">
      <BioResilienceComponent userId={userId} />
    </div>
  );
}
