import React from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { 
  Shield, CheckCircle, Clock, AlertCircle, Users, 
  Stethoscope, UserCheck, Heart, Database, Send
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/contexts/AuthContext';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { formatDistanceToNow } from 'date-fns';
import { useConsentRequests } from '@/hooks/useConsentRequests';

/**
 * Clinician/Family view: shows which patients have granted them consent
 */
export const ClinicianConsentView: React.FC = () => {
  const { user } = useAuth();

  // Fetch consents granted TO this user (as grantee)
  const { data: grantedConsents = [], isLoading } = useQuery({
    queryKey: ['consents-granted-to-me', user?.id],
    queryFn: async () => {
      if (!user) return [];

      const { data, error } = await supabase
        .from('patient_medical_team_consents')
        .select('*')
        .eq('medical_team_member_id', user.id)
        .eq('consent_granted', true)
        .order('created_at', { ascending: false });

      if (error) throw error;

      // Fetch patient profiles
      const patientIds = [...new Set((data || []).map(c => c.patient_id))];
      if (patientIds.length === 0) return [];

      const { data: profiles } = await supabase
        .from('profiles')
        .select('id, first_name, last_name, contact_email')
        .in('id', patientIds);

      return (data || []).map(consent => ({
        ...consent,
        patient: profiles?.find(p => p.id === consent.patient_id) || null,
      }));
    },
    enabled: !!user,
  });

  const { sentRequests } = useConsentRequests(user?.id);

  if (isLoading) {
    return (
      <Card>
        <CardContent className="flex items-center justify-center py-8">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary" />
        </CardContent>
      </Card>
    );
  }

  // Filter active (non-expired) consents
  const activeConsents = grantedConsents.filter(c => {
    if (!c.consent_granted) return false;
    if (c.expires_at && new Date(c.expires_at) < new Date()) return false;
    return true;
  });

  const expiredConsents = grantedConsents.filter(c => {
    if (!c.consent_granted) return false;
    return c.expires_at && new Date(c.expires_at) < new Date();
  });

  return (
    <div className="space-y-4">
      {/* Active Consents */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <CheckCircle className="h-5 w-5 text-green-600" />
            Patients Who Granted You Access
            {activeConsents.length > 0 && (
              <Badge variant="secondary">{activeConsents.length}</Badge>
            )}
          </CardTitle>
          <CardDescription>
            These patients have granted you consent to view their health data
          </CardDescription>
        </CardHeader>
        <CardContent>
          {activeConsents.length === 0 ? (
            <Alert>
              <AlertCircle className="h-4 w-4" />
              <AlertDescription>
                No patients have granted you consent yet. Patients can grant you access from their Consent Management panel.
              </AlertDescription>
            </Alert>
          ) : (
            <div className="space-y-3">
              {activeConsents.map(consent => (
                <div
                  key={consent.id}
                  className="p-4 border rounded-lg bg-green-50/50 dark:bg-green-950/20 border-green-200 dark:border-green-800"
                >
                  <div className="flex items-start justify-between gap-4">
                    <div className="space-y-2">
                      <div className="flex items-center gap-2 flex-wrap">
                        <h4 className="font-semibold">
                          {consent.patient
                            ? `${consent.patient.first_name || ''} ${consent.patient.last_name || ''}`.trim() || 'Patient'
                            : 'Patient'}
                        </h4>
                        <Badge variant="default" className="bg-green-600">
                          <CheckCircle className="h-3 w-3 mr-1" />
                          Active
                        </Badge>
                      </div>

                      {consent.patient?.contact_email && (
                        <p className="text-sm text-muted-foreground">{consent.patient.contact_email}</p>
                      )}

                      <div className="flex flex-wrap gap-2">
                        <Badge variant="outline" className="text-xs">
                          {(consent.consent_type || 'full_access').replace(/_/g, ' ')}
                        </Badge>
                        {consent.ai_service_key && (
                          <Badge variant="outline" className="text-xs">
                            <Database className="h-3 w-3 mr-1" />
                            {consent.ai_service_key}
                          </Badge>
                        )}
                        {!consent.ai_service_key && (
                          <Badge variant="outline" className="text-xs">
                            <Database className="h-3 w-3 mr-1" />
                            All Services
                          </Badge>
                        )}
                        {consent.expires_at && (
                          <Badge variant="outline" className="text-xs">
                            <Clock className="h-3 w-3 mr-1" />
                            Expires: {new Date(consent.expires_at).toLocaleDateString()}
                          </Badge>
                        )}
                        {!consent.expires_at && (
                          <Badge variant="outline" className="text-xs">
                            Indefinite
                          </Badge>
                        )}
                      </div>

                      <p className="text-xs text-muted-foreground">
                        Granted {consent.consent_date
                          ? formatDistanceToNow(new Date(consent.consent_date), { addSuffix: true })
                          : formatDistanceToNow(new Date(consent.created_at), { addSuffix: true })}
                      </p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Sent Requests */}
      {sentRequests.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Send className="h-5 w-5" />
              Sent Consent Requests
              <Badge variant="secondary">{sentRequests.length}</Badge>
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {sentRequests.map((request: any) => (
                <div key={request.id} className="p-3 border rounded-lg">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="font-medium">
                        {request.senior?.name || 'Patient'}
                      </p>
                      <p className="text-sm text-muted-foreground">
                        Scope: {request.scope?.replace(/_/g, ' ')}
                      </p>
                    </div>
                    <Badge
                      variant={
                        request.status === 'approved' ? 'default' :
                        request.status === 'denied' ? 'destructive' :
                        'secondary'
                      }
                    >
                      {request.status}
                    </Badge>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
};
