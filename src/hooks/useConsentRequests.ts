import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';

export interface ConsentRequest {
  id: string;
  senior_id: string;
  requester_id: string;
  scope: string;
  message: string | null;
  status: 'pending' | 'approved' | 'denied' | 'expired';
  notification_methods: string[];
  created_at: string;
  updated_at: string;
  expires_at: string | null;
  responded_at: string | null;
}

export const useConsentRequests = (userId?: string) => {
  const { toast } = useToast();
  const queryClient = useQueryClient();

  // Fetch pending requests for a senior
  const { data: pendingRequests = [], isLoading } = useQuery({
    queryKey: ['consent-requests', userId, 'pending'],
    queryFn: async () => {
      if (!userId) return [];

      const { data, error } = await supabase
        .from('consent_requests')
        .select('*')
        .eq('senior_id', userId)
        .eq('status', 'pending')
        .order('created_at', { ascending: false });

      if (error) throw error;
      
      // Fetch requester profiles
      const requesterIds = data?.map(r => r.requester_id) || [];
      if (requesterIds.length === 0) return data || [];
      
      const { data: profiles } = await supabase
        .from('profiles')
        .select('id, first_name, last_name, contact_email')
        .in('id', requesterIds);
      
      return data?.map(request => {
        const profile = profiles?.find(p => p.id === request.requester_id);
        return {
          ...request,
          requester: {
            id: request.requester_id,
            name: profile 
              ? `${profile.first_name || ''} ${profile.last_name || ''}`.trim()
              : 'Care Team Member',
            email: profile?.contact_email
          }
        };
      }) || [];
    },
    enabled: !!userId
  });

  // Fetch all requests sent by a care team member
  const { data: sentRequests = [] } = useQuery({
    queryKey: ['consent-requests-sent', userId],
    queryFn: async () => {
      if (!userId) return [];

      const { data, error } = await supabase
        .from('consent_requests')
        .select('*')
        .eq('requester_id', userId)
        .order('created_at', { ascending: false });

      if (error) throw error;
      
      // Fetch senior profiles
      const seniorIds = data?.map(r => r.senior_id) || [];
      if (seniorIds.length === 0) return data || [];
      
      const { data: profiles } = await supabase
        .from('profiles')
        .select('id, first_name, last_name, contact_email')
        .in('id', seniorIds);
      
      return data?.map(request => {
        const profile = profiles?.find(p => p.id === request.senior_id);
        return {
          ...request,
          senior: {
            id: request.senior_id,
            name: profile 
              ? `${profile.first_name || ''} ${profile.last_name || ''}`.trim()
              : 'Senior',
            email: profile?.contact_email
          }
        };
      }) || [];
    },
    enabled: !!userId
  });

  // Send a consent request
  const sendRequest = useMutation({
    mutationFn: async ({
      seniorId,
      scope,
      message,
      notificationMethods = ['in_app']
    }: {
      seniorId: string;
      scope: string;
      message?: string;
      notificationMethods?: string[];
    }) => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('Not authenticated');

      const expiresAt = new Date();
      expiresAt.setDate(expiresAt.getDate() + 7); // Expires in 7 days

      const { data, error } = await supabase
        .from('consent_requests')
        .insert({
          senior_id: seniorId,
          requester_id: user.id,
          scope,
          message,
          notification_methods: notificationMethods,
          expires_at: expiresAt.toISOString()
        })
        .select()
        .single();

      if (error) throw error;

      // Send notifications via edge function
      if (notificationMethods.includes('email') || notificationMethods.includes('sms')) {
        await supabase.functions.invoke('send-consent-notification', {
          body: {
            requestId: data.id,
            seniorId,
            notificationMethods
          }
        });
      }

      return data;
    },
    onSuccess: () => {
      toast({
        title: 'Request Sent',
        description: 'Consent request has been sent to the senior'
      });
      queryClient.invalidateQueries({ queryKey: ['consent-requests-sent'] });
    },
    onError: (error: any) => {
      toast({
        title: 'Error',
        description: error.message || 'Failed to send consent request',
        variant: 'destructive'
      });
    }
  });

  // Respond to a consent request (approve/deny)
  const respondToRequest = useMutation({
    mutationFn: async ({
      requestId,
      approve
    }: {
      requestId: string;
      approve: boolean;
    }) => {
      const { data, error } = await supabase
        .from('consent_requests')
        .update({
          status: approve ? 'approved' : 'denied',
          responded_at: new Date().toISOString()
        })
        .eq('id', requestId)
        .select()
        .single();

      if (error) throw error;

      // Bridge: on approval, auto-create a patient_medical_team_consents row
      if (approve && data) {
        const { error: consentError } = await supabase
          .from('patient_medical_team_consents')
          .upsert({
            patient_id: data.senior_id,
            medical_team_member_id: data.requester_id,
            consent_granted: true,
            consent_type: 'full_access',
            data_categories: ['health_data', 'ai_analysis', 'vitals', 'biomarkers'],
            ai_service_key: data.scope || null,
            grantee_role: 'physician',
            consent_date: new Date().toISOString(),
            revoked_date: null,
            expires_at: data.expires_at || null,
          })
          .select()
          .single();

        if (consentError) {
          console.error('Error creating consent record on approval:', consentError);
        }
      }

      return data;
    },
    onSuccess: (_, variables) => {
      toast({
        title: variables.approve ? 'Request Approved' : 'Request Denied',
        description: variables.approve 
          ? 'Access has been granted to the care team member'
          : 'Access request has been denied'
      });
      queryClient.invalidateQueries({ queryKey: ['consent-requests'] });
      queryClient.invalidateQueries({ queryKey: ['patient-consent'] });
      queryClient.invalidateQueries({ queryKey: ['consents-granted-to-me'] });
    },
    onError: (error: any) => {
      toast({
        title: 'Error',
        description: error.message || 'Failed to respond to request',
        variant: 'destructive'
      });
    }
  });

  return {
    pendingRequests,
    sentRequests,
    isLoading,
    sendRequest: sendRequest.mutate,
    isSendingRequest: sendRequest.isPending,
    respondToRequest: respondToRequest.mutate,
    isResponding: respondToRequest.isPending
  };
};
