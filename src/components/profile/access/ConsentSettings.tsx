
import React from 'react';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Info } from 'lucide-react';

interface ConsentSettingsProps {
  formData: {
    data_sharing_consent: boolean;
    research_consent: boolean;
    analytics_consent: boolean;
    marketing_consent: boolean;
  };
  isLoading: boolean;
  submitting: boolean;
  onSwitchChange: (field: string, checked: boolean) => void;
}

const ConsentSettings: React.FC<ConsentSettingsProps> = ({
  formData,
  isLoading,
  submitting,
  onSwitchChange
}) => {
  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <Label htmlFor="data_sharing" className="flex items-center">
            <Info className="h-4 w-4 mr-2 text-united-navy dark:text-united-gold" />
            Data Sharing Consent
          </Label>
          <p className="text-sm text-muted-foreground ml-6">
            Allow your healthcare providers to share your medical data with other authorized medical professionals
          </p>
        </div>
        <Switch
          id="data_sharing"
          checked={formData.data_sharing_consent}
          onCheckedChange={(checked) => onSwitchChange('data_sharing_consent', checked)}
          disabled={isLoading || submitting}
        />
      </div>
      
      <div className="flex items-center justify-between">
        <div>
          <Label htmlFor="research_consent" className="flex items-center">
            <Info className="h-4 w-4 mr-2 text-united-navy dark:text-united-gold" />
            Research Consent
          </Label>
          <p className="text-sm text-muted-foreground ml-6">
            Allow anonymized data to be used for medical research purposes
          </p>
        </div>
        <Switch
          id="research_consent"
          checked={formData.research_consent}
          onCheckedChange={(checked) => onSwitchChange('research_consent', checked)}
          disabled={isLoading || submitting}
        />
      </div>
      
      <div className="flex items-center justify-between">
        <div>
          <Label htmlFor="analytics_consent" className="flex items-center">
            <Info className="h-4 w-4 mr-2 text-united-navy dark:text-united-gold" />
            Analytics Consent
          </Label>
          <p className="text-sm text-muted-foreground ml-6">
            Allow system to analyze your data to improve your healthcare experience
          </p>
        </div>
        <Switch
          id="analytics_consent"
          checked={formData.analytics_consent}
          onCheckedChange={(checked) => onSwitchChange('analytics_consent', checked)}
          disabled={isLoading || submitting}
        />
      </div>
      
      <div className="flex items-center justify-between">
        <div>
          <Label htmlFor="marketing_consent" className="flex items-center">
            <Info className="h-4 w-4 mr-2 text-united-navy dark:text-united-gold" />
            Marketing Communications
          </Label>
          <p className="text-sm text-muted-foreground ml-6">
            Receive relevant health information, newsletters, and updates
          </p>
        </div>
        <Switch
          id="marketing_consent"
          checked={formData.marketing_consent}
          onCheckedChange={(checked) => onSwitchChange('marketing_consent', checked)}
          disabled={isLoading || submitting}
        />
      </div>
    </div>
  );
};

export default ConsentSettings;
