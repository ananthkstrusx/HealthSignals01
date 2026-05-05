
import React, { useState } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { MedicalTeamSelector } from './MedicalTeamSelector';
import { ConsentScopeSelector, type ConsentScope } from './ConsentScopeSelector';
import { useMedicalTeam } from './hooks/useMedicalTeam';
import { useConsentOperations } from './hooks/useConsentOperations';

const CONSENT_WORDING: Partial<Record<ConsentScope, string>> = {
  clinical:
    'I authorize my selected healthcare provider(s) and their clinical team to access my health data collected through HealthLens, including: Vital signs and physiological measurements, Metabolic health indicators, Circadian rhythm and sleep-related data, Neuro and cognitive wellness indicators (including stress, fatigue, and recovery). This access is used for my care, monitoring, and clinical decision-making. Only authorized members of my care team will have access. I can revoke this access at any time from the Consent Manager.',
  family:
    'I authorize the selected family member or caregiver to view my health data, including my health status, vital signs, circadian rhythm insights, and wellness indicators. This access is read-only and intended to support my care. I can revoke this access at any time.',
  research:
    'I consent to the use of my health data in anonymized and aggregated form, including physiological, circadian, and cognitive patterns, for research and improvement of healthcare services.',
  request:
    'Your physician has accepted your request and would like to access your health data for clinical monitoring and decision-making. Grant access to proceed.',
};

interface ConsentCreationFormProps {
  onConsentCreated: () => void;
}

export const ConsentCreationForm: React.FC<ConsentCreationFormProps> = ({
  onConsentCreated
}) => {
  const { user } = useAuth();
  const { medicalTeam, loading } = useMedicalTeam();
  const { createConsent, isCreating } = useConsentOperations();
  const [selectedUser, setSelectedUser] = useState<string | null>(null);
  const [consentScope, setConsentScope] = useState<ConsentScope>('clinical');

  const handleCreateConsent = async () => {
    if (!selectedUser || !consentScope || !user?.id) {
      console.log('Missing required data:', { selectedUser, consentScope, userId: user?.id });
      return;
    }
    
    const result = await createConsent(user.id, selectedUser, consentScope);
    
    if (result.success) {
      setSelectedUser(null);
      setConsentScope('clinical');
      onConsentCreated();
    }
  };

  const currentWording = CONSENT_WORDING[consentScope];

  return (
    <Card>
      <CardHeader>
        <CardTitle>Grant Consent</CardTitle>
        <CardDescription>
          Allow medical professionals or family members to access your health data
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <MedicalTeamSelector
          medicalTeam={medicalTeam}
          selectedUser={selectedUser}
          onUserSelect={setSelectedUser}
          loading={loading}
        />
        
        {medicalTeam.length > 0 && (
          <>
            <ConsentScopeSelector
              value={consentScope}
              onValueChange={setConsentScope}
            />

            {currentWording && (
              <div className="p-3 bg-muted/50 rounded-lg border border-border">
                <p className="text-xs text-muted-foreground leading-relaxed">{currentWording}</p>
              </div>
            )}
            
            <Button 
              onClick={handleCreateConsent} 
              disabled={isCreating || !selectedUser}
              className="w-full"
            >
              {isCreating ? 'Granting Consent...' : 'Grant Consent'}
            </Button>
          </>
        )}
      </CardContent>
    </Card>
  );
};
