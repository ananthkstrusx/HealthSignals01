import { Database } from 'lucide-react';
import { InfoBanner } from '@/pages/ai/biomarkers/components/InfoBanner';
import { LabLinkageNode } from '@/components/aibvm/LabLinkageNode';

export function LabLinkagePanel() {
  return (
    <div className="space-y-6">
      <InfoBanner
        title="Lab Linkage"
        subtitle="Link participant measurements with laboratory reference values. Import lab results and establish correlations for AI model training."
        icon={Database}
        gradient="cyan"
      />
      <LabLinkageNode />
    </div>
  );
}
