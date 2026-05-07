
import React, { memo } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { Card, CardContent } from '@/components/ui/card';
import { FlaskConical, TestTube, Activity, Users, FileText, Building } from 'lucide-react';
import { HealthMobileLayout } from '@/components/health/HealthMobileLayout';
import { MobileHealthTabs } from '@/components/health/MobileHealthTabs';
import SocialHistoryTab from '@/components/social-history/SocialHistoryTab';
import FamilyHistoryTab from '@/components/family-history/FamilyHistoryTab';
import OccupationEnvironmentTab from '@/components/diagnostic/OccupationEnvironmentTab';
import LaboratoryTab from '@/components/diagnostic/LaboratoryTab';
import CancerMarkersTab from '@/components/diagnostic/CancerMarkersTab';
import RadiologyTab from '@/components/diagnostic/RadiologyTab';

const DiagnosticData = () => {
  const { user } = useAuth();

  if (!user) {
    return (
      <HealthMobileLayout
        title="Diagnostic Data"
        description="Access your lab results, imaging reports, and diagnostic history"
        icon={FlaskConical}
      >
        <Card>
          <CardContent className="p-6">
            <div className="text-center py-10">
              <h2 className="text-lg font-semibold">User Authentication Required</h2>
              <p className="text-muted-foreground">Please sign in to access your diagnostic data.</p>
            </div>
          </CardContent>
        </Card>
      </HealthMobileLayout>
    );
  }

  const tabs = [
    {
      value: 'laboratory',
      label: 'Laboratory Tests',
      icon: TestTube,
      content: <LaboratoryTab userId={user.id} />
    },
    {
      value: 'radiology',
      label: 'Radiology',
      icon: Activity,
      content: <RadiologyTab userId={user.id} />
    },
    {
      value: 'cancer-markers',
      label: 'Cancer Markers',
      icon: FlaskConical,
      content: <CancerMarkersTab userId={user.id} />
    },
    {
      value: 'social-history',
      label: 'Social History',
      icon: Activity,
      content: <SocialHistoryTab />
    },
    {
      value: 'family-history',
      label: 'Family History',
      icon: Users,
      content: <FamilyHistoryTab />
    },
    {
      value: 'occupation-environment',
      label: 'Occupation & Environment',
      icon: Building,
      content: <OccupationEnvironmentTab />
    }
  ];

  return (
    <HealthMobileLayout
      title="Diagnostic Data"
      description="Lab results, imaging reports, and comprehensive diagnostic information"
      icon={FlaskConical}
      badges={[
        { label: 'Lab Results', variant: 'secondary', icon: TestTube },
        { label: 'HIPAA Secure', variant: 'outline' }
      ]}
    >
      <MobileHealthTabs tabs={tabs} defaultValue="laboratory" />
    </HealthMobileLayout>
  );
};

export default DiagnosticData;
