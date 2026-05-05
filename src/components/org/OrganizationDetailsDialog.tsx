
import React from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Calendar, Users, Building2, Activity, Mail } from 'lucide-react';
import { format } from 'date-fns';

interface Organization {
  id: string;
  name: string;
  access_code: string;
  created_at: string;
  updated_at: string;
  member_count?: number;
}

interface OrganizationDetailsDialogProps {
  organization: Organization | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export const OrganizationDetailsDialog: React.FC<OrganizationDetailsDialogProps> = ({
  organization,
  open,
  onOpenChange
}) => {
  if (!organization) return null;

  const getStatusBadge = (memberCount: number) => {
    if (memberCount === 0) return { variant: 'destructive' as const, label: 'Empty' };
    if (memberCount < 5) return { variant: 'outline' as const, label: 'Small' };
    if (memberCount < 20) return { variant: 'default' as const, label: 'Medium' };
    return { variant: 'secondary' as const, label: 'Large' };
  };

  const status = getStatusBadge(organization.member_count || 0);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-4xl max-h-[90vh] w-[95vw] sm:w-full">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Building2 className="h-5 w-5" />
            Organization Details
          </DialogTitle>
        </DialogHeader>
        
        <ScrollArea className="max-h-[75vh] pr-4">
          <div className="space-y-6">
            {/* Basic Information */}
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Basic Information</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="text-sm font-medium text-muted-foreground">Organization Name</label>
                    <p className="font-medium break-words">{organization.name}</p>
                  </div>
                  <div>
                    <label className="text-sm font-medium text-muted-foreground">Organization ID</label>
                    <p className="font-mono text-sm bg-muted px-2 py-1 rounded break-all">{organization.id}</p>
                  </div>
                </div>
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="text-sm font-medium text-muted-foreground">Access Code</label>
                    <p className="font-mono bg-muted px-2 py-1 rounded">{organization.access_code}</p>
                  </div>
                  <div>
                    <label className="text-sm font-medium text-muted-foreground">Status</label>
                    <div>
                      <Badge variant={status.variant}>{status.label}</Badge>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Statistics */}
            <Card>
              <CardHeader>
                <CardTitle className="text-lg flex items-center gap-2">
                  <Activity className="h-5 w-5" />
                  Statistics
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div className="text-center">
                    <div className="text-2xl font-bold text-primary">{organization.member_count || 0}</div>
                    <div className="text-sm text-muted-foreground">Total Members</div>
                  </div>
                  <div className="text-center">
                    <div className="text-2xl font-bold text-green-600">
                      {organization.member_count && organization.member_count > 0 ? 'Active' : 'Inactive'}
                    </div>
                    <div className="text-sm text-muted-foreground">Status</div>
                  </div>
                  <div className="text-center">
                    <div className="text-2xl font-bold text-blue-600">
                      {Math.floor((Date.now() - new Date(organization.created_at).getTime()) / (1000 * 60 * 60 * 24))}
                    </div>
                    <div className="text-sm text-muted-foreground">Days Active</div>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Timeline */}
            <Card>
              <CardHeader>
                <CardTitle className="text-lg flex items-center gap-2">
                  <Calendar className="h-5 w-5" />
                  Timeline
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="flex items-center justify-between py-2 border-l-2 border-green-500 pl-4">
                  <div>
                    <p className="font-medium">Organization Created</p>
                    <p className="text-sm text-muted-foreground">
                      {format(new Date(organization.created_at), 'PPP')} at {format(new Date(organization.created_at), 'p')}
                    </p>
                  </div>
                  <Badge variant="outline">Created</Badge>
                </div>
                
                <div className="flex items-center justify-between py-2 border-l-2 border-blue-500 pl-4">
                  <div>
                    <p className="font-medium">Last Updated</p>
                    <p className="text-sm text-muted-foreground">
                      {format(new Date(organization.updated_at), 'PPP')} at {format(new Date(organization.updated_at), 'p')}
                    </p>
                  </div>
                  <Badge variant="outline">Updated</Badge>
                </div>
              </CardContent>
            </Card>
          </div>
        </ScrollArea>

        {/* Actions - Fixed at bottom */}
        <div className="flex flex-col sm:flex-row justify-end gap-2 pt-4 border-t">
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Close
          </Button>
          <Button>
            <Mail className="h-4 w-4 mr-2" />
            Contact Organization
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
};
