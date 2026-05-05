import React from 'react';
import { UniversalConsentManagement } from './UniversalConsentManagement';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Shield, Info } from 'lucide-react';

interface AIServiceConsentPanelProps {
  /** The unique key for this AI service (e.g., 'vitalfusion_ai', 'ai_ecg') */
  aiServiceKey: string;
  /** Display name for this AI service */
  aiServiceName: string;
  /** Optional description override */
  description?: string;
  /** Whether to show the compliance banner */
  showComplianceBanner?: boolean;
}

/**
 * Reusable consent panel for any AI service.
 * Embed this component in any AI service page to enable consent management.
 * 
 * @example
 * <AIServiceConsentPanel 
 *   aiServiceKey="vitalfusion_ai" 
 *   aiServiceName="VitalFusion AI" 
 * />
 */
export const AIServiceConsentPanel: React.FC<AIServiceConsentPanelProps> = ({
  aiServiceKey,
  aiServiceName,
  description,
  showComplianceBanner = true,
}) => {
  return (
    <div className="space-y-4">
      {showComplianceBanner && (
        <Alert className="bg-primary/5 border-primary/20">
          <Shield className="h-4 w-4" />
          <AlertDescription className="flex flex-col gap-1">
            <span className="font-medium">HIPAA/PDPA Compliant Data Sharing</span>
            <span className="text-sm text-muted-foreground">
              Control who can access your {aiServiceName} data. All consent actions are logged 
              for compliance and can be audited. You can revoke access at any time.
            </span>
          </AlertDescription>
        </Alert>
      )}

      <UniversalConsentManagement
        aiServiceKey={aiServiceKey}
        aiServiceName={aiServiceName}
        title={`${aiServiceName} Data Access`}
        description={description || `Manage who can view your ${aiServiceName} health data and analysis results`}
        showGrantButton={true}
      />

      <Alert variant="default" className="bg-muted/50">
        <Info className="h-4 w-4" />
        <AlertDescription className="text-sm">
          <strong>About Consent:</strong> Granting consent allows the selected person to view 
          your {aiServiceName} data. They cannot modify your data or grant access to others. 
          All access is logged for your protection.
        </AlertDescription>
      </Alert>
    </div>
  );
};

// Export AI Service Keys as constants for consistency
export const AI_SERVICE_KEYS = {
  VITALFUSION_AI: 'vitalfusion_ai',
  AI_ECG: 'ai_ecg',
  AI_RESPIRATORY: 'ai_respiratory',
  AI_BIOMARKERS: 'ai_biomarkers',
  AI_GENOMICS: 'ai_genomics',
  AI_CANCER: 'ai_cancer',
  AI_DERMATOLOGY: 'ai_dermatology',
  AI_COGNITIVE: 'ai_cognitive',
  TWINSPHERE: 'twinsphere',
  AI_WOUND: 'ai_wound',
  AI_OPHTHALMOLOGY: 'ai_ophthalmology',
  AI_ENT: 'ai_ent',
  SENIOR_CARE_HUB: 'senior_care_hub',
  FORECURA_MONITORING: 'forecura_monitoring',
} as const;

export type AIServiceKey = typeof AI_SERVICE_KEYS[keyof typeof AI_SERVICE_KEYS];
