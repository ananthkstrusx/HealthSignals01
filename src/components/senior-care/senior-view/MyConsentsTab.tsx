import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { Shield, Clock, CheckCircle, XCircle, Calendar, User, FileText } from 'lucide-react';
import { format, formatDistanceToNow } from 'date-fns';
import { useToast } from '@/hooks/use-toast';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { useSecurePermissions } from '@/hooks/useSecurePermissions';

interface ConsentRequest {
  id: string;
  senior_name: string;
  consent_status: string;
  consent_channel: string;
  created_at: string;
  approved_at: string | null;
  caregiver_id: string;
  access_level: string;
  notes: string | null;
  doctor_first_name?: string | null;
  doctor_last_name?: string | null;
}

export const MyConsentsTab: React.FC = () => {
  const [consents, setConsents] = useState<ConsentRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedConsent, setSelectedConsent] = useState<ConsentRequest | null>(null);
  const [showDialog, setShowDialog] = useState(false);
  const { user } = useAuth();
  const { toast } = useToast();
  const { hasRole } = useSecurePermissions(user?.id);
  const isSuperUser = hasRole('super_user');

  useEffect(() => {
    fetchConsents();

    // Real-time subscription
    const channel = supabase
      .channel('my-consents-changes')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'senior_consent_management'
        },
        () => {
          fetchConsents();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [user]);

  const fetchConsents = async () => {
    if (!user) return;

    try {
      let query = supabase
        .from('senior_consent_management')
        .select('*')
        .order('created_at', { ascending: false });

      // If not super user, filter by email
      if (!isSuperUser) {
        query = query.eq('senior_contact_email', user.email);
      }

      const { data, error } = await query;

      if (error) throw error;
      setConsents(data || []);
    } catch (error) {
      console.error('Error fetching consents:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleConsentAction = async (consentId: string, action: 'approved' | 'declined') => {
    try {
      const updateData: any = {
        consent_status: action
      };

      if (action === 'approved') {
        updateData.approved_at = new Date().toISOString();
      }

      const { error } = await supabase
        .from('senior_consent_management')
        .update(updateData)
        .eq('id', consentId);

      if (error) throw error;

      toast({
        title: action === 'approved' ? "Consent Approved" : "Consent Declined",
        description: action === 'approved' 
          ? "Care team now has access to your data" 
          : "Access request has been declined",
      });

      setShowDialog(false);
      setSelectedConsent(null);
      fetchConsents();
    } catch (error) {
      console.error('Error updating consent:', error);
      toast({
        title: "Error",
        description: "Failed to update consent",
        variant: "destructive"
      });
    }
  };

  const openConsentDialog = (consent: ConsentRequest) => {
    setSelectedConsent(consent);
    setShowDialog(true);
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'approved':
        return (
          <Badge className="bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200 flex items-center gap-1">
            <CheckCircle className="h-3 w-3" />
            Approved
          </Badge>
        );
      case 'pending':
        return (
          <Badge className="bg-orange-100 text-orange-800 dark:bg-orange-900 dark:text-orange-200 flex items-center gap-1">
            <Clock className="h-3 w-3" />
            Pending
          </Badge>
        );
      case 'declined':
        return (
          <Badge className="bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200 flex items-center gap-1">
            <XCircle className="h-3 w-3" />
            Declined
          </Badge>
        );
      default:
        return <Badge variant="outline">{status}</Badge>;
    }
  };

  const dataCategories = [
    'Demographics',
    'Vital Signs',
    'Medications',
    'Medical Conditions',
    'Appointments',
    'Allergies'
  ];

  if (loading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Shield className="h-5 w-5" />
            My Consents
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-center py-8 text-muted-foreground">Loading consent requests...</div>
        </CardContent>
      </Card>
    );
  }

  const pendingConsents = consents.filter(c => c.consent_status === 'pending');
  const approvedConsents = consents.filter(c => c.consent_status === 'approved');

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Shield className="h-6 w-6 text-primary" />
            {isSuperUser ? 'All Senior Consent Requests' : 'Senior Consent Management'}
          </CardTitle>
          <CardDescription>
            {isSuperUser 
              ? 'View and manage all consent requests in the system'
              : 'View and manage caregiver access consent requests'
            }
          </CardDescription>
          {isSuperUser && (
            <Badge className="mt-2 bg-united-navy/10 text-united-navy dark:bg-united-navy/50 dark:text-white w-fit">
              Super User Mode - Viewing All Consents
            </Badge>
          )}
        </CardHeader>
        <CardContent className="space-y-6">
          {/* Pending Consents */}
          {pendingConsents.length > 0 && (
            <div className="space-y-4">
              <h3 className="text-lg font-semibold flex items-center gap-2">
                <Clock className="h-5 w-5 text-orange-600" />
                Pending Requests ({pendingConsents.length})
              </h3>
              {pendingConsents.map((consent) => (
                <div
                  key={consent.id}
                  className="border border-orange-200 dark:border-orange-800 rounded-lg p-4 bg-orange-50/50 dark:bg-orange-950/20 space-y-3"
                >
                  <div className="flex items-start justify-between">
                    <div className="space-y-1">
                      {getStatusBadge(consent.consent_status)}
                      <p className="text-sm font-semibold text-foreground mt-2">
                        {consent.senior_name || 'Not provided'}
                      </p>
                      {(consent.doctor_first_name || consent.doctor_last_name) && (
                        <p className="text-sm text-muted-foreground flex items-center gap-1">
                          <User className="h-3 w-3" />
                          <span className="font-medium">Caregiver:</span> Dr. {consent.doctor_first_name} {consent.doctor_last_name}
                        </p>
                      )}
                      <p className="text-xs text-muted-foreground flex items-center gap-1">
                        <Calendar className="h-3 w-3" />
                        Requested: {format(new Date(consent.created_at), 'MMM d, yyyy, h:mm a')}
                      </p>
                    </div>
                    <Badge variant="secondary">{consent.access_level || 'Standard Access'}</Badge>
                  </div>

                  <div>
                    <p className="text-sm font-medium mb-2">Approved Data Categories:</p>
                    <div className="flex flex-wrap gap-2">
                      {dataCategories.map((category) => (
                        <Badge key={category} variant="outline" className="text-xs">
                          {category}
                        </Badge>
                      ))}
                    </div>
                  </div>

                  {consent.notes && (
                    <div className="bg-muted/50 rounded p-2">
                      <p className="text-xs text-muted-foreground flex items-start gap-1">
                        <FileText className="h-3 w-3 mt-0.5" />
                        <span>{consent.notes}</span>
                      </p>
                    </div>
                  )}

                  <div className="flex gap-2 pt-2">
                    <Button
                      onClick={() => openConsentDialog(consent)}
                      className="bg-green-600 hover:bg-green-700 text-white"
                      size="sm"
                    >
                      <CheckCircle className="h-4 w-4 mr-1" />
                      Approve
                    </Button>
                    <Button
                      onClick={() => handleConsentAction(consent.id, 'declined')}
                      variant="destructive"
                      size="sm"
                    >
                      <XCircle className="h-4 w-4 mr-1" />
                      Deny
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Approved Consents */}
          {approvedConsents.length > 0 && (
            <div className="space-y-4">
              <h3 className="text-lg font-semibold flex items-center gap-2">
                <CheckCircle className="h-5 w-5 text-green-600" />
                Approved Consents ({approvedConsents.length})
              </h3>
              {approvedConsents.map((consent) => (
                <div
                  key={consent.id}
                  className="border border-green-200 dark:border-green-800 rounded-lg p-4 bg-green-50/50 dark:bg-green-950/20 space-y-2"
                >
                  <div className="flex items-start justify-between">
                    <div className="space-y-1">
                      {getStatusBadge(consent.consent_status)}
                      <p className="text-sm font-semibold text-foreground mt-2">
                        {consent.senior_name || 'Not provided'}
                      </p>
                      {(consent.doctor_first_name || consent.doctor_last_name) && (
                        <p className="text-sm text-muted-foreground flex items-center gap-1">
                          <User className="h-3 w-3" />
                          <span className="font-medium">Caregiver:</span> Dr. {consent.doctor_first_name} {consent.doctor_last_name}
                        </p>
                      )}
                      <p className="text-xs text-muted-foreground">
                        Approved: {consent.approved_at ? formatDistanceToNow(new Date(consent.approved_at), { addSuffix: true }) : 'N/A'}
                      </p>
                    </div>
                    <Badge variant="secondary">{consent.access_level || 'Standard Access'}</Badge>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* No Consents */}
          {consents.length === 0 && (
            <div className="text-center py-12 text-muted-foreground">
              <Shield className="h-16 w-16 mx-auto mb-4 opacity-20" />
              <p className="text-lg font-medium">No consent requests</p>
              <p className="text-sm">Consent requests from your care team will appear here</p>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Approval Dialog */}
      <Dialog open={showDialog} onOpenChange={setShowDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <CheckCircle className="h-5 w-5 text-green-600" />
              {isSuperUser ? 'Approve Consent on Behalf of Senior' : 'Approve Care Team Access'}
            </DialogTitle>
            <DialogDescription>
              {isSuperUser 
                ? `You are approving access for ${selectedConsent?.senior_name} to share data with ${selectedConsent?.doctor_first_name} ${selectedConsent?.doctor_last_name}.`
                : `You are about to grant ${selectedConsent?.doctor_first_name} ${selectedConsent?.doctor_last_name} access to your health data.`
              }
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="rounded-lg bg-muted/50 p-4 space-y-2">
              <p className="text-sm font-medium">Data that will be shared:</p>
              <div className="flex flex-wrap gap-2">
                {dataCategories.map((category) => (
                  <Badge key={category} variant="outline" className="text-xs">
                    {category}
                  </Badge>
                ))}
              </div>
            </div>
            <p className="text-sm text-muted-foreground">
              By approving this request, you authorize the care team to view your health information for the purpose of providing better care and support.
            </p>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowDialog(false)}>
              Cancel
            </Button>
            <Button
              onClick={() => selectedConsent && handleConsentAction(selectedConsent.id, 'approved')}
              className="bg-green-600 hover:bg-green-700 text-white"
            >
              <CheckCircle className="h-4 w-4 mr-2" />
              Approve Access
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};
