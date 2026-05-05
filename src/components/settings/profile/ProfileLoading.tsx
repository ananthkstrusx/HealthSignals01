
import React from 'react';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card';

const ProfileLoading: React.FC = () => {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Patient Profile</CardTitle>
        <CardDescription>Loading your profile information...</CardDescription>
      </CardHeader>
      <CardContent className="flex justify-center p-6">
        <div className="animate-pulse h-40 w-full bg-muted rounded"></div>
      </CardContent>
    </Card>
  );
};

export default ProfileLoading;
