import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Checkbox } from '@/components/ui/checkbox';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { useToast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { Shield, Check, X, Eye, AlertCircle, Heart, Calendar, MessageSquare, Mail, Phone } from 'lucide-react';

interface ConsentRequest {
  id: string;
  senior_id: string;
  senior_name?: string;
  caregiver_id: string;
  consent_status: 'pending' | 'approved' | 'denied' | 'revoked';
  access_level: 'basic' | 'standard' | 'full';
  data_categories: string[];
  notes?: string;
  created_at: string;
  approved_at?: string;
  caregiver_profile?: {
    first_name?: string;
    last_name?: string;
    contact_email?: string;
  };
}

const DATA_CATEGORY_LABELS: Record<string, string> = {
  demographics: '👤 Demographics',
  vitals: '❤️ Vital Signs',
  medications: '💊 Medications',
  conditions: '🩺 Medical Conditions',
  appointments: '📅 Appointments',
  lab_results: '🔬 Lab Results',
  imaging: '🩻 Imaging Reports',
  allergies: '⚠️ Allergies',
};

export const SeniorConsentCenter: React.FC = () => {
  const { toast } = useToast();
  const { user } = useAuth();
  const [requests, setRequests] = useState<ConsentRequest[]>([]);
  const [enrolledSeniors, setEnrolledSeniors] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [selectedRequest, setSelectedRequest] = useState<ConsentRequest | null>(null);
  const [modifiedCategories, setModifiedCategories] = useState<string[]>([]);
  const [isSuperUser, setIsSuperUser] = useState(false);

  useEffect(() => {
    checkIfSuperUser();
    fetchConsentRequests();
    fetchEnrolledSeniors();
  }, [user]);

  const checkIfSuperUser = async () => {
    if (!user) return;
    try {
      const { data, error } = await supabase.rpc('is_admin_or_super_user');
      if (error) throw error;
      setIsSuperUser(!!data);
    } catch (error: any) {
      console.error('[CONSENT-QUERY] SeniorConsentCenter.checkIfSuperUser:', error);
      setIsSuperUser(false);
    }
  };

  const fetchEnrolledSeniors = async () => {
    if (!user) return;
    try {
      const { data, error } = await supabase
        .from('senior_consent_management')
        .select('id, senior_id, senior_name, senior_contact_email, senior_contact_phone, care_plan_type, created_at')
        .eq('consent_status', 'draft')
        .order('created_at', { ascending: false });
      
      if (error) throw error;
      setEnrolledSeniors(data || []);
    } catch (error: any) {
      console.error('[CONSENT-QUERY] SeniorConsentCenter.fetchEnrolledSeniors:', error);
    }
  };

  const fetchConsentRequests = async () => {
    if (!user) return;

    try {
      setLoading(true);

      // Load current user's profile for email/phone matching
      const { data: myProfile } = await supabase
        .from('profiles')
        .select('id, contact_email, contact_phone')
        .eq('id', user.id)
        .maybeSingle();

      // Claim pending invites addressed to this user's email/phone
      if (myProfile) {
        const orMatch = [
          myProfile.contact_email ? `senior_contact_email.eq.${myProfile.contact_email}` : '',
          myProfile.contact_phone ? `senior_contact_phone.eq.${myProfile.contact_phone}` : '',
        ]
          .filter(Boolean)
          .join(',');

        if (orMatch) {
          await supabase
            .from('senior_consent_management')
            .update({ senior_id: user.id })
            .is('senior_id', null)
            .or(orMatch);
        }
      }

      // Now fetch all requests tied to this user (by id or by contact)
      const orFilters = [
        `senior_id.eq.${user.id}`,
        myProfile?.contact_email ? `senior_contact_email.eq.${myProfile.contact_email}` : '',
        myProfile?.contact_phone ? `senior_contact_phone.eq.${myProfile.contact_phone}` : '',
      ]
        .filter(Boolean)
        .join(',');

      const query = supabase
        .from('senior_consent_management')
        .select('id, senior_id, caregiver_id, senior_name, senior_contact_email, senior_contact_phone, consent_status, access_level, data_categories, consent_channel, notes, created_at, approved_at, revoked_at, care_plan_type')
        .order('created_at', { ascending: false });

      const { data: consentsData, error: consentsError } = orFilters
        ? await query.or(orFilters)
        : await query.eq('senior_id', user.id);


      if (consentsError) throw consentsError;

      if (!consentsData || consentsData.length === 0) {
        setRequests([]);
        return;
      }

      // Fetch caregiver profiles
      const caregiverIds = [...new Set(consentsData.map(c => c.caregiver_id))];
      const { data: profilesData } = await supabase
        .from('profiles')
        .select('id, first_name, last_name, contact_email')
        .in('id', caregiverIds);

      const formattedRequests = consentsData.map((consent: any) => ({
        ...consent,
        caregiver_profile: profilesData?.find(p => p.id === consent.caregiver_id) || null,
      }));

      setRequests(formattedRequests);
    } catch (error: any) {
      console.error('[CONSENT-QUERY] SeniorConsentCenter.fetchConsentRequests:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleReviewRequest = (request: ConsentRequest) => {
    setSelectedRequest(request);
    setModifiedCategories(request.data_categories || []);
  };

  const handleApproveConsent = async () => {
    if (!selectedRequest) return;

    try {
      const { error } = await supabase
        .from('senior_consent_management')
        .update({
          consent_status: 'approved',
          approved_at: new Date().toISOString(),
          data_categories: modifiedCategories,
        })
        .eq('id', selectedRequest.id);

      if (error) throw error;

      toast({
        title: '✅ Consent Approved',
        description: 'The care team member now has access to your selected health information.',
      });

      setSelectedRequest(null);
      fetchConsentRequests();
    } catch (error: any) {
      toast({
        title: 'Error',
        description: error.message,
        variant: 'destructive',
      });
    }
  };

  const handleDenyConsent = async () => {
    if (!selectedRequest) return;

    try {
      const { error } = await supabase
        .from('senior_consent_management')
        .update({
          consent_status: 'denied',
        })
        .eq('id', selectedRequest.id);

      if (error) throw error;

      toast({
        title: 'Consent Denied',
        description: 'The access request has been declined.',
      });

      setSelectedRequest(null);
      fetchConsentRequests();
    } catch (error: any) {
      toast({
        title: 'Error',
        description: error.message,
        variant: 'destructive',
      });
    }
  };

  const handleRevokeConsent = async (requestId: string) => {
    try {
      const { error } = await supabase
        .from('senior_consent_management')
        .update({
          consent_status: 'revoked',
          revoked_at: new Date().toISOString(),
        })
        .eq('id', requestId);

      if (error) throw error;

      toast({
        title: 'Access Revoked',
        description: 'The care team member no longer has access to your information.',
      });

      fetchConsentRequests();
    } catch (error: any) {
      toast({
        title: 'Error',
        description: error.message,
        variant: 'destructive',
      });
    }
  };

  const handleSendConsentRequest = async (seniorId: string, channel: 'app' | 'sms' | 'email') => {
    try {
      const { error } = await supabase
        .from('senior_consent_management')
        .update({
          consent_channel: channel,
          consent_status: 'pending',
        })
        .eq('id', seniorId);

      if (error) throw error;

      toast({
        title: '✅ Consent Request Sent',
        description: `Consent request sent via ${channel}. The senior will be notified to review and approve.`,
      });

      fetchEnrolledSeniors();
    } catch (error: any) {
      toast({
        title: 'Error',
        description: error.message,
        variant: 'destructive',
      });
    }
  };

  const pendingRequests = requests.filter(r => r.consent_status === 'pending');
  const activeConsents = requests.filter(r => r.consent_status === 'approved');
  const historicalRequests = requests.filter(r => ['denied', 'revoked'].includes(r.consent_status));

  const handleSuperUserApprove = async (requestId: string) => {
    try {
      const { error } = await supabase
        .from('senior_consent_management')
        .update({
          consent_status: 'approved',
          approved_at: new Date().toISOString(),
        })
        .eq('id', requestId);

      if (error) throw error;

      toast({
        title: '✅ Consent Approved (Super User)',
        description: 'You approved this consent on behalf of the senior.',
      });

      fetchConsentRequests();
      fetchEnrolledSeniors();
    } catch (error: any) {
      toast({
        title: 'Error',
        description: error.message,
        variant: 'destructive',
      });
    }
  };

  return (
    <div className="space-y-6">
      {/* Admin Section - Send Consent Requests */}
      {isSuperUser && enrolledSeniors.length > 0 && (
        <Card className="border-blue-200 dark:border-blue-800">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Shield className="h-5 w-5 text-blue-500" />
              Send Consent Requests (Admin)
              <Badge className="ml-2 bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200">
                {enrolledSeniors.length}
              </Badge>
            </CardTitle>
            <CardDescription>
              Enrolled seniors waiting for consent requests to be sent
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {enrolledSeniors.map((senior) => (
              <div key={senior.id} className="p-4 rounded-lg border bg-card">
                <div className="flex items-start justify-between gap-4 mb-3">
                  <div className="flex-1">
                    <p className="font-semibold text-lg">{senior.senior_name}</p>
                    <p className="text-sm text-muted-foreground">{senior.senior_contact_email}</p>
                    <p className="text-xs text-muted-foreground mt-1">
                      <Calendar className="h-3 w-3 inline mr-1" />
                      Enrolled: {new Date(senior.created_at).toLocaleDateString()}
                    </p>
                  </div>
                  <Badge variant="secondary" className="text-xs">
                    {senior.care_plan_type || 'standard'}
                  </Badge>
                </div>
                <div className="flex flex-wrap gap-2">
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => handleSendConsentRequest(senior.id, 'app')}
                  >
                    <MessageSquare className="h-4 w-4 mr-2" />
                    Send via App
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => handleSendConsentRequest(senior.id, 'email')}
                  >
                    <Mail className="h-4 w-4 mr-2" />
                    Send via Email
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => handleSendConsentRequest(senior.id, 'sms')}
                  >
                    <Phone className="h-4 w-4 mr-2" />
                    Send via SMS
                  </Button>
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      {/* Super User Approval Section */}
      {isSuperUser && pendingRequests.length > 0 && (
        <Card className="border-amber-200 dark:border-amber-800 bg-amber-50/50 dark:bg-amber-950/50">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Shield className="h-5 w-5 text-amber-600" />
              Super User Approvals
              <Badge className="ml-2 bg-amber-100 text-amber-800 dark:bg-amber-900 dark:text-amber-200">
                {pendingRequests.length}
              </Badge>
            </CardTitle>
            <CardDescription>
              Approve consents on behalf of seniors (administrative override)
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {pendingRequests.map((request) => (
              <div key={request.id} className="p-4 rounded-lg border-2 border-amber-300 dark:border-amber-700 bg-card">
                <div className="flex items-start justify-between gap-4 mb-3">
                  <div className="flex-1">
                    <p className="font-semibold text-lg">{request.senior_name || 'Unknown Senior'}</p>
                    <p className="text-sm text-muted-foreground">
                      Requested by: {request.caregiver_profile?.first_name} {request.caregiver_profile?.last_name}
                    </p>
                    <p className="text-xs text-muted-foreground mt-1">
                      <Calendar className="h-3 w-3 inline mr-1" />
                      {new Date(request.created_at).toLocaleDateString()}
                    </p>
                  </div>
                  <Badge className="bg-amber-100 text-amber-800 dark:bg-amber-900 dark:text-amber-200">
                    Admin Mode
                  </Badge>
                </div>

                <div className="flex flex-wrap gap-2 mb-3">
                  {request.data_categories?.map((category) => (
                    <Badge key={category} variant="outline" className="text-xs">
                      {DATA_CATEGORY_LABELS[category] || category}
                    </Badge>
                  ))}
                </div>

                <Button
                  size="sm"
                  className="w-full bg-gradient-to-r from-green-500 to-emerald-500 hover:from-green-600 hover:to-emerald-600"
                  onClick={() => handleSuperUserApprove(request.id)}
                >
                  <Check className="h-4 w-4 mr-2" />
                  Approve on Behalf of Senior
                </Button>
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      {/* Header */}
      <Card className="bg-gradient-to-r from-violet-50 to-purple-50 dark:from-violet-950 dark:to-purple-950 border-violet-200 dark:border-violet-800">
        <CardHeader>
          <CardTitle className="text-2xl flex items-center gap-2">
            <Heart className="h-6 w-6 text-violet-600 dark:text-violet-400" />
            Your Consent Center
          </CardTitle>
          <CardDescription className="text-base">
            💜 <strong>Your care is always in your control.</strong> Review and manage who can access your health information.
          </CardDescription>
        </CardHeader>
      </Card>

      {/* Pending Requests */}
      {pendingRequests.length > 0 && (
        <Card className="border-orange-200 dark:border-orange-800">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <AlertCircle className="h-5 w-5 text-orange-500" />
              Pending Consent Requests
              <Badge className="ml-2 bg-orange-100 text-orange-800 dark:bg-orange-900 dark:text-orange-200">
                {pendingRequests.length}
              </Badge>
            </CardTitle>
            <CardDescription>
              These care team members are requesting access to your health information
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {pendingRequests.map((request) => (
              <div key={request.id} className="p-4 rounded-lg border-2 border-orange-200 dark:border-orange-800 bg-card">
                <div className="flex items-start justify-between gap-4 mb-3">
                  <div className="flex-1">
                    <p className="font-semibold text-lg">
                      {request.caregiver_profile?.first_name} {request.caregiver_profile?.last_name}
                    </p>
                    <p className="text-sm text-muted-foreground">
                      {request.caregiver_profile?.contact_email}
                    </p>
                    <p className="text-xs text-muted-foreground mt-1">
                      <Calendar className="h-3 w-3 inline mr-1" />
                      Requested: {new Date(request.created_at).toLocaleDateString()}
                    </p>
                  </div>
                  <Badge variant="secondary" className="text-xs">
                    {request.access_level} access
                  </Badge>
                </div>

                <div className="flex flex-wrap gap-2 mb-3">
                  {request.data_categories?.map((category) => (
                    <Badge key={category} variant="outline" className="text-xs">
                      {DATA_CATEGORY_LABELS[category] || category}
                    </Badge>
                  ))}
                </div>

                {request.notes && (
                  <p className="text-sm text-muted-foreground italic mb-3 p-2 bg-muted rounded">
                    "{request.notes}"
                  </p>
                )}

                <Dialog>
                  <DialogTrigger asChild>
                    <Button
                      size="sm"
                      variant="outline"
                      className="w-full"
                      onClick={() => handleReviewRequest(request)}
                    >
                      <Eye className="h-4 w-4 mr-2" />
                      Review Request
                    </Button>
                  </DialogTrigger>
                  <DialogContent className="max-w-2xl">
                    <DialogHeader>
                      <DialogTitle className="flex items-center gap-2">
                        <Shield className="h-5 w-5 text-violet-600" />
                        Review Consent Request
                      </DialogTitle>
                      <DialogDescription>
                        Review and modify what information you'd like to share
                      </DialogDescription>
                    </DialogHeader>

                    <div className="space-y-4">
                      <Card className="border-violet-200 dark:border-violet-800">
                        <CardHeader className="pb-3">
                          <CardTitle className="text-base">Care Team Member</CardTitle>
                        </CardHeader>
                        <CardContent>
                          <p className="font-medium">
                            {selectedRequest?.caregiver_profile?.first_name} {selectedRequest?.caregiver_profile?.last_name}
                          </p>
                          <p className="text-sm text-muted-foreground">
                            {selectedRequest?.caregiver_profile?.contact_email}
                          </p>
                        </CardContent>
                      </Card>

                      <Card>
                        <CardHeader className="pb-3">
                          <CardTitle className="text-base">Select Information to Share</CardTitle>
                          <CardDescription>
                            Choose which categories of information you're comfortable sharing
                          </CardDescription>
                        </CardHeader>
                        <CardContent>
                          <div className="grid grid-cols-2 gap-3">
                            {Object.entries(DATA_CATEGORY_LABELS).map(([key, label]) => (
                              <div key={key} className="flex items-center space-x-2">
                                <Checkbox
                                  id={`review-${key}`}
                                  checked={modifiedCategories.includes(key)}
                                  onCheckedChange={(checked) => {
                                    if (checked) {
                                      setModifiedCategories(prev => [...prev, key]);
                                    } else {
                                      setModifiedCategories(prev => prev.filter(c => c !== key));
                                    }
                                  }}
                                />
                                <label
                                  htmlFor={`review-${key}`}
                                  className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70"
                                >
                                  {label}
                                </label>
                              </div>
                            ))}
                          </div>
                        </CardContent>
                      </Card>

                      <div className="flex gap-3 pt-4">
                        <Button
                          variant="destructive"
                          className="flex-1"
                          onClick={handleDenyConsent}
                        >
                          <X className="h-4 w-4 mr-2" />
                          Decline
                        </Button>
                        <Button
                          className="flex-1 bg-gradient-to-r from-violet-500 to-purple-500 hover:from-violet-600 hover:to-purple-600"
                          onClick={handleApproveConsent}
                          disabled={modifiedCategories.length === 0}
                        >
                          <Check className="h-4 w-4 mr-2" />
                          Approve Access
                        </Button>
                      </div>
                    </div>
                  </DialogContent>
                </Dialog>
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      {/* Active Consents */}
      {activeConsents.length > 0 && (
        <Card className="border-green-200 dark:border-green-800">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Check className="h-5 w-5 text-green-500" />
              Active Access Permissions
            </CardTitle>
            <CardDescription>
              These care team members currently have access to your health information
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {activeConsents.map((request) => (
              <div key={request.id} className="p-4 rounded-lg border bg-card">
                <div className="flex items-start justify-between gap-4">
                  <div className="flex-1">
                    <p className="font-medium">
                      {request.caregiver_profile?.first_name} {request.caregiver_profile?.last_name}
                    </p>
                    <p className="text-sm text-muted-foreground">
                      {request.caregiver_profile?.contact_email}
                    </p>
                    <div className="flex flex-wrap gap-1 mt-2">
                      {request.data_categories?.map((category) => (
                        <Badge key={category} variant="secondary" className="text-xs">
                          {DATA_CATEGORY_LABELS[category] || category}
                        </Badge>
                      ))}
                    </div>
                    <p className="text-xs text-muted-foreground mt-2">
                      Approved: {request.approved_at ? new Date(request.approved_at).toLocaleDateString() : 'N/A'}
                    </p>
                  </div>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => handleRevokeConsent(request.id)}
                  >
                    <AlertCircle className="h-4 w-4 mr-2" />
                    Revoke Access
                  </Button>
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      {/* Empty States */}
      {loading && (
        <Card>
          <CardContent className="py-12 text-center">
            <p className="text-muted-foreground">Loading consent requests...</p>
          </CardContent>
        </Card>
      )}

      {!loading && requests.length === 0 && (
        <Card>
          <CardContent className="py-12 text-center">
            <Shield className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
            <p className="text-lg font-medium mb-2">No Consent Requests Yet</p>
            <p className="text-sm text-muted-foreground">
              When care team members request access to your health information, they'll appear here for your review.
            </p>
          </CardContent>
        </Card>
      )}
    </div>
  );
};
