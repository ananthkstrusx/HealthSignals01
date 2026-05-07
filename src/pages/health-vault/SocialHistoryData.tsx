
import React, { memo } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { Card, CardContent } from '@/components/ui/card';
import { Activity } from 'lucide-react';
import { HealthMobileLayout } from '@/components/health/HealthMobileLayout';
import SocialHistoryTab from '@/components/social-history/SocialHistoryTab';

const SocialHistoryData = () => {
  const { user } = useAuth();

  if (!user) {
    return (
      <HealthMobileLayout
        title="Social History"
        description="Manage your lifestyle and social health factors"
        icon={Activity}
      >
        <Card>
          <CardContent className="p-6">
            <div className="text-center py-10">
              <h2 className="text-lg font-semibold">User Authentication Required</h2>
              <p className="text-muted-foreground">Please sign in to access your social history.</p>
            </div>
          </CardContent>
        </Card>
      </HealthMobileLayout>
    );
  }

  return (
    <HealthMobileLayout
      title="Social History"
      description="Track lifestyle factors that impact your health and wellness"
      icon={Activity}
      badges={[
        { label: 'Lifestyle Factors', variant: 'secondary', icon: Activity },
        { label: 'Private', variant: 'outline' }
      ]}
    >
      <Card>
        <CardContent className="p-6">
          <SocialHistoryTab />
        </CardContent>
      </Card>
    </HealthMobileLayout>
  );
};

export default SocialHistoryData;
