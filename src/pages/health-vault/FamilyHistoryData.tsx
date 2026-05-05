
import React from 'react';
import { Card } from '@/components/ui/card';
import { useAuth } from '@/contexts/AuthContext';
import { Users } from 'lucide-react';
import { HealthMobileLayout } from '@/components/health/HealthMobileLayout';
import FamilyHistoryTab from '@/components/family-history/FamilyHistoryTab';

const FamilyHistoryData: React.FC = () => {
  const { user } = useAuth();

  if (!user) {
    return (
      <HealthMobileLayout
        title="Family History"
        description="Track health conditions in your family"
        icon={Users}
      >
        <Card className="p-6 text-center">
          <h2 className="text-xl font-semibold mb-2">Authentication Required</h2>
          <p className="text-muted-foreground">Please log in to view your family history data.</p>
        </Card>
      </HealthMobileLayout>
    );
  }

  return (
    <HealthMobileLayout
      title="Family History"
      description="Track health conditions in your family for better healthcare planning"
      icon={Users}
      badges={[
        { label: 'Medical History', variant: 'secondary', icon: Users },
        { label: 'Confidential', variant: 'outline' }
      ]}
    >
      <Card className="p-4">
        <FamilyHistoryTab userId={user?.id} />
      </Card>
    </HealthMobileLayout>
  );
};

export default FamilyHistoryData;
