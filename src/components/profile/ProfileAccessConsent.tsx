
import React, { useState, useEffect } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Lock } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/components/ui/use-toast';

// Import refactored components
import ConsentSettings from './access/ConsentSettings';
import ConsentExpiry from './access/ConsentExpiry';
import AccessLogTable from './access/AccessLogTable';
import SaveButton from './access/SaveButton';

interface ProfileAccessConsentProps {
  profileData: any;
  updateProfile: (data: any) => Promise<void>;
  isLoading: boolean;
}

const ProfileAccessConsent: React.FC<ProfileAccessConsentProps> = ({
  profileData,
  updateProfile,
  isLoading
}) => {
  const [formData, setFormData] = useState({
    data_sharing_consent: false,
    research_consent: false,
    analytics_consent: false,
    marketing_consent: false,
    consent_valid_until: '',
  });
  const [submitting, setSubmitting] = useState(false);
  const [accessLogs, setAccessLogs] = useState<any[]>([]);
  const [loadingLogs, setLoadingLogs] = useState(false);
  const { toast } = useToast();

  // Initialize form data from profile
  useEffect(() => {
    if (profileData?.consent) {
      console.log("Access consent data loaded:", profileData.consent);
      setFormData({
        data_sharing_consent: profileData.consent.data_sharing || false,
        research_consent: profileData.consent.research || false,
        analytics_consent: profileData.consent.analytics || false,
        marketing_consent: profileData.consent.marketing || false,
        consent_valid_until: profileData.consent.valid_until || '',
      });
    }
  }, [profileData]);

  // Fetch access logs
  useEffect(() => {
    const fetchAccessLogs = async () => {
      if (!profileData?.id) return;
      
      try {
        setLoadingLogs(true);
        const { data, error } = await supabase
          .from('data_access_logs')
          .select('*')
          .eq('patient_id', profileData.id)
          .order('accessed_at', { ascending: false })
          .limit(10);
          
        if (error) throw error;
        setAccessLogs(data || []);
      } catch (error: any) {
        toast({
          title: 'Error',
          description: `Failed to load access logs: ${error.message}`,
          variant: 'destructive'
        });
      } finally {
        setLoadingLogs(false);
      }
    };

    fetchAccessLogs();
  }, [profileData?.id, toast]);

  const handleSwitchChange = (field: string, checked: boolean) => {
    console.log(`Switch change: ${field} => ${checked}`);
    setFormData(prev => ({ ...prev, [field]: checked }));
  };

  const handleValidUntilChange = (value: string) => {
    setFormData(prev => ({ ...prev, consent_valid_until: value }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    
    try {
      console.log("Submitting consent data:", formData);
      
      await updateProfile({
        access: {
          data_sharing_consent: formData.data_sharing_consent,
          research_consent: formData.research_consent,
          analytics_consent: formData.analytics_consent,
          marketing_consent: formData.marketing_consent,
          consent_valid_until: formData.consent_valid_until
        }
      });
      
      toast({
        title: "Success",
        description: "Consent settings updated successfully",
      });
    } catch (error) {
      console.error("Error updating consent:", error);
      toast({
        title: "Error",
        description: "Failed to update consent settings",
        variant: "destructive"
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Card>
      <CardContent className="p-6">
        <form onSubmit={handleSubmit} className="space-y-6">
          <h3 className="text-lg font-medium">Consent Settings</h3>
          
          <ConsentSettings
            formData={formData}
            isLoading={isLoading}
            submitting={submitting}
            onSwitchChange={handleSwitchChange}
          />

          <ConsentExpiry
            formData={formData}
            isLoading={isLoading}
            submitting={submitting}
            onValidUntilChange={handleValidUntilChange}
          />

          <h3 className="text-lg font-medium mt-6 flex items-center">
            <Lock className="h-5 w-5 mr-2" />
            Access Log
          </h3>
          
          <AccessLogTable
            accessLogs={accessLogs}
            loadingLogs={loadingLogs}
          />

          <SaveButton
            submitting={submitting}
            isLoading={isLoading}
          />
        </form>
      </CardContent>
    </Card>
  );
};

export default ProfileAccessConsent;
