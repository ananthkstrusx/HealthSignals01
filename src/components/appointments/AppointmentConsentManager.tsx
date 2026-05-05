
import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { FileText, Shield, Eye, UserCheck } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';

interface ConsentData {
  id?: string;
  appointment_id: string;
  patient_id: string;
  physician_id: string;
  consent_type: string;
  granted: boolean;
  consent_details?: any;
  granted_at?: string;
  revoked_at?: string;
  created_at?: string;
  updated_at?: string;
}

interface AppointmentConsentManagerProps {
  appointmentId: string;
  physicianId: string;
  onConsentUpdate?: (consents: ConsentData) => void;
}

export const AppointmentConsentManager: React.FC<AppointmentConsentManagerProps> = ({
  appointmentId,
  physicianId,
  onConsentUpdate,
}) => {
  const { toast } = useToast();
  const [consents, setConsents] = useState<ConsentData>({
    appointment_id: appointmentId,
    patient_id: '',
    physician_id: physicianId || '',
    consent_type: 'comprehensive',
    granted: true,
    consent_details: {
      data_sharing_consent: true,
      recording_consent: true,
      ai_analysis_consent: true,
      research_participation_consent: false,
      additional_notes: ''
    }
  });
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    loadConsents();
  }, [appointmentId, physicianId]);

  const loadConsents = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        console.log('No authenticated user found');
        return;
      }

      // Validate that physicianId is a valid UUID before proceeding
      if (!physicianId || physicianId.trim() === '') {
        console.log('Invalid physician ID provided');
        setConsents(prev => ({ ...prev, patient_id: user.id, physician_id: '' }));
        return;
      }

      setConsents(prev => ({ 
        ...prev, 
        patient_id: user.id,
        physician_id: physicianId 
      }));

      // Try to fetch existing consents
      const { data, error } = await supabase
        .from('appointment_consents')
        .select('*')
        .eq('appointment_id', appointmentId)
        .eq('patient_id', user.id)
        .maybeSingle();

      if (error) {
        console.log('Could not fetch consent data:', error.message);
        return;
      }

      if (data) {
        setConsents({
          ...data,
          patient_id: user.id,
          physician_id: physicianId || data.physician_id,
        });
      }
    } catch (error) {
      console.log('Error loading consents:', error);
    }
  };

  const updateConsent = async () => {
    if (!consents.patient_id || !appointmentId) {
      toast({
        title: 'Error',
        description: 'Missing required information to save consents',
        variant: 'destructive',
      });
      return;
    }

    // Validate physician_id is a valid UUID or empty string
    if (consents.physician_id && consents.physician_id.trim() !== '' && 
        !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(consents.physician_id.trim())) {
      console.log('Invalid physician ID format, clearing it');
      setConsents(prev => ({ ...prev, physician_id: '' }));
      toast({
        title: 'Warning',
        description: 'Invalid physician ID format',
        variant: 'destructive',
      });
      return;
    }

    setLoading(true);
    try {
      const consentData = {
        appointment_id: appointmentId,
        patient_id: consents.patient_id,
        physician_id: consents.physician_id || '',
        consent_type: 'comprehensive',
        granted: consents.granted,
        consent_details: consents.consent_details,
        granted_at: consents.granted ? new Date().toISOString() : null,
      };

      const { error } = await supabase
        .from('appointment_consents')
        .upsert(consentData, {
          onConflict: 'appointment_id,patient_id'
        });

      if (error) {
        console.error('Error updating consent:', error);
        toast({
          title: 'Warning',
          description: 'Could not save consent settings to database',
          variant: 'destructive',
        });
        return;
      }

      toast({
        title: 'Consents Updated',
        description: 'Your consent preferences have been saved',
      });

      if (onConsentUpdate) {
        onConsentUpdate(consents);
      }
    } catch (error) {
      console.error('Error updating consent:', error);
      toast({
        title: 'Warning',
        description: 'Could not save consent settings',
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  };

  const updateConsentField = (field: string, value: any) => {
    if (field === 'granted') {
      setConsents(prev => ({ ...prev, granted: value }));
    } else {
      setConsents(prev => ({ 
        ...prev, 
        consent_details: {
          ...prev.consent_details,
          [field]: value
        }
      }));
    }
  };

  return (
    <Card className="border-purple-200 bg-purple-50">
      <CardHeader>
        <CardTitle className="text-sm flex items-center gap-2">
          <Shield className="h-4 w-4" />
          Consent Management
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="flex items-center justify-between">
          <div className="space-y-0.5">
            <Label className="flex items-center gap-2">
              <FileText className="h-4 w-4" />
              Data Sharing Consent
            </Label>
            <p className="text-sm text-muted-foreground">
              Allow sharing medical data with healthcare team
            </p>
          </div>
          <Switch
            checked={Boolean(consents.consent_details?.data_sharing_consent)}
            onCheckedChange={(checked) => updateConsentField('data_sharing_consent', checked)}
          />
        </div>

        <div className="flex items-center justify-between">
          <div className="space-y-0.5">
            <Label className="flex items-center gap-2">
              <Eye className="h-4 w-4" />
              Recording Consent
            </Label>
            <p className="text-sm text-muted-foreground">
              Allow recording of consultation session
            </p>
          </div>
          <Switch
            checked={Boolean(consents.consent_details?.recording_consent)}
            onCheckedChange={(checked) => updateConsentField('recording_consent', checked)}
          />
        </div>

        <div className="flex items-center justify-between">
          <div className="space-y-0.5">
            <Label className="flex items-center gap-2">
              <UserCheck className="h-4 w-4" />
              AI Analysis Consent
            </Label>
            <p className="text-sm text-muted-foreground">
              Allow AI analysis of consultation data
            </p>
          </div>
          <Switch
            checked={Boolean(consents.consent_details?.ai_analysis_consent)}
            onCheckedChange={(checked) => updateConsentField('ai_analysis_consent', checked)}
          />
        </div>

        <div className="flex items-center justify-between">
          <div className="space-y-0.5">
            <Label>Research Participation</Label>
            <p className="text-sm text-muted-foreground">
              Allow anonymized data use for research
            </p>
          </div>
          <Switch
            checked={Boolean(consents.consent_details?.research_participation_consent)}
            onCheckedChange={(checked) => updateConsentField('research_participation_consent', checked)}
          />
        </div>

        <div className="space-y-2">
          <Label>Additional Notes</Label>
          <Textarea
            placeholder="Any specific consent preferences or restrictions..."
            value={consents.consent_details?.additional_notes || ''}
            onChange={(e) => updateConsentField('additional_notes', e.target.value)}
            rows={2}
          />
        </div>

        <Button 
          onClick={updateConsent}
          disabled={loading || !consents.patient_id}
          size="sm"
          className="w-full"
        >
          {loading ? 'Saving...' : 'Save Consent Preferences'}
        </Button>
      </CardContent>
    </Card>
  );
};
