
import React from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Users } from 'lucide-react';

export const EmptyStateCard: React.FC = () => {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Users className="h-5 w-5" />
          Page Access Consent Management
        </CardTitle>
        <CardDescription>
          Manage medical team access to different areas of your health data
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="text-center py-8">
          <Users className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
          <h3 className="text-lg font-medium mb-2">No Medical Team Members</h3>
          <p className="text-muted-foreground">
            You don't have any assigned medical team members yet.
          </p>
        </div>
      </CardContent>
    </Card>
  );
};
