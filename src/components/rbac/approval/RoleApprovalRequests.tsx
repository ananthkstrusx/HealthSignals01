import React, { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { 
  Table, 
  TableBody, 
  TableCell, 
  TableHead, 
  TableHeader, 
  TableRow 
} from '@/components/ui/table';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { CheckCircle2, XCircle, Clock, AlertCircle, User, ArrowRight } from 'lucide-react';
import { useRoleApprovals } from '@/hooks/useRoleApprovals';
import { Skeleton } from '@/components/ui/skeleton';
import { format } from 'date-fns';

export const RoleApprovalRequests: React.FC = () => {
  const { 
    approvalRequests, 
    loading, 
    approveRequest, 
    rejectRequest 
  } = useRoleApprovals();
  
  const [selectedRequest, setSelectedRequest] = useState<any>(null);
  const [showDialog, setShowDialog] = useState(false);
  const [actionType, setActionType] = useState<'approve' | 'reject'>('approve');
  const [processing, setProcessing] = useState(false);

  const pendingRequests = approvalRequests.filter(r => r.status === 'pending');
  const approvedRequests = approvalRequests.filter(r => r.status === 'approved');
  const rejectedRequests = approvalRequests.filter(r => r.status === 'rejected');

  const handleAction = async () => {
    if (!selectedRequest) return;
    
    setProcessing(true);
    const success = actionType === 'approve' 
      ? await approveRequest(selectedRequest.id)
      : await rejectRequest(selectedRequest.id);
    
    setProcessing(false);
    
    if (success) {
      setShowDialog(false);
      setSelectedRequest(null);
    }
  };

  const openActionDialog = (request: any, type: 'approve' | 'reject') => {
    setSelectedRequest(request);
    setActionType(type);
    setShowDialog(true);
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'pending':
        return (
          <Badge variant="outline" className="bg-yellow-100 text-yellow-800 border-yellow-200">
            <Clock className="h-3 w-3 mr-1" />
            Pending
          </Badge>
        );
      case 'approved':
        return (
          <Badge variant="outline" className="bg-green-100 text-green-800 border-green-200">
            <CheckCircle2 className="h-3 w-3 mr-1" />
            Approved
          </Badge>
        );
      case 'rejected':
        return (
          <Badge variant="outline" className="bg-red-100 text-red-800 border-red-200">
            <XCircle className="h-3 w-3 mr-1" />
            Rejected
          </Badge>
        );
      default:
        return null;
    }
  };

  const getRoleBadge = (role: string) => (
    <Badge variant="secondary" className="capitalize">
      {role.replace('_', ' ')}
    </Badge>
  );

  const RequestsTable = ({ requests }: { requests: any[] }) => (
    <Table>
      <TableHeader>
        <TableRow className="bg-muted/50">
          <TableHead>User</TableHead>
          <TableHead>Role Change</TableHead>
          <TableHead>Requested By</TableHead>
          <TableHead>Date</TableHead>
          <TableHead>Status</TableHead>
          <TableHead>Actions</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {requests.length > 0 ? (
          requests.map((request) => (
            <TableRow key={request.id}>
              <TableCell>
                <div className="flex items-center gap-2">
                  <User className="h-4 w-4 text-muted-foreground" />
                  <div>
                    <div className="font-medium text-sm">User ID: {request.user_id.slice(0, 8)}...</div>
                  </div>
                </div>
              </TableCell>
              <TableCell>
                <div className="flex items-center gap-2">
                  {request.previous_role && getRoleBadge(request.previous_role)}
                  <ArrowRight className="h-4 w-4 text-muted-foreground" />
                  {getRoleBadge(request.requested_role)}
                </div>
              </TableCell>
              <TableCell>
                <div className="text-sm">ID: {request.requested_by.slice(0, 8)}...</div>
              </TableCell>
              <TableCell>
                <div className="text-sm text-muted-foreground">
                  {format(new Date(request.created_at), 'MMM d, yyyy HH:mm')}
                </div>
              </TableCell>
              <TableCell>{getStatusBadge(request.status)}</TableCell>
              <TableCell>
                {request.status === 'pending' && (
                  <div className="flex gap-2">
                    <Button
                      size="sm"
                      variant="default"
                      onClick={() => openActionDialog(request, 'approve')}
                      className="bg-green-600 hover:bg-green-700"
                    >
                      <CheckCircle2 className="h-3 w-3 mr-1" />
                      Approve
                    </Button>
                    <Button
                      size="sm"
                      variant="destructive"
                      onClick={() => openActionDialog(request, 'reject')}
                    >
                      <XCircle className="h-3 w-3 mr-1" />
                      Reject
                    </Button>
                  </div>
                )}
                {request.status === 'approved' && request.reviewed_at && (
                  <div className="text-xs text-muted-foreground">
                    {format(new Date(request.reviewed_at), 'MMM d, yyyy')}
                  </div>
                )}
                {request.status === 'rejected' && request.reviewed_at && (
                  <div className="text-xs text-muted-foreground">
                    {format(new Date(request.reviewed_at), 'MMM d, yyyy')}
                  </div>
                )}
              </TableCell>
            </TableRow>
          ))
        ) : (
          <TableRow>
            <TableCell colSpan={6} className="text-center py-8 text-muted-foreground">
              No requests found
            </TableCell>
          </TableRow>
        )}
      </TableBody>
    </Table>
  );

  if (loading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-12 w-full" />
        <Skeleton className="h-64 w-full" />
      </div>
    );
  }

  return (
    <>
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="flex items-center gap-2">
                <AlertCircle className="h-5 w-5 text-primary" />
                Role Approval Requests
              </CardTitle>
              <CardDescription>
                Review and manage role change requests requiring approval
              </CardDescription>
            </div>
            <div className="flex gap-2">
              <Badge variant="outline" className="bg-yellow-100 text-yellow-800 border-yellow-200">
                {pendingRequests.length} Pending
              </Badge>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <Tabs defaultValue="pending" className="w-full">
            <TabsList className="grid w-full grid-cols-3">
              <TabsTrigger value="pending" className="flex items-center gap-2">
                <Clock className="h-4 w-4" />
                Pending ({pendingRequests.length})
              </TabsTrigger>
              <TabsTrigger value="approved" className="flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4" />
                Approved ({approvedRequests.length})
              </TabsTrigger>
              <TabsTrigger value="rejected" className="flex items-center gap-2">
                <XCircle className="h-4 w-4" />
                Rejected ({rejectedRequests.length})
              </TabsTrigger>
            </TabsList>
            <TabsContent value="pending" className="mt-4">
              <RequestsTable requests={pendingRequests} />
            </TabsContent>
            <TabsContent value="approved" className="mt-4">
              <RequestsTable requests={approvedRequests} />
            </TabsContent>
            <TabsContent value="rejected" className="mt-4">
              <RequestsTable requests={rejectedRequests} />
            </TabsContent>
          </Tabs>
        </CardContent>
      </Card>

      <Dialog open={showDialog} onOpenChange={setShowDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {actionType === 'approve' ? 'Approve' : 'Reject'} Role Change Request
            </DialogTitle>
            <DialogDescription>
              {actionType === 'approve' 
                ? 'Are you sure you want to approve this role change? The new role will be applied immediately.'
                : 'Are you sure you want to reject this role change request?'}
            </DialogDescription>
          </DialogHeader>
          
          {selectedRequest && (
            <div className="space-y-4 py-4">
              <div className="flex items-center gap-2">
                <span className="text-sm font-medium">Role Change:</span>
                <div className="flex items-center gap-2">
                  {selectedRequest.previous_role && getRoleBadge(selectedRequest.previous_role)}
                  <ArrowRight className="h-4 w-4 text-muted-foreground" />
                  {getRoleBadge(selectedRequest.requested_role)}
                </div>
              </div>
              
              {selectedRequest.justification && (
                <div className="space-y-2">
                  <span className="text-sm font-medium">Justification:</span>
                  <p className="text-sm text-muted-foreground bg-muted p-3 rounded-lg">
                    {selectedRequest.justification}
                  </p>
                </div>
              )}
            </div>
          )}

          <DialogFooter>
            <Button 
              variant="outline" 
              onClick={() => setShowDialog(false)}
              disabled={processing}
            >
              Cancel
            </Button>
            <Button 
              onClick={handleAction}
              disabled={processing}
              variant={actionType === 'approve' ? 'default' : 'destructive'}
            >
              {processing ? 'Processing...' : (actionType === 'approve' ? 'Approve' : 'Reject')}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
};
