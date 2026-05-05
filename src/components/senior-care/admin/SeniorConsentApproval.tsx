import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Checkbox } from '@/components/ui/checkbox';
import { useToast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';
import { Shield, Check, X, Clock, AlertCircle } from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';

interface ConsentRequest {
  id: string;
  senior_id: string;
  caregiver_id: string;
  consent_status: 'pending' | 'approved' | 'denied' | 'revoked';
  access_level: 'basic' | 'standard' | 'full';
  data_categories: string[];
  approved_at?: string;
  revoked_at?: string;
  notes?: string;
  created_at: string;
  caregiver_profile?: {
    first_name?: string;
    last_name?: string;
    contact_email?: string;
  };
  senior_profile?: {
    first_name?: string;
    last_name?: string;
    contact_email?: string;
  };
}

const DATA_CATEGORIES = [
  { id: 'demographics', label: 'Demographics' },
  { id: 'vitals', label: 'Vital Signs' },
  { id: 'medications', label: 'Medications' },
  { id: 'conditions', label: 'Medical Conditions' },
  { id: 'appointments', label: 'Appointments' },
  { id: 'lab_results', label: 'Lab Results' },
  { id: 'imaging', label: 'Imaging Reports' },
  { id: 'allergies', label: 'Allergies' },
];

export const SeniorConsentApproval: React.FC = () => {
  const { toast } = useToast();
  const { user } = useAuth();
  const [requests, setRequests] = useState<ConsentRequest[]>([]);
  const [loading, setLoading] = useState(false);
  const [processingId, setProcessingId] = useState<string | null>(null);

  useEffect(() => {
    fetchConsentRequests();
  }, [user]);

  const fetchConsentRequests = async () => {
    if (!user) return;

    try {
      setLoading(true);
      
      // Fetch consent requests using only senior_consent_management table
      const { data: consentsData, error: consentsError } = await supabase
        .from('senior_consent_management')
        .select('id, senior_id, caregiver_id, senior_name, senior_contact_email, consent_status, access_level, data_categories, notes, created_at, approved_at, revoked_at, care_plan_type')
        .order('created_at', { ascending: false });

      if (consentsError) throw consentsError;

      if (!consentsData || consentsData.length === 0) {
        setRequests([]);
        return;
      }

      // Get unique caregiver IDs to fetch their profiles
      const caregiverIds = [...new Set(consentsData.map(c => c.caregiver_id).filter(Boolean))];
      
      // Fetch caregiver profiles from profiles table (not auth.users)
      let caregiverProfiles: any[] = [];
      if (caregiverIds.length > 0) {
        const { data: profilesData } = await supabase
          .from('profiles')
          .select('id, first_name, last_name, contact_email')
          .in('id', caregiverIds);
        
        caregiverProfiles = profilesData || [];
      }

      // Format requests with embedded data and fetched profiles
      const formattedRequests = consentsData.map((consent: any) => {
        const caregiverProfile = caregiverProfiles.find(p => p.id === consent.caregiver_id);
        
        return {
          ...consent,
          senior_profile: {
            first_name: consent.senior_name?.split(' ')[0] || '',
            last_name: consent.senior_name?.split(' ').slice(1).join(' ') || '',
            contact_email: consent.senior_contact_email || '',
          },
          caregiver_profile: caregiverProfile ? {
            first_name: caregiverProfile.first_name || '',
            last_name: caregiverProfile.last_name || '',
            contact_email: caregiverProfile.contact_email || '',
          } : {
            first_name: consent.doctor_first_name || '',
            last_name: consent.doctor_last_name || '',
            contact_email: '',
          },
        };
      });

      setRequests(formattedRequests as any);
    } catch (error: any) {
      console.error('[CONSENT-QUERY] SeniorConsentApproval.fetchConsentRequests:', error);
      toast({
        title: 'Error',
        description: 'Failed to load consent requests. Please try again.',
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  };

  const handleUpdateConsent = async (
    requestId: string,
    status: 'approved' | 'denied' | 'revoked',
    accessLevel?: 'basic' | 'standard' | 'full',
    dataCategories?: string[]
  ) => {
    try {
      setProcessingId(requestId);
      const updateData: any = {
        consent_status: status,
      };

      if (status === 'approved') {
        updateData.approved_at = new Date().toISOString();
        if (accessLevel) updateData.access_level = accessLevel;
        if (dataCategories) updateData.data_categories = dataCategories;
      } else if (status === 'revoked') {
        updateData.revoked_at = new Date().toISOString();
      }

      const { error } = await supabase
        .from('senior_consent_management')
        .update(updateData)
        .eq('id', requestId);

      if (error) throw error;

      toast({
        title: 'Success',
        description: `Consent ${status} successfully`,
      });

      fetchConsentRequests();
    } catch (error: any) {
      toast({
        title: 'Error',
        description: error.message,
        variant: 'destructive',
      });
    } finally {
      setProcessingId(null);
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'approved':
        return <Badge className="bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200"><Check className="h-3 w-3 mr-1" />Approved</Badge>;
      case 'denied':
        return <Badge className="bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200"><X className="h-3 w-3 mr-1" />Denied</Badge>;
      case 'revoked':
        return <Badge className="bg-orange-100 text-orange-800 dark:bg-orange-900 dark:text-orange-200"><AlertCircle className="h-3 w-3 mr-1" />Revoked</Badge>;
      case 'pending':
        return <Badge className="bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200"><Clock className="h-3 w-3 mr-1" />Pending</Badge>;
      default:
        return <Badge variant="secondary">{status}</Badge>;
    }
  };

  const getAccessLevelBadge = (level: string) => {
    switch (level) {
      case 'full':
        return <Badge variant="default">Full Access</Badge>;
      case 'standard':
        return <Badge variant="secondary">Standard Access</Badge>;
      case 'basic':
        return <Badge variant="outline">Basic Access</Badge>;
      default:
        return <Badge variant="outline">{level}</Badge>;
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Shield className="h-5 w-5" />
          Senior Consent Management
        </CardTitle>
        <CardDescription>
          View and manage caregiver access consent requests
        </CardDescription>
      </CardHeader>
      <CardContent>
        {loading ? (
          <p className="text-sm text-muted-foreground">Loading consent requests...</p>
        ) : requests.length === 0 ? (
          <p className="text-sm text-muted-foreground">No consent requests found</p>
        ) : (
          <div className="space-y-4">
            {requests.map((request) => (
              <div
                key={request.id}
                className="p-4 rounded-lg border bg-card space-y-3"
              >
                <div className="flex items-start justify-between gap-4">
                  <div className="flex-1 space-y-1">
                    <div className="flex items-center gap-2">
                      <p className="font-medium">
                        {request.senior_profile?.first_name} {request.senior_profile?.last_name}
                      </p>
                      {getStatusBadge(request.consent_status)}
                      {getAccessLevelBadge(request.access_level)}
                    </div>
                    <p className="text-sm text-muted-foreground">
                      Senior: {request.senior_profile?.contact_email}
                    </p>
                    <p className="text-sm text-muted-foreground">
                      Caregiver: {request.caregiver_profile?.first_name} {request.caregiver_profile?.last_name} ({request.caregiver_profile?.contact_email})
                    </p>
                    <p className="text-xs text-muted-foreground">
                      Requested: {new Date(request.created_at).toLocaleString()}
                    </p>
                    {request.approved_at && (
                      <p className="text-xs text-muted-foreground">
                        Approved: {new Date(request.approved_at).toLocaleString()}
                      </p>
                    )}
                  </div>
                </div>

                {request.data_categories && request.data_categories.length > 0 && (
                  <div className="space-y-2">
                    <p className="text-sm font-medium">Approved Data Categories:</p>
                    <div className="flex flex-wrap gap-2">
                      {request.data_categories.map((category) => (
                        <Badge key={category} variant="secondary" className="text-xs">
                          {DATA_CATEGORIES.find(c => c.id === category)?.label || category}
                        </Badge>
                      ))}
                    </div>
                  </div>
                )}

                {request.consent_status === 'pending' && (
                  <div className="flex gap-2 pt-2">
                    <Button
                      size="sm"
                      onClick={() => handleUpdateConsent(request.id, 'approved', 'standard', ['demographics', 'vitals'])}
                      disabled={processingId === request.id}
                    >
                      <Check className="h-4 w-4 mr-1" />
                      Approve
                    </Button>
                    <Button
                      size="sm"
                      variant="destructive"
                      onClick={() => handleUpdateConsent(request.id, 'denied')}
                      disabled={processingId === request.id}
                    >
                      <X className="h-4 w-4 mr-1" />
                      Deny
                    </Button>
                  </div>
                )}

                {request.consent_status === 'approved' && (
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => handleUpdateConsent(request.id, 'revoked')}
                    disabled={processingId === request.id}
                  >
                    <AlertCircle className="h-4 w-4 mr-1" />
                    Revoke Access
                  </Button>
                )}
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
};
