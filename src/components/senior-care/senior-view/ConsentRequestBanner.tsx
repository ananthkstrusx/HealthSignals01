import React, { useState, useEffect } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Badge } from '@/components/ui/badge';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/hooks/use-toast';
import { Shield, CheckCircle, XCircle, AlertCircle, User } from 'lucide-react';
import { useSecurePermissions } from '@/hooks/useSecurePermissions';

interface ConsentRequest {
  id: string;
  caregiver_id: string;
  senior_name: string;
  data_categories: string[];
  notes: string;
  created_at: string;
  consent_channel: string;
  requester_first_name: string;
  requester_last_name: string;
}

export const ConsentRequestBanner: React.FC = () => {
  const [requests, setRequests] = useState<ConsentRequest[]>([]);
  const [selectedRequest, setSelectedRequest] = useState<ConsentRequest | null>(null);
  const [loading, setLoading] = useState(false);
  const { user } = useAuth();
  const { toast } = useToast();
  const { hasRole } = useSecurePermissions(user?.id);
  const isSuperUser = hasRole('super_user');

  useEffect(() => {
    if (!isSuperUser) fetchConsentRequests();
  }, [user, isSuperUser]);

  const fetchConsentRequests = async () => {
    if (!user) return;

    try {
      const { data, error } = await supabase
        .from('senior_consent_management')
        .select('id, caregiver_id, senior_name, data_categories, notes, created_at, consent_channel, consent_status, senior_id, senior_contact_email')
        .eq('consent_status', 'pending')
        .or(`senior_id.eq.${user.id},senior_contact_email.eq.${user.email}`)
        .order('created_at', { ascending: false });

      if (error) throw error;
      
      const formattedData = (data || []).map((item: any) => ({
        ...item,
        requester_first_name: item.doctor_first_name || '',
        requester_last_name: item.doctor_last_name || '',
      }));

      setRequests(formattedData);
    } catch (error) {
      console.error('Error fetching consent requests:', error);
    }
  };

  const handleResponse = async (requestId: string, approved: boolean) => {
    setLoading(true);
    try {
      const { error } = await supabase
        .from('senior_consent_management')
        .update({
          consent_status: approved ? 'approved' : 'declined',
          senior_id: user?.id,
          updated_at: new Date().toISOString(),
        })
        .eq('id', requestId);

      if (error) throw error;

      toast({
        title: approved ? '✅ Consent Approved' : '❌ Consent Declined',
        description: approved
          ? 'You have approved access to your care team.'
          : 'You have declined this consent request.',
      });

      setSelectedRequest(null);
      fetchConsentRequests();
    } catch (error: any) {
      toast({
        title: 'Error',
        description: error.message,
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  };

  if (requests.length === 0) return null;

  return (
    <>
      <Card className="border-violet-200 dark:border-violet-800 bg-gradient-to-r from-violet-50 to-purple-50 dark:from-violet-950 dark:to-purple-950">
        <CardContent className="p-4">
          <div className="flex items-center gap-3">
            <Shield className="h-6 w-6 text-violet-600 dark:text-violet-400 flex-shrink-0" />
            <div className="flex-1">
              <h3 className="font-semibold text-slate-800 dark:text-slate-100">
                New Care Team Request{requests.length > 1 ? 's' : ''}
              </h3>
              <p className="text-sm text-slate-600 dark:text-slate-400">
                You have {requests.length} pending consent request{requests.length > 1 ? 's' : ''} to review
              </p>
            </div>
            <Button
              onClick={() => setSelectedRequest(requests[0])}
              className="bg-violet-600 hover:bg-violet-700"
            >
              Review
            </Button>
          </div>
        </CardContent>
      </Card>

      <Dialog open={!!selectedRequest} onOpenChange={(open) => !open && setSelectedRequest(null)}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Shield className="h-5 w-5 text-violet-600" />
              Consent Request
            </DialogTitle>
            <DialogDescription>
              Review and respond to this care team access request
            </DialogDescription>
          </DialogHeader>

          {selectedRequest && (
            <div className="space-y-4">
              <div className="bg-muted/50 rounded-lg p-4 space-y-3">
                <div className="flex items-center gap-2">
                  <User className="h-4 w-4 text-muted-foreground" />
                  <span className="font-medium">
                    Dr. {selectedRequest.requester_first_name} {selectedRequest.requester_last_name}
                  </span>
                </div>
                
                <div className="text-sm text-muted-foreground">
                  <p className="font-medium mb-2">Requested Access:</p>
                  <div className="flex flex-wrap gap-1">
                    {selectedRequest.data_categories?.map((category) => (
                      <Badge key={category} variant="secondary" className="text-xs">
                        {category.replace(/_/g, ' ')}
                      </Badge>
                    ))}
                  </div>
                </div>

                {selectedRequest.notes && (
                  <div className="text-sm">
                    <p className="font-medium mb-1">Purpose:</p>
                    <p className="text-muted-foreground">{selectedRequest.notes}</p>
                  </div>
                )}
              </div>

              <div className="bg-blue-50 dark:bg-blue-950/30 rounded-lg p-3 text-sm">
                <div className="flex gap-2">
                  <AlertCircle className="h-4 w-4 text-blue-600 dark:text-blue-400 flex-shrink-0 mt-0.5" />
                  <p className="text-blue-900 dark:text-blue-200">
                    💜 <strong>Your care, your choice.</strong> You can revoke access at any time from your Consent Center.
                  </p>
                </div>
              </div>

              <div className="flex gap-3">
                <Button
                  variant="outline"
                  className="flex-1"
                  onClick={() => handleResponse(selectedRequest.id, false)}
                  disabled={loading}
                >
                  <XCircle className="h-4 w-4 mr-2" />
                  Decline
                </Button>
                <Button
                  className="flex-1 bg-violet-600 hover:bg-violet-700"
                  onClick={() => handleResponse(selectedRequest.id, true)}
                  disabled={loading}
                >
                  <CheckCircle className="h-4 w-4 mr-2" />
                  {loading ? 'Processing...' : 'Approve & Join'}
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
};
