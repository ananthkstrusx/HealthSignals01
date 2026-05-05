import { UserCheck } from 'lucide-react';
import { InfoBanner } from '@/pages/ai/biomarkers/components/InfoBanner';
import { AIServiceConsentPanel, AI_SERVICE_KEYS } from '@/components/consent/AIServiceConsentPanel';

export function ConsentPanel() {
  return (
    <div className="space-y-6">
      <InfoBanner
        title="Consent Management"
        subtitle="Manage patient consent for biomarker data access. View physician access permissions and control data sharing preferences."
        icon={UserCheck}
        gradient="indigo"
      />
      <AIServiceConsentPanel 
        aiServiceKey={AI_SERVICE_KEYS.AI_BIOMARKERS}
        aiServiceName="AI Biomarkers"
        description="Grant or revoke access to your AI Biomarkers data for physicians, nurses, and family members"
        showComplianceBanner={false}
      />
    </div>
  );
}
