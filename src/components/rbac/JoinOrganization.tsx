
import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useToast } from '@/components/ui/use-toast';
import { useRBAC } from '@/hooks/useRBAC';

export const JoinOrganization: React.FC = () => {
  const { toast } = useToast();
  const { userOrganization, organizationLoading, joinOrganization } = useRBAC();
  const [accessCode, setAccessCode] = useState('');
  const [isJoining, setIsJoining] = useState(false);
  
  const handleJoinOrganization = async () => {
    if (!accessCode) {
      toast({
        title: 'Error',
        description: 'Please enter an access code',
        variant: 'destructive'
      });
      return;
    }
    
    try {
      setIsJoining(true);
      const success = await joinOrganization(accessCode);
      
      if (success) {
        setAccessCode('');
      }
    } finally {
      setIsJoining(false);
    }
  };
  
  if (organizationLoading) {
    return <Card><CardContent>Loading organization information...</CardContent></Card>;
  }
  
  if (userOrganization) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Organization Membership</CardTitle>
          <CardDescription>
            You are already a member of an organization
          </CardDescription>
        </CardHeader>
        <CardContent>
          <p className="text-center py-4">
            You are currently a member of an organization. If you need to join a different organization, please contact support.
          </p>
        </CardContent>
      </Card>
    );
  }
  
  return (
    <Card>
      <CardHeader>
        <CardTitle>Join Organization</CardTitle>
        <CardDescription>
          Enter the access code provided by your healthcare organization
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="space-y-2">
          <Label htmlFor="access-code">Access Code</Label>
          <Input
            id="access-code"
            value={accessCode}
            onChange={(e) => setAccessCode(e.target.value.toUpperCase())}
            placeholder="Enter access code"
            maxLength={6}
          />
          <p className="text-xs text-muted-foreground">
            The access code is case sensitive and should be 6 characters
          </p>
        </div>
      </CardContent>
      <CardFooter>
        <Button 
          onClick={handleJoinOrganization} 
          disabled={isJoining || !accessCode}
          className="w-full"
        >
          {isJoining ? 'Joining...' : 'Join Organization'}
        </Button>
      </CardFooter>
    </Card>
  );
};
