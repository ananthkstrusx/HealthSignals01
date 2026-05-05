import React, { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { AlertCircle, CheckCircle, XCircle, Clock, User } from 'lucide-react';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { formatDistanceToNow } from 'date-fns';

interface PasswordResetRequest {
  id: string;
  user_email: string;
  user_id: string | null;
  requested_at: string;
  status: 'pending' | 'completed' | 'rejected';
  notes: string | null;
  completed_at: string | null;
  rejected_at: string | null;
}

interface PasswordResetQueueProps {
  onPasswordReset?: (userId: string, email: string) => void;
}

export const PasswordResetQueue: React.FC<PasswordResetQueueProps> = ({ onPasswordReset }) => {
  const [requests, setRequests] = useState<PasswordResetRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [processingId, setProcessingId] = useState<string | null>(null);
  const [noteInputs, setNoteInputs] = useState<Record<string, string>>({});
  const { toast } = useToast();

  useEffect(() => {
    fetchRequests();
  }, []);

  const fetchRequests = async () => {
    try {
      const { data, error } = await supabase
        .from('password_reset_requests')
        .select('*')
        .order('requested_at', { ascending: false });

      if (error) throw error;
      setRequests((data || []) as PasswordResetRequest[]);
    } catch (error: any) {
      console.error('Error fetching password reset requests:', error);
      toast({
        title: 'Error',
        description: 'Failed to load password reset requests',
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  };

  const handleMarkCompleted = async (requestId: string, notes?: string) => {
    try {
      setProcessingId(requestId);
      
      const { error } = await supabase
        .from('password_reset_requests')
        .update({
          status: 'completed',
          completed_at: new Date().toISOString(),
          notes: notes || null,
        })
        .eq('id', requestId);

      if (error) throw error;

      toast({
        title: 'Request Completed',
        description: 'Password reset request marked as completed',
      });

      await fetchRequests();
    } catch (error: any) {
      console.error('Error marking request as completed:', error);
      toast({
        title: 'Error',
        description: 'Failed to update request status',
        variant: 'destructive',
      });
    } finally {
      setProcessingId(null);
    }
  };

  const handleReject = async (requestId: string, notes?: string) => {
    try {
      setProcessingId(requestId);
      
      const { error } = await supabase
        .from('password_reset_requests')
        .update({
          status: 'rejected',
          rejected_at: new Date().toISOString(),
          notes: notes || null,
        })
        .eq('id', requestId);

      if (error) throw error;

      toast({
        title: 'Request Rejected',
        description: 'Password reset request marked as rejected',
      });

      await fetchRequests();
    } catch (error: any) {
      console.error('Error rejecting request:', error);
      toast({
        title: 'Error',
        description: 'Failed to update request status',
        variant: 'destructive',
      });
    } finally {
      setProcessingId(null);
    }
  };

  const handleResetPassword = (request: PasswordResetRequest) => {
    if (onPasswordReset && request.user_id) {
      onPasswordReset(request.user_id, request.user_email);
    }
  };

  const pendingRequests = requests.filter(r => r.status === 'pending');
  const processedRequests = requests.filter(r => r.status !== 'pending');

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'pending':
        return <Badge variant="secondary"><Clock className="w-3 h-3 mr-1" />Pending</Badge>;
      case 'completed':
        return <Badge variant="default"><CheckCircle className="w-3 h-3 mr-1" />Completed</Badge>;
      case 'rejected':
        return <Badge variant="destructive"><XCircle className="w-3 h-3 mr-1" />Rejected</Badge>;
      default:
        return <Badge variant="outline">{status}</Badge>;
    }
  };

  if (loading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Password Reset Requests</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground">Loading requests...</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      {/* Pending Requests */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <AlertCircle className="h-5 w-5 text-warning" />
            Pending Password Reset Requests
            {pendingRequests.length > 0 && (
              <Badge variant="secondary">{pendingRequests.length}</Badge>
            )}
          </CardTitle>
          <CardDescription>
            Users who cannot receive password reset emails and need admin assistance
          </CardDescription>
        </CardHeader>
        <CardContent>
          {pendingRequests.length === 0 ? (
            <Alert>
              <CheckCircle className="h-4 w-4" />
              <AlertDescription>
                No pending password reset requests. Great job!
              </AlertDescription>
            </Alert>
          ) : (
            <div className="space-y-4">
              {pendingRequests.map(request => (
                <Card key={request.id}>
                  <CardContent className="pt-6">
                    <div className="space-y-4">
                      <div className="flex items-start justify-between">
                        <div className="space-y-1">
                          <div className="flex items-center gap-2">
                            <User className="h-4 w-4 text-muted-foreground" />
                            <p className="font-medium">{request.user_email}</p>
                            {getStatusBadge(request.status)}
                          </div>
                          <p className="text-sm text-muted-foreground">
                            Requested {formatDistanceToNow(new Date(request.requested_at), { addSuffix: true })}
                          </p>
                          {!request.user_id && (
                            <Badge variant="outline" className="text-xs">
                              User account not found
                            </Badge>
                          )}
                        </div>
                      </div>

                      <div className="space-y-2">
                        <Label htmlFor={`notes-${request.id}`}>Admin Notes (optional)</Label>
                        <Textarea
                          id={`notes-${request.id}`}
                          placeholder="Add notes about this request..."
                          value={noteInputs[request.id] || ''}
                          onChange={(e) => setNoteInputs({ ...noteInputs, [request.id]: e.target.value })}
                          rows={2}
                        />
                      </div>

                      <div className="flex gap-2">
                        {request.user_id && onPasswordReset && (
                          <Button
                            onClick={() => handleResetPassword(request)}
                            disabled={processingId === request.id}
                            size="sm"
                          >
                            Reset Password
                          </Button>
                        )}
                        <Button
                          onClick={() => handleMarkCompleted(request.id, noteInputs[request.id])}
                          disabled={processingId === request.id}
                          variant="outline"
                          size="sm"
                        >
                          <CheckCircle className="w-4 h-4 mr-1" />
                          Mark Completed
                        </Button>
                        <Button
                          onClick={() => handleReject(request.id, noteInputs[request.id])}
                          disabled={processingId === request.id}
                          variant="outline"
                          size="sm"
                        >
                          <XCircle className="w-4 h-4 mr-1" />
                          Reject
                        </Button>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Processed Requests History */}
      {processedRequests.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Recent History</CardTitle>
            <CardDescription>
              Recently processed password reset requests
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {processedRequests.slice(0, 10).map(request => (
                <div key={request.id} className="flex items-center justify-between py-2 border-b last:border-0">
                  <div className="space-y-1">
                    <p className="text-sm font-medium">{request.user_email}</p>
                    <p className="text-xs text-muted-foreground">
                      {request.status === 'completed' 
                        ? `Completed ${formatDistanceToNow(new Date(request.completed_at!), { addSuffix: true })}`
                        : `Rejected ${formatDistanceToNow(new Date(request.rejected_at!), { addSuffix: true })}`
                      }
                    </p>
                    {request.notes && (
                      <p className="text-xs text-muted-foreground italic">{request.notes}</p>
                    )}
                  </div>
                  {getStatusBadge(request.status)}
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
};
