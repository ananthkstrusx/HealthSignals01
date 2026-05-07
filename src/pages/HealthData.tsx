
import React, { memo } from 'react';
import { HealthMobileLayout } from '@/components/health/HealthMobileLayout';
import HealthDataForm from '@/components/healthData/HealthDataForm';
import { Activity, Smartphone } from 'lucide-react';

const HealthData = () => {
  return (
    <HealthMobileLayout
      title="Health Data Collection"
      description="Monitor and track your vital health metrics in real-time"
      icon={Activity}
      badges={[
        { label: 'Real-time', variant: 'secondary', icon: Smartphone }
      ]}
    >
      <HealthDataForm />
    </HealthMobileLayout>
  );
};

export default HealthData;
