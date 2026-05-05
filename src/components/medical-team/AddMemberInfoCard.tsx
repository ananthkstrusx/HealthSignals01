
import React from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { UserPlus, ArrowRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useNavigate } from 'react-router-dom';

export const AddMemberInfoCard: React.FC = () => {
  const navigate = useNavigate();

  return (
    <Card className="border-united-blue-light bg-gradient-to-br from-united-blue-muted/20 to-background">
      <CardHeader className="bg-united-navy/5 border-b border-united-blue-light/30">
        <div className="flex items-center gap-3">
          <UserPlus className="h-6 w-6 text-united-gold" />
          <div>
            <CardTitle className="text-united-navy">Add Medical Team Members</CardTitle>
            <CardDescription>Medical team members are linked to user accounts in your organization. To add new team members, first create user accounts in Organization Members.</CardDescription>
          </div>
        </div>
      </CardHeader>
      <CardContent className="pt-4">
        <div className="flex flex-col gap-3">
          <div className="space-y-2">
            <p className="text-sm font-medium text-united-navy">To add new team members:</p>
            <ol className="text-xs text-muted-foreground list-decimal list-inside space-y-1 ml-2">
              <li>Go to Organization → Members</li>
              <li>Add users individually or use bulk import (CSV/Excel)</li>
              <li>Users will automatically appear in the Medical Team</li>
            </ol>
          </div>
          <Button 
            onClick={() => navigate('/org/members')}
            variant="outline"
            className="w-full flex items-center justify-center gap-2 border-united-navy text-united-navy hover:bg-united-navy hover:text-white"
          >
            Go to Organization Members
            <ArrowRight className="h-4 w-4" />
          </Button>
        </div>
      </CardContent>
    </Card>
  );
};
