
import React from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Switch } from '@/components/ui/switch';
import { useConsentList } from './hooks/useConsentList';
import { useConsentOperations } from './hooks/useConsentOperations';

export const ActiveConsentsList: React.FC = () => {
  const { consents, loading, fetchConsents } = useConsentList();
  const { revokeConsent } = useConsentOperations();

  const handleRevokeConsent = async (consentId: string, patientId: string) => {
    const result = await revokeConsent(consentId, patientId);
    if (result.success) {
      fetchConsents();
    }
  };

  if (loading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Active Consents</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-center py-4">Loading consents...</div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Active Consents</CardTitle>
        <CardDescription>
          Manage your active consent permissions
        </CardDescription>
      </CardHeader>
      <CardContent>
        {consents.length === 0 ? (
          <p className="text-muted-foreground text-center py-4">
            You haven't granted any consent permissions yet
          </p>
        ) : (
          <div className="space-y-4">
            {consents.map(consent => (
              <div key={consent.id} className="flex items-center justify-between p-4 border rounded-lg">
                <div>
                  <p className="font-medium">
                    {consent.granted_to_profile?.first_name} {consent.granted_to_profile?.last_name}
                  </p>
                  <p className="text-sm text-muted-foreground">
                    {consent.granted_to_profile?.contact_email} • {consent.scope?.replace('_', ' ')}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    Granted on {new Date(consent.valid_from).toLocaleDateString()}
                  </p>
                </div>
                <div className="flex items-center">
                  <Switch 
                    checked={consent.status === 'active'} 
                    onCheckedChange={(checked) => {
                      if (!checked) handleRevokeConsent(consent.id, consent.granted_to_user_id);
                    }}
                  />
                </div>
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
};
