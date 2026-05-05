import React, { useEffect } from 'react';
import { UserPlus, Activity, Cloud, BarChart3, FileText, Signal, Database, Brain, Users } from 'lucide-react';
import { VFSQIDashboard } from '@/components/acuvital/sqi/VFSQIDashboard';
import { useAuth } from '@/contexts/AuthContext';
import { useParticipantManagement } from '@/hooks/multi-scan/useParticipantManagement';
import { useSecurePermissions } from '@/hooks/useSecurePermissions';
import { ParticipantOnboarding } from '@/components/multi-scan/ParticipantOnboarding';
import { SpectraSenseScan } from '@/components/multi-scan/SpectraSenseScan';
import { ParticipantManagement } from '@/components/multi-scan/ParticipantManagement';
import { ScanResults } from '@/components/multi-scan/ScanResults';
import { CloudSyncManager } from '@/components/multi-scan/CloudSyncManager';
import { CircadianRhythmProvider } from '@/contexts/CircadianRhythmContext';
import { MobileOptimizedTabs } from '@/components/ai-services/MobileOptimizedTabs';
import { AIServiceMobileLayout } from '@/components/ai-services/AIServiceMobileLayout';
import { TabWithPreamble } from '@/components/ai-biomarkers/TabWithPreamble';
import { biomarkerTabPreambles } from '@/components/ai-biomarkers/AIBiomarkerTabPreamble';

const AIBiomarkersMultiScanContent: React.FC = () => {
  const { user } = useAuth();
  const { hasRole, loading } = useSecurePermissions(user?.id);
  const { participants, fetchParticipants } = useParticipantManagement(user?.id);
  
  const isSuperUser = hasRole('super_user');

  useEffect(() => {
    if (user?.id) {
      fetchParticipants();
    }
  }, [user?.id, fetchParticipants]);

  if (loading) {
    return (
      <div className="container mx-auto px-3 sm:px-6 py-4 sm:py-6">
        <div className="flex items-center justify-center min-h-[400px]">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
        </div>
      </div>
    );
  }

  const tabItems = [
    {
      value: "onboarding",
      label: "Onboarding",
      icon: UserPlus,
      content: user?.id ? (
        <TabWithPreamble
          preamble={biomarkerTabPreambles.multiScanOnboarding}
          icon={<UserPlus className="h-4 w-4 sm:h-5 sm:w-5 text-primary" />}
        >
          <ParticipantOnboarding 
            userId={user.id}
            onParticipantCreated={fetchParticipants}
          />
        </TabWithPreamble>
      ) : null
    },
    {
      value: "scan",
      label: "SpectraSense Scan",
      icon: Activity,
      content: user?.id ? (
        <TabWithPreamble
          preamble={biomarkerTabPreambles.multiScanSpectraSense}
          icon={<Activity className="h-4 w-4 sm:h-5 sm:w-5 text-primary" />}
        >
          <SpectraSenseScan userId={user.id} />
        </TabWithPreamble>
      ) : null
    },
    {
      value: "management",
      label: "Management",
      icon: BarChart3,
      content: user?.id ? (
        <TabWithPreamble
          preamble={biomarkerTabPreambles.multiScanManagement}
          icon={<Users className="h-4 w-4 sm:h-5 sm:w-5 text-primary" />}
        >
          <ParticipantManagement userId={user.id} />
        </TabWithPreamble>
      ) : null
    },
    {
      value: "results",
      label: "Results",
      icon: FileText,
      content: user?.id ? (
        <TabWithPreamble
          preamble={biomarkerTabPreambles.multiScanResults}
          icon={<FileText className="h-4 w-4 sm:h-5 sm:w-5 text-primary" />}
        >
          <ScanResults userId={user.id} />
        </TabWithPreamble>
      ) : null
    },
    ...(isSuperUser ? [
      {
        value: "sync",
        label: "Cloud Sync",
        icon: Cloud,
        content: user?.id ? (
          <TabWithPreamble
            preamble={biomarkerTabPreambles.multiScanCloudSync}
            icon={<Cloud className="h-4 w-4 sm:h-5 sm:w-5 text-primary" />}
          >
            <CloudSyncManager userId={user.id} />
          </TabWithPreamble>
        ) : null,
        badge: "Admin"
      },
      {
        value: "vfsqi",
        label: "VF-SQI",
        icon: Signal,
        content: (
          <TabWithPreamble
            preamble={biomarkerTabPreambles.multiScanVFSQI}
            icon={<Signal className="h-4 w-4 sm:h-5 sm:w-5 text-primary" />}
          >
            <VFSQIDashboard />
          </TabWithPreamble>
        ),
        badge: "Admin"
      }
    ] : [])
  ];

  const badges = [
    { label: "Multi-Participant", variant: "outline" as const, icon: Database },
    { label: "AI-Enhanced", variant: "default" as const, icon: Brain }
  ];

  return (
    <AIServiceMobileLayout
      title="AI Biomarkers (Multiple Scans)"
      description="Multi-participant biomarker scanning system with cloud sync and advanced analytics. Designed for clinical studies, research protocols, and batch screening workflows."
      badges={badges}
    >
      <MobileOptimizedTabs 
        tabs={tabItems}
        defaultValue="onboarding"
        variant="pills"
        className="w-full"
      />
    </AIServiceMobileLayout>
  );
};

export const AIBiomarkersMultiScan: React.FC = () => {
  return (
    <CircadianRhythmProvider>
      <AIBiomarkersMultiScanContent />
    </CircadianRhythmProvider>
  );
};
