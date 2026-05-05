import React from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { useConsentRequests } from '@/hooks/useConsentRequests';
import { CheckCircle, XCircle, Clock } from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';

interface PendingConsentRequestsProps {
  userId: string;
}

export const PendingConsentRequests: React.FC<PendingConsentRequestsProps> = ({ userId }) => {
  const { pendingRequests, isLoading, respondToRequest, isResponding } = useConsentRequests(userId);

  if (isLoading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Pending Consent Requests</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground">Loading requests...</p>
        </CardContent>
      </Card>
    );
  }

  if (pendingRequests.length === 0) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Pending Consent Requests</CardTitle>
          <CardDescription>You have no pending access requests</CardDescription>
        </CardHeader>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Clock className="w-5 h-5" />
          Pending Consent Requests
          <Badge variant="secondary">{pendingRequests.length}</Badge>
        </CardTitle>
        <CardDescription>Review and respond to data access requests from your care team</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {pendingRequests.map((request: any) => (
          <div
            key={request.id}
            className="p-4 border rounded-lg space-y-3 bg-card"
          >
            <div className="flex items-start justify-between">
              <div className="space-y-1">
                <p className="font-medium">
                  {request.requester?.email || 'Care Team Member'}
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
        ))}
      </CardContent>
    </Card>
  );
};
