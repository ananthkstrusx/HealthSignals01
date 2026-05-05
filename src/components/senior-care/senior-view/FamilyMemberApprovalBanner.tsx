import React, { useState, useEffect } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Badge } from '@/components/ui/badge';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/hooks/use-toast';
import { Users, CheckCircle, XCircle, AlertCircle, User, Mail, Phone } from 'lucide-react';
import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';

interface FamilyApprovalRequest {
  id: string;
  senior_id: string;
  family_member_id: string;
  requested_by: string;
  approval_status: string;
  requested_permissions: {
    name?: string;
    email?: string;
    relationship?: string;
    can_view_medical_records?: boolean;
    can_book_appointments?: boolean;
    can_receive_updates?: boolean;
    emergency_contact?: boolean;
  };
  created_at: string;
  requester_name?: string;
}

export const FamilyMemberApprovalBanner: React.FC = () => {
  const [requests, setRequests] = useState<FamilyApprovalRequest[]>([]);
  const [selectedRequest, setSelectedRequest] = useState<FamilyApprovalRequest | null>(null);
  const [loading, setLoading] = useState(false);
  const [approvedPermissions, setApprovedPermissions] = useState<{
    can_view_medical_records: boolean;
    can_book_appointments: boolean;
    can_receive_updates: boolean;
    emergency_contact: boolean;
  }>({
    can_view_medical_records: false,
    can_book_appointments: false,
    can_receive_updates: true,
    emergency_contact: false,
  });
  const { user } = useAuth();
  const { toast } = useToast();

  useEffect(() => {
    fetchApprovalRequests();

    // Real-time subscription
    const channel = supabase
      .channel('family-approval-requests')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'senior_family_approvals'
        },
        () => {
          fetchApprovalRequests();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [user]);

  const fetchApprovalRequests = async () => {
    if (!user) return;

    try {
      const { data, error } = await supabase
        .from('senior_family_approvals')
        .select('*, profiles!senior_family_approvals_requested_by_fkey(first_name, last_name)')
        .eq('senior_id', user.id)
        .eq('approval_status', 'pending')
        .order('created_at', { ascending: false });

      if (error) throw error;

      const formattedData = (data || []).map((item: any) => ({
        ...item,
        requester_name: item.profiles 
          ? `${item.profiles.first_name || ''} ${item.profiles.last_name || ''}`.trim() 
          : 'Care Team Member',
      }));

      setRequests(formattedData);
    } catch (error) {
      console.error('Error fetching family approval requests:', error);
    }
  };

  const handleResponse = async (requestId: string, approved: boolean) => {
    setLoading(true);
    try {
      if (approved) {
        const request = requests.find(r => r.id === requestId);
        if (!request) throw new Error('Request not found');

        // Add to senior_family_members table
        const { error: insertError } = await supabase
          .from('senior_family_members' as any)
          .insert({
            senior_id: request.senior_id,
            family_member_name: request.requested_permissions.name || 'Unknown',
            relationship: request.requested_permissions.relationship || 'other',
            contact_email: request.requested_permissions.email,
            contact_phone: null,
            is_primary_contact: false,
            can_receive_alerts: approvedPermissions.can_receive_updates,
          });

        if (insertError) throw insertError;

        // Update approval status
        const { error: updateError } = await supabase
          .from('senior_family_approvals')
          .update({
            approval_status: 'approved',
            approved_at: new Date().toISOString(),
            approved_permissions: approvedPermissions,
          })
          .eq('id', requestId);

        if (updateError) throw updateError;

        toast({
          title: '✅ Family Member Approved',
          description: `${request.requested_permissions.name} has been added to your family circle.`,
        });
      } else {
        // Decline the request
        const { error } = await supabase
          .from('senior_family_approvals')
          .update({
            approval_status: 'rejected',
            approved_at: new Date().toISOString(),
          })
          .eq('id', requestId);

        if (error) throw error;

        toast({
          title: '❌ Request Declined',
          description: 'Family member request has been declined.',
        });
      }

      setSelectedRequest(null);
      fetchApprovalRequests();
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

  const openDialog = (request: FamilyApprovalRequest) => {
    setSelectedRequest(request);
    // Initialize approved permissions from requested permissions
    setApprovedPermissions({
      can_view_medical_records: request.requested_permissions.can_view_medical_records || false,
      can_book_appointments: request.requested_permissions.can_book_appointments || false,
      can_receive_updates: request.requested_permissions.can_receive_updates ?? true,
      emergency_contact: request.requested_permissions.emergency_contact || false,
    });
  };

  if (requests.length === 0) return null;

  return (
    <>
      <Card className="border-blue-200 dark:border-blue-800 bg-gradient-to-r from-blue-50 to-cyan-50 dark:from-blue-950 dark:to-cyan-950">
        <CardContent className="p-4">
          <div className="flex items-center gap-3">
            <Users className="h-6 w-6 text-blue-600 dark:text-blue-400 flex-shrink-0" />
            <div className="flex-1">
              <h3 className="font-semibold text-slate-800 dark:text-slate-100">
                New Family Member Request{requests.length > 1 ? 's' : ''}
              </h3>
              <p className="text-sm text-slate-600 dark:text-slate-400">
                You have {requests.length} pending family member request{requests.length > 1 ? 's' : ''} to review
              </p>
            </div>
            <Button
              onClick={() => openDialog(requests[0])}
              className="bg-blue-600 hover:bg-blue-700"
            >
              Review
            </Button>
          </div>
        </CardContent>
      </Card>

      <Dialog open={!!selectedRequest} onOpenChange={(open) => !open && setSelectedRequest(null)}>
        <DialogContent className="max-w-md max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Users className="h-5 w-5 text-blue-600" />
              Family Member Request
            </DialogTitle>
            <DialogDescription>
              Review and approve this family member request
            </DialogDescription>
          </DialogHeader>

          {selectedRequest && (
            <div className="space-y-4">
              <div className="bg-muted/50 rounded-lg p-4 space-y-3">
                <div className="flex items-center gap-2">
                  <User className="h-4 w-4 text-muted-foreground" />
                  <span className="font-medium">
                    Requested by: {selectedRequest.requester_name}
                  </span>
                </div>

                <div className="border-t pt-3 space-y-2">
                  <div className="flex items-center gap-2">
                    <User className="h-4 w-4 text-muted-foreground" />
                    <div className="flex-1">
                      <p className="font-medium">{selectedRequest.requested_permissions.name}</p>
                      <p className="text-sm text-muted-foreground capitalize">
                        {selectedRequest.requested_permissions.relationship}
                      </p>
                    </div>
                  </div>

                  {selectedRequest.requested_permissions.email && (
                    <div className="flex items-center gap-2 text-sm">
                      <Mail className="h-4 w-4 text-muted-foreground" />
                      <span className="text-muted-foreground">
                        {selectedRequest.requested_permissions.email}
                      </span>
                    </div>
                  )}
                </div>

                <div className="border-t pt-3">
                  <p className="font-medium mb-3 text-sm">Review Permissions:</p>
                  <div className="space-y-3">
                    <div className="flex items-center space-x-2">
                      <Checkbox
                        id="can_view_medical_records"
                        checked={approvedPermissions.can_view_medical_records}
                        onCheckedChange={(checked) =>
                          setApprovedPermissions(prev => ({ 
                            ...prev, 
                            can_view_medical_records: checked as boolean 
                          }))
                        }
                      />
                      <Label htmlFor="can_view_medical_records" className="text-sm cursor-pointer">
                        Can View Medical Records
                      </Label>
                    </div>

                    <div className="flex items-center space-x-2">
                      <Checkbox
                        id="can_book_appointments"
                        checked={approvedPermissions.can_book_appointments}
                        onCheckedChange={(checked) =>
                          setApprovedPermissions(prev => ({ 
                            ...prev, 
                            can_book_appointments: checked as boolean 
                          }))
                        }
                      />
                      <Label htmlFor="can_book_appointments" className="text-sm cursor-pointer">
                        Can Book Appointments
                      </Label>
                    </div>

                    <div className="flex items-center space-x-2">
                      <Checkbox
                        id="can_receive_updates"
                        checked={approvedPermissions.can_receive_updates}
                        onCheckedChange={(checked) =>
                          setApprovedPermissions(prev => ({ 
                            ...prev, 
                            can_receive_updates: checked as boolean 
                          }))
                        }
                      />
                      <Label htmlFor="can_receive_updates" className="text-sm cursor-pointer">
                        Can Receive Updates
                      </Label>
                    </div>

                    <div className="flex items-center space-x-2">
                      <Checkbox
                        id="emergency_contact"
                        checked={approvedPermissions.emergency_contact}
                        onCheckedChange={(checked) =>
                          setApprovedPermissions(prev => ({ 
                            ...prev, 
                            emergency_contact: checked as boolean 
                          }))
                        }
                      />
                      <Label htmlFor="emergency_contact" className="text-sm cursor-pointer">
                        Emergency Contact
                      </Label>
                    </div>
                  </div>
                </div>
              </div>

              <div className="bg-blue-50 dark:bg-blue-950/30 rounded-lg p-3 text-sm">
                <div className="flex gap-2">
                  <AlertCircle className="h-4 w-4 text-blue-600 dark:text-blue-400 flex-shrink-0 mt-0.5" />
                  <p className="text-blue-900 dark:text-blue-200">
                    💙 <strong>Your family, your choice.</strong> You can modify or remove family members at any time.
                  </p>
                </div>
              </div>

              <DialogFooter className="flex-col sm:flex-row gap-2">
                <Button
                  variant="outline"
                  className="w-full sm:w-auto"
                  onClick={() => handleResponse(selectedRequest.id, false)}
                  disabled={loading}
                >
                  <XCircle className="h-4 w-4 mr-2" />
                  Decline
                </Button>
                <Button
                  className="w-full sm:w-auto bg-blue-600 hover:bg-blue-700"
                  onClick={() => handleResponse(selectedRequest.id, true)}
                  disabled={loading}
                >
                  <CheckCircle className="h-4 w-4 mr-2" />
                  {loading ? 'Processing...' : 'Approve & Add'}
                </Button>
              </DialogFooter>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
};
