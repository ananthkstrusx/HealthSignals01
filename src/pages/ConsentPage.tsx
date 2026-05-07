import React, { memo } from 'react';
import { Shield, Info } from 'lucide-react';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { UniversalConsentManagement } from '@/components/consent/UniversalConsentManagement';

const ConsentPage = () => {
  return (
    <div className="space-y-6 p-6 max-w-4xl mx-auto">
      <div>
        <h1 className="text-3xl font-bold tracking-tight flex items-center gap-2">
          <Shield className="w-8 h-8 text-primary" />
          Universal Consent Center
        </h1>
        <p className="text-muted-foreground mt-2">
          Manage who can access your health data across all Forecura AI services
        </p>
      </div>

      <Alert className="bg-primary/5 border-primary/20">
        <Shield className="h-4 w-4" />
        <AlertDescription className="flex flex-col gap-1">
          <span className="font-medium">HIPAA/PDPA Compliant Data Sharing</span>
          <span className="text-sm text-muted-foreground">
            Control who can view your health data across all AI services. Grant access to physicians, 
            nurses, and family members with specific permissions. All consent actions are logged for 
            compliance and audit purposes.
          </span>
        </AlertDescription>
      </Alert>

      <UniversalConsentManagement
        title="All AI Services Consent"
        description="View and manage consent for all physicians, nurses, and family members with access to any of your Forecura AI service data"
        showGrantButton={true}
      />

      <Alert variant="default" className="bg-muted/50">
        <Info className="h-4 w-4" />
        <AlertDescription className="text-sm">
          <strong>About Consent:</strong> You can grant consent for all AI services at once, or go to 
          individual AI service pages (VitalFusion AI, AI ECG, TwinSphere, etc.) to grant service-specific 
          consent. Consent can be revoked at any time, and all access is logged for your protection.
        </AlertDescription>
      </Alert>
    </div>
  );
};

export default ConsentPage;
