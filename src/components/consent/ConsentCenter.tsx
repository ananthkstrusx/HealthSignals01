import React, { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Shield, Send, Clock, CheckCircle, XCircle, Users } from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { useConsentRequests } from '@/hooks/useConsentRequests';
import { ConsentRequestDialog } from './ConsentRequestDialog';
import { formatDistanceToNow } from 'date-fns';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';

export const ConsentCenter: React.FC = () => {
  const { user } = useAuth();
  const [showRequestDialog, setShowRequestDialog] = useState(false);
  const [selectedSenior, setSelectedSenior] = useState<{ id: string; name: string } | null>(null);

  const { 
    pendingRequests, 
    sentRequests, 
    isLoading,
    respondToRequest,
    isResponding 
  } = useConsentRequests(user?.id);

  // Fetch seniors for care team member to send requests to
  const { data: seniors = [] } = useQuery({
    queryKey: ['available-seniors', user?.id],
    queryFn: async () => {
      if (!user) return [];

      // Get all senior care team relationships where this user is a provider
      const { data: careTeam, error } = await supabase
        .from('senior_care_team')
        .select(`
          senior_id,
          senior:senior_id (
            id,
            email
          )
        `)
        .eq('care_provider_id', user.id);

      if (error) {
        console.error('Error fetching seniors:', error);
        return [];
      }

      // Get profiles for the seniors
      const seniorIds = careTeam?.map(ct => ct.senior_id) || [];
      if (seniorIds.length === 0) return [];

      const { data: profiles } = await supabase
        .from('profiles')
        .select('id, first_name, last_name, contact_email')
        .in('id', seniorIds);

      return profiles?.map(p => ({
        id: p.id,
        name: `${p.first_name || ''} ${p.last_name || ''}`.trim() || p.contact_email || 'Senior',
        email: p.contact_email
      })) || [];
    },
    enabled: !!user
  });

  // Fetch active consents granted by the user (senior view)
  const { data: grantedConsents = [] } = useQuery({
    queryKey: ['granted-consents', user?.id],
    queryFn: async () => {
      if (!user) return [];

      const { data, error } = await supabase
        .from('consent_requests')
        .select('*')
        .eq('senior_id', user.id)
        .eq('status', 'approved')
        .order('created_at', { ascending: false });

      if (error) throw error;

      // Get profiles for requesters
      const requesterIds = data?.map(d => d.requester_id) || [];
      if (requesterIds.length === 0) return data || [];

      const { data: profiles } = await supabase
        .from('profiles')
        .select('id, first_name, last_name')
        .in('id', requesterIds);

      return data?.map(consent => {
        const profile = profiles?.find(p => p.id === consent.requester_id);
        return {
          ...consent,
          requesterName: profile 
            ? `${profile.first_name || ''} ${profile.last_name || ''}`.trim()
            : 'Care Team Member'
        };
      }) || [];
    },
    enabled: !!user
  });

  const handleSendRequest = (senior: any) => {
    setSelectedSenior(senior);
    setShowRequestDialog(true);
  };

  const handleRevokeConsent = async (consentId: string) => {
    const { error } = await supabase
      .from('consent_requests')
      .update({
        status: 'denied',
        responded_at: new Date().toISOString()
      })
      .eq('id', consentId);

    if (!error) {
      window.location.reload(); // Refresh the data
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center p-8">
        <p className="text-muted-foreground">Loading consent center...</p>
      </div>
    );
  }

  return (
    <div className="space-y-6 p-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight flex items-center gap-2">
          <Shield className="w-8 h-8" />
          Consent Center
        </h1>
        <p className="text-muted-foreground mt-2">
          Manage data access permissions and consent requests
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>About Consent Management</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="flex items-start gap-3">
            <Shield className="w-5 h-5 text-primary mt-1" />
            <div>
              <p className="font-medium">You Control Your Data</p>
              <p className="text-sm text-muted-foreground">
                Grant or revoke access to your health information at any time
              </p>
            </div>
          </div>
          <div className="flex items-start gap-3">
            <Clock className="w-5 h-5 text-primary mt-1" />
            <div>
              <p className="font-medium">Time-Limited Access</p>
              <p className="text-sm text-muted-foreground">
                All consent grants have expiration dates for your protection
              </p>
            </div>
          </div>
        </CardContent>
      </Card>

      <Tabs defaultValue="pending" className="w-full">
        <TabsList className="grid w-full grid-cols-3">
          <TabsTrigger value="pending" className="flex items-center gap-2">
            <Clock className="w-4 h-4" />
            Pending Requests
            {pendingRequests.length > 0 && (
              <Badge variant="secondary" className="ml-1">
                {pendingRequests.length}
              </Badge>
            )}
          </TabsTrigger>
          <TabsTrigger value="granted" className="flex items-center gap-2">
            <CheckCircle className="w-4 h-4" />
            Active Consents
          </TabsTrigger>
          <TabsTrigger value="send" className="flex items-center gap-2">
            <Send className="w-4 h-4" />
            Send Requests
          </TabsTrigger>
        </TabsList>

        {/* Pending Requests Tab */}
        <TabsContent value="pending" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Pending Access Requests</CardTitle>
              <CardDescription>
                Review and respond to data access requests from your care team
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {pendingRequests.length === 0 ? (
                <p className="text-sm text-muted-foreground text-center py-8">
                  No pending requests
                </p>
              ) : (
                pendingRequests.map((request: any) => (
                  <div
                    key={request.id}
                    className="p-4 border rounded-lg space-y-3 bg-card"
                  >
                    <div className="flex items-start justify-between">
                      <div className="space-y-1">
                         <p className="font-medium">
                          {request.requester?.name || 'Care Team Member'}
                        </p>
                        <p className="text-sm text-muted-foreground">
                          Requesting: <span className="font-medium">{request.scope.replace(/_/g, ' ')}</span>
                        </p>
                        {request.message && (
                          <p className="text-sm text-muted-foreground italic mt-2">
                            "{request.message}"
                          </p>
                        )}
                        <p className="text-xs text-muted-foreground">
                          Requested {formatDistanceToNow(new Date(request.created_at), { addSuffix: true })}
                        </p>
                      </div>
                    </div>

                    <div className="flex gap-2">
                      <Button
                        size="sm"
                        onClick={() => respondToRequest({ requestId: request.id, approve: true })}
                        disabled={isResponding}
                        className="flex items-center gap-1"
                      >
                        <CheckCircle className="w-4 h-4" />
                        Approve
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => respondToRequest({ requestId: request.id, approve: false })}
                        disabled={isResponding}
                        className="flex items-center gap-1"
                      >
                        <XCircle className="w-4 h-4" />
                        Deny
                      </Button>
                    </div>
                  </div>
                ))
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Active Consents Tab */}
        <TabsContent value="granted" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Active Consent Grants</CardTitle>
              <CardDescription>
                Manage who currently has access to your health data
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {grantedConsents.length === 0 ? (
                <p className="text-sm text-muted-foreground text-center py-8">
                  No active consents granted
                </p>
              ) : (
                grantedConsents.map((consent: any) => (
                  <div
                    key={consent.id}
                    className="p-4 border rounded-lg space-y-3 bg-card"
                  >
                    <div className="flex items-start justify-between">
                      <div className="space-y-1 flex-1">
                        <div className="flex items-center gap-2">
                        <p className="font-medium">
                          {consent.requesterName || 'Care Team Member'}
                        </p>
                          <Badge variant="default">Active</Badge>
                        </div>
                        <p className="text-sm text-muted-foreground">
                          Access: <span className="font-medium">{consent.scope.replace(/_/g, ' ')}</span>
                        </p>
                        <p className="text-xs text-muted-foreground">
                          Granted {formatDistanceToNow(new Date(consent.responded_at || consent.created_at), { addSuffix: true })}
                        </p>
                        {consent.expires_at && (
                          <p className="text-xs text-muted-foreground">
                            Expires {formatDistanceToNow(new Date(consent.expires_at), { addSuffix: true })}
                          </p>
                        )}
                      </div>
                    </div>

                    <Button
                      size="sm"
                      variant="destructive"
                      onClick={() => handleRevokeConsent(consent.id)}
                      className="flex items-center gap-1"
                    >
                      <XCircle className="w-4 h-4" />
                      Revoke Access
                    </Button>
                  </div>
                ))
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Send Requests Tab */}
        <TabsContent value="send" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Request Data Access</CardTitle>
              <CardDescription>
                Send consent requests to seniors in your care
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {seniors.length === 0 ? (
                <p className="text-sm text-muted-foreground text-center py-8">
                  No seniors assigned to you yet
                </p>
              ) : (
                seniors.map((senior: any) => (
                  <div
                    key={senior.id}
                    className="flex items-center justify-between p-4 border rounded-lg"
                  >
                    <div>
                      <p className="font-medium">{senior.name}</p>
                      <p className="text-sm text-muted-foreground">{senior.email}</p>
                    </div>
                    <Button
                      size="sm"
                      onClick={() => handleSendRequest(senior)}
                      className="flex items-center gap-1"
                    >
                      <Send className="w-4 h-4" />
                      Request Access
                    </Button>
                  </div>
                ))
              )}

              {/* Show sent requests */}
              {sentRequests.length > 0 && (
                <div className="mt-6">
                  <h3 className="font-medium mb-3">Sent Requests</h3>
                  <div className="space-y-3">
                    {sentRequests.map((request: any) => (
                      <div
                        key={request.id}
                        className="p-3 border rounded-lg bg-muted/50"
                      >
                        <div className="flex items-center justify-between">
                          <div>
                            <p className="text-sm font-medium">
                              {request.senior?.name || 'Senior'}
                            </p>
                            <p className="text-xs text-muted-foreground">
                              {request.scope.replace(/_/g, ' ')} - {request.status}
                            </p>
                          </div>
                          <Badge variant={
                            request.status === 'approved' ? 'default' :
                            request.status === 'denied' ? 'destructive' :
                            'secondary'
                          }>
                            {request.status}
                          </Badge>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {selectedSenior && (
        <ConsentRequestDialog
          open={showRequestDialog}
          onOpenChange={setShowRequestDialog}
          seniorId={selectedSenior.id}
          seniorName={selectedSenior.name}
        />
      )}
    </div>
  );
};
