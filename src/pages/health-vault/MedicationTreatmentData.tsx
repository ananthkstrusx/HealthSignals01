
import React, { useState } from 'react';
import { Card } from '@/components/ui/card';
import { useAuth } from '@/contexts/AuthContext';
import { Pill, Clock, Clipboard, Stethoscope } from 'lucide-react';
import { HealthMobileLayout } from '@/components/health/HealthMobileLayout';
import { MobileHealthTabs } from '@/components/health/MobileHealthTabs';

import MedicationsTab from '@/components/diagnostic/MedicationsTab';
import PrescriptionsTab from '@/components/medication/tabs/PrescriptionsTab';
import RemindersTab from '@/components/medication/tabs/RemindersTab';
import TreatmentsTab from '@/components/disease-progression/TreatmentsTab';

const MedicationTreatmentData: React.FC = () => {
  const { user } = useAuth();

  if (!user) {
    return (
      <HealthMobileLayout
        title="Medication & Treatment"
        description="Manage your medications, prescriptions, and treatment plans"
        icon={Pill}
      >
        <Card className="p-6 text-center">
          <h2 className="text-xl font-semibold mb-2">Authentication Required</h2>
          <p className="text-muted-foreground">Please log in to view your medication and treatment data.</p>
        </Card>
      </HealthMobileLayout>
    );
  }

  const tabs = [
    {
      value: 'medications',
      label: 'Medications',
      icon: Pill,
      content: <MedicationsTab userId={user?.id} />
    },
    {
      value: 'prescriptions',
      label: 'E-Prescriptions',
      icon: Clipboard,
      content: <PrescriptionsTab />
    },
    {
      value: 'reminders',
      label: 'Reminders',
      icon: Clock,
      content: <RemindersTab />
    },
    {
      value: 'treatments',
      label: 'Treatments',
      icon: Stethoscope,
      content: <TreatmentsTab userId={user?.id} />
    }
  ];

  return (
    <HealthMobileLayout
      title="Medication & Treatment Management"
      description="Comprehensive medication tracking, e-prescriptions, and treatment management"
      icon={Pill}
      badges={[
        { label: 'Active Medications', variant: 'secondary', icon: Pill },
        { label: 'Secure', variant: 'outline' }
      ]}
    >
      <MobileHealthTabs tabs={tabs} defaultValue="medications" />
    </HealthMobileLayout>
  );
};

export default MedicationTreatmentData;
