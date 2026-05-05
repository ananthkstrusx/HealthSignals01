/**
 * AcuVital Pending Consent Requests
 * 
 * Shows patients pending consent requests from clinicians.
 * Allows approval or denial with scope selection.
 */

import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { 
  Bell, 
  Check, 
  X, 
  Clock,
  UserPlus,
  ChevronRight
} from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { getRoleDisplayName, VITAL_CATEGORIES } from '@/services/acuvital/rbacPermissions';
import { AcuVitalConsentEnforcement } from '@/services/acuvital/consentEnforcement';
import { AcuVitalConsentGrantDialog } from './AcuVitalConsentGrantDialog';
import { toast } from 'sonner';
import { formatDistanceToNow } from 'date-fns';

interface ConsentRequest {
  id: string;
  requestor_id: string;
  requestor_role: string;
  requested_consent_type: string;
  requested_categories: string[];
  requested_duration: string;
  request_reason: string | null;
  created_at: string;
  expires_at: string;
  status: string;
}

interface AcuVitalPendingRequestsProps {
  patientId: string;
  variant?: 'alert' | 'full';
}

export function AcuVitalPendingRequests({ 
  patientId, 
  variant = 'full' 
}: AcuVitalPendingRequestsProps) {
  const [requests, setRequests] = useState<ConsentRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [approveDialogOpen, setApproveDialogOpen] = useState(false);
  const [selectedRequest, setSelectedRequest] = useState<ConsentRequest | null>(null);

  useEffect(() => {
    fetchRequests();
  }, [patientId]);

  const fetchRequests = async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from('acuvital_consent_requests')
      .select('*')
      .eq('patient_id', patientId)
      .eq('status', 'pending')
      .order('created_at', { ascending: false });

    if (!error && data) {
      setRequests(data as ConsentRequest[]);
    }
    setLoading(false);
  };

  const handleApprove = (request: ConsentRequest) => {
    setSelectedRequest(request);
    setApproveDialogOpen(true);
  };

  const handleDeny = async (request: ConsentRequest) => {
    const { error } = await supabase
      .from('acuvital_consent_requests')
      .update({
        status: 'denied',
        responded_at: new Date().toISOString(),
      })
      .eq('id', request.id);

    if (error) {
      toast.error('Failed to deny request');
    } else {
      toast.success('Request denied');
      fetchRequests();
    }
  };

  const handleConsentGranted = async () => {
    if (!selectedRequest) return;

    // Update the request status
    await supabase
      .from('acuvital_consent_requests')
      .update({
        status: 'approved',
        responded_at: new Date().toISOString(),
      })
      .eq('id', selectedRequest.id);

    setApproveDialogOpen(false);
    setSelectedRequest(null);
    fetchRequests();
  };

  if (loading) {
    return null;
  }

  if (requests.length === 0) {
    if (variant === 'alert') return null;
    
    return (
      <Card>
        <CardContent className="py-8 text-center">
          <Bell className="h-12 w-12 mx-auto text-muted-foreground/50 mb-3" />
          <p className="text-muted-foreground">No pending access requests</p>
        </CardContent>
      </Card>
    );
  }

  // Alert variant - compact notification
  if (variant === 'alert') {
    return (
      <Alert className="border-amber-500 bg-amber-50">
        <Bell className="h-4 w-4 text-amber-600" />
        <AlertTitle className="text-amber-800">
          {requests.length} pending consent request{requests.length > 1 ? 's' : ''}
        </AlertTitle>
        <AlertDescription className="text-amber-700">
          Healthcare providers are requesting access to your health data.
          <Button variant="link" className="px-1 text-amber-800 underline">
            Review requests
          </Button>
        </AlertDescription>
      </Alert>
    );
  }

  // Full variant - detailed list
  return (
    <Card className="border-amber-200">
      <CardHeader>
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-lg bg-amber-100">
              <Bell className="h-5 w-5 text-amber-600" />
            </div>
            <div>
              <CardTitle className="text-lg">Pending Requests</CardTitle>
              <CardDescription>
                Healthcare providers requesting access to your data
              </CardDescription>
            </div>
          </div>
          <Badge variant="outline" className="border-amber-500 text-amber-700">
            {requests.length} pending
          </Badge>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        {requests.map((request) => (
          <div
            key={request.id}
            className="p-4 rounded-lg border border-amber-200 bg-amber-50/50"
          >
            <div className="flex items-start justify-between">
              <div className="space-y-2">
                <div className="flex items-center gap-2">
                  <UserPlus className="h-4 w-4 text-amber-600" />
                  <span className="font-medium">
                    {getRoleDisplayName(request.requestor_role as any)} requests access
                  </span>
                </div>
                
                <div className="flex flex-wrap gap-1">
                  {request.requested_categories.map((cat) => {
                    const category = VITAL_CATEGORIES.find(c => c.id === cat);
                    return (
                      <Badge key={cat} variant="outline" className="text-xs">
                        {category?.label || cat}
                      </Badge>
                    );
                  })}
                </div>
                
                {request.request_reason && (
                  <p className="text-sm text-muted-foreground">
                    "{request.request_reason}"
                  </p>
                )}
                
                <div className="flex items-center gap-2 text-xs text-muted-foreground">
                  <Clock className="h-3 w-3" />
                  <span>
                    Requested {formatDistanceToNow(new Date(request.created_at), { addSuffix: true })}
                  </span>
                  <span>·</span>
                  <span>
                    Expires {formatDistanceToNow(new Date(request.expires_at), { addSuffix: true })}
                  </span>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => handleDeny(request)}
                  className="text-destructive border-destructive/50"
                >
                  <X className="h-4 w-4 mr-1" />
                  Deny
                </Button>
                <Button
                  size="sm"
                  onClick={() => handleApprove(request)}
                  className="bg-green-600 hover:bg-green-700"
                >
                  <Check className="h-4 w-4 mr-1" />
                  Approve
                </Button>
              </div>
            </div>
          </div>
        ))}
      </CardContent>

      {selectedRequest && (
        <AcuVitalConsentGrantDialog
          open={approveDialogOpen}
          onOpenChange={setApproveDialogOpen}
          patientId={patientId}
          onConsentGranted={handleConsentGranted}
          prefilledGranteeId={selectedRequest.requestor_id}
          prefilledRole={selectedRequest.requestor_role}
          prefilledCategories={selectedRequest.requested_categories}
          prefilledDuration={selectedRequest.requested_duration}
        />
      )}
    </Card>
  );
}

export default AcuVitalPendingRequests;
