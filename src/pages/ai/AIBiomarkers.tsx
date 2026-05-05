import React from 'react';
import { Activity, Database, Brain, Settings, Zap, Target, Gauge, FileText, Network, BookOpen, LineChart, Sparkles, Bell, Signal, Heart, Clock, BarChart3, Shield, Cpu, Bot } from 'lucide-react';
import RealDataBiomarkersPanel from '@/components/ai-biomarkers/RealDataBiomarkersPanel';
import { PCLDashboard } from '@/components/forecura/PCLDashboard';
import { CircadianRhythmProvider } from '@/contexts/CircadianRhythmContext';
import LLMFineTuningPanel from '@/components/ai-biomarkers/LLMFineTuningPanel';
import MLTrainingTab from '@/components/ai-biomarkers/ml-training/MLTrainingTab';
import RAIFineTuningPanel from '@/components/ai-biomarkers/rai-finetuning/RAIFineTuningPanel';
import ComprehensiveBiomarkerFineTuning from '@/components/ai-biomarkers/comprehensive-finetuning/ComprehensiveBiomarkerFineTuning';
import FDAValidationPanel from '@/components/biomarkers/FDAValidationPanel';
import { OfflineStatusIndicator } from '@/components/biomarkers/OfflineStatusIndicator';
import ComprehensiveMLOrchestrationPanel from '@/components/biomarkers/ComprehensiveMLOrchestrationPanel';
import { UnderstandingVitalsBiomarkers } from '@/components/ai-biomarkers/UnderstandingVitalsBiomarkers';
import { BlandAltmanAnalysisTab } from '@/components/biomarkers/qa/BlandAltmanAnalysisTab';
import { useAuth } from '@/contexts/AuthContext';
import { MobileOptimizedTabs } from '@/components/ai-services/MobileOptimizedTabs';
import { AIServiceMobileLayout, AIServiceCard } from '@/components/ai-services/AIServiceMobileLayout';
import { useBiomarkerReadings } from '@/hooks/useBiomarkerReadings';
import { useSecurePermissions } from '@/hooks/useSecurePermissions';
// LayeredCorrectionTab removed (legacy VitalFusion)
import { AIInterpretationTab } from '@/components/ai-biomarkers/AIInterpretationTab';
import { HealthAlertsTab } from '@/components/ai-biomarkers/HealthAlertsTab';
import { HealthGoalsTrackerTab } from '@/components/ai-biomarkers/HealthGoalsTrackerTab';
import { VFSQIDashboard } from '@/components/acuvital/sqi/VFSQIDashboard';
import { TabWithPreamble } from '@/components/ai-biomarkers/TabWithPreamble';
import { biomarkerTabPreambles } from '@/components/ai-biomarkers/AIBiomarkerTabPreamble';

// Stable wrapper component for Circadian Dashboard
const CircadianDashboardWrapper: React.FC = () => {
  const CircadianRhythmDashboard = React.lazy(() => import('@/components/circadian/CircadianRhythmDashboard'));
  return (
    <CircadianRhythmProvider>
      <React.Suspense fallback={<div className="flex items-center justify-center p-8"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div></div>}>
        <CircadianRhythmDashboard />
      </React.Suspense>
    </CircadianRhythmProvider>
  );
};

const AIBiomarkers: React.FC = () => {
  const { user } = useAuth();
  const { latestReading, isLoading: isLoadingReadings } = useBiomarkerReadings(user?.id);
  const { hasRole, loading: permissionsLoading } = useSecurePermissions(user?.id);
  const hasRestrictedAccess = hasRole('super_user');

  if (permissionsLoading) {
    return (
      <div className="container mx-auto px-3 sm:px-6 py-4 sm:py-6">
        <div className="flex items-center justify-center min-h-[400px]">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
        </div>
      </div>
    );
  }

  // Forecura Scan tabs - core scanning and analysis features
  const forecuraScanTabs = [
    {
      value: "scan",
      label: "Live Scan",
      icon: () => <span className="text-lg">📱</span>,
      content: (
        <TabWithPreamble 
          preamble={biomarkerTabPreambles.liveScan}
          icon={<Activity className="h-4 w-4 sm:h-5 sm:w-5 text-primary" />}
        >
          <CircadianRhythmProvider>
            <RealDataBiomarkersPanel />
          </CircadianRhythmProvider>
        </TabWithPreamble>
      )
    },
    {
      value: "understanding",
      label: "Understanding Vitals Research",
      icon: () => <BookOpen className="h-4 w-4" />,
      content: (
        <TabWithPreamble 
          preamble={biomarkerTabPreambles.understanding}
          icon={<BookOpen className="h-4 w-4 sm:h-5 sm:w-5 text-primary" />}
        >
          <UnderstandingVitalsBiomarkers />
        </TabWithPreamble>
      )
    },
    {
      value: "circadian",
      label: "Circadian",
      icon: () => <span className="text-lg">⏰</span>,
      content: (
        <TabWithPreamble 
          preamble={biomarkerTabPreambles.circadian}
          icon={<Clock className="h-4 w-4 sm:h-5 sm:w-5 text-primary" />}
        >
          <CircadianDashboardWrapper />
        </TabWithPreamble>
      )
    },
    {
      value: "hrv-analysis",
      label: "HRV", 
      icon: () => <span className="text-lg">❤️</span>,
      content: (
        <TabWithPreamble 
          preamble={biomarkerTabPreambles.hrv}
          icon={<Heart className="h-4 w-4 sm:h-5 sm:w-5 text-primary" />}
        >
          {React.createElement(() => {
            const HRVAnalysisPanel = React.lazy(() => import('@/components/hrv/HRVAnalysisPanel'));
            return <React.Suspense fallback={<div className="flex items-center justify-center p-8"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div></div>}><HRVAnalysisPanel /></React.Suspense>;
          })}
        </TabWithPreamble>
      )
    },
    {
      value: "ai-interpretation",
      label: "AI Interpretation",
      icon: () => <Sparkles className="h-4 w-4" />,
      content: (
        <TabWithPreamble 
          preamble={biomarkerTabPreambles.aiInterpretation}
          icon={<Sparkles className="h-4 w-4 sm:h-5 sm:w-5 text-primary" />}
        >
          <AIInterpretationTab />
        </TabWithPreamble>
      )
    },
    {
      value: "health-alerts",
      label: "Health Alerts",
      icon: () => <Bell className="h-4 w-4" />,
      content: (
        <TabWithPreamble 
          preamble={biomarkerTabPreambles.healthAlerts}
          icon={<Bell className="h-4 w-4 sm:h-5 sm:w-5 text-primary" />}
        >
          <HealthAlertsTab />
        </TabWithPreamble>
      )
    },
    {
      value: "goals-tracker",
      label: "Goals Tracker",
      icon: () => <Target className="h-4 w-4" />,
      content: (
        <TabWithPreamble 
          preamble={biomarkerTabPreambles.goalsTracker}
          icon={<Target className="h-4 w-4 sm:h-5 sm:w-5 text-primary" />}
        >
          <HealthGoalsTrackerTab />
        </TabWithPreamble>
      )
    }
  ];

  // Super Users tabs - advanced features
  const superUserTabs = [
    {
      value: "bland-altman",
      label: "Bland-Altman Analysis",
      icon: () => <LineChart className="h-4 w-4" />,
      content: (
        <TabWithPreamble 
          preamble={biomarkerTabPreambles.blandAltman}
          icon={<LineChart className="h-4 w-4 sm:h-5 sm:w-5 text-primary" />}
        >
          <BlandAltmanAnalysisTab />
        </TabWithPreamble>
      )
    },
    ...(hasRestrictedAccess ? [{
      value: "vf-sqi",
      label: "VF-SQI",
      icon: () => <Signal className="h-4 w-4" />,
      content: (
        <TabWithPreamble 
          preamble={biomarkerTabPreambles.vfSqi}
          icon={<Signal className="h-4 w-4 sm:h-5 sm:w-5 text-primary" />}
        >
          <VFSQIDashboard />
        </TabWithPreamble>
      )
    }] : []),
    ...(hasRestrictedAccess ? [{
      value: "hrv-ml-training",
      label: "HRV ML Training",
      icon: () => <span className="text-lg">🧠</span>,
      content: (
        <TabWithPreamble 
          preamble={biomarkerTabPreambles.hrvMLTraining}
          icon={<Brain className="h-4 w-4 sm:h-5 sm:w-5 text-primary" />}
        >
          {React.createElement(() => {
            const HRVMLTrainingPanel = React.lazy(() => import('@/components/hrv/HRVMLTrainingPanel'));
            return <React.Suspense fallback={<div className="flex items-center justify-center p-8"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div></div>}><HRVMLTrainingPanel /></React.Suspense>;
          })}
        </TabWithPreamble>
      )
    }] : []),
    ...(hasRestrictedAccess ? [{
      value: "comprehensive-ml",
      label: "Comprehensive ML",
      icon: Network,
      content: (
        <TabWithPreamble 
          preamble={biomarkerTabPreambles.comprehensiveML}
          icon={<Network className="h-4 w-4 sm:h-5 sm:w-5 text-primary" />}
        >
          <ComprehensiveMLOrchestrationPanel />
        </TabWithPreamble>
      )
    }] : []),
    ...(hasRestrictedAccess ? [{
      value: "comprehensive-finetuning",
      label: "95% Accuracy",
      icon: Gauge,
      content: (
        <TabWithPreamble 
          preamble={biomarkerTabPreambles.accuracy95}
          icon={<Gauge className="h-4 w-4 sm:h-5 sm:w-5 text-primary" />}
        >
          <ComprehensiveBiomarkerFineTuning />
        </TabWithPreamble>
      )
    }] : []),
    ...(hasRestrictedAccess ? [{
      value: "fda-validation",
      label: "FDA Validation",
      icon: FileText,
      content: (
        <TabWithPreamble 
          preamble={biomarkerTabPreambles.fdaValidation}
          icon={<Shield className="h-4 w-4 sm:h-5 sm:w-5 text-primary" />}
        >
          <FDAValidationPanel />
        </TabWithPreamble>
      )
    }] : []),
    ...(hasRestrictedAccess ? [{
      value: "ml-training",
      label: "ML Training",
      icon: Zap,
      content: (
        <TabWithPreamble 
          preamble={biomarkerTabPreambles.mlTraining}
          icon={<Cpu className="h-4 w-4 sm:h-5 sm:w-5 text-primary" />}
        >
          <MLTrainingTab />
        </TabWithPreamble>
      )
    }] : []),
    ...(hasRestrictedAccess ? [{
      value: "rai-finetuning",
      label: "RAI Fine-tuning",
      icon: Target,
      content: (
        <TabWithPreamble 
          preamble={biomarkerTabPreambles.raiFinetuning}
          icon={<Shield className="h-4 w-4 sm:h-5 sm:w-5 text-primary" />}
        >
          <RAIFineTuningPanel />
        </TabWithPreamble>
      )
    }] : []),
    ...(hasRestrictedAccess ? [{
      value: "llm-interpretation",
      label: "LLM Interpretation",
      icon: Settings,
      content: (
        <TabWithPreamble 
          preamble={biomarkerTabPreambles.llmInterpretation}
          icon={<Bot className="h-4 w-4 sm:h-5 sm:w-5 text-primary" />}
        >
          <LLMFineTuningPanel />
        </TabWithPreamble>
      )
    }] : [])
  ];

  // Parent level tabs with nested content
  const tabItems = [
    {
      value: "forecura-scan",
      label: "Forecura Scan",
      icon: () => <Activity className="h-4 w-4" />,
      content: (
        <MobileOptimizedTabs 
          tabs={forecuraScanTabs}
          defaultValue="scan"
          variant="pills"
          className="w-full"
          orientation="horizontal"
        />
      )
    },
    ...(hasRestrictedAccess ? [{
      value: "super-users",
      label: "Super Users",
      icon: () => <Settings className="h-4 w-4" />,
      content: (
        <MobileOptimizedTabs 
          tabs={superUserTabs}
          defaultValue="bland-altman"
          variant="pills"
          className="w-full"
          orientation="horizontal"
        />
      )
    }] : [])
  ];

  const badges = [
    {
      label: "Real Data Only",
      variant: "outline" as const,
      icon: Database
    },
    {
      label: "AI-Enhanced",
      variant: "default" as const,
      icon: Brain
    }
  ];

  const headerActions = (
    <div className="flex items-center gap-2">
      <OfflineStatusIndicator compact className="text-xs sm:text-sm" />
    </div>
  );

  return (
    <AIServiceMobileLayout
      title="AI Biomarkers & Vitals"
      description="Forecura Proprietary Platform - Advanced AI and SpectraSense biomarker analysis with enhanced precision. All numeric values displayed with precision, powered by advanced AI analysis."
      badges={badges}
      headerActions={headerActions}
    >
      <AIServiceCard
        title="Forecura Proprietary Technology"
        description="All numeric values displayed with precision. Risk factors and recommendations powered by advanced AI analysis."
        icon={Activity}
        className="border-blue-200 bg-blue-50 dark:border-blue-800 dark:bg-blue-950/20"
      >
        <div></div>
      </AIServiceCard>
      
      <MobileOptimizedTabs 
        tabs={tabItems}
        defaultValue="forecura-scan"
        variant="pills"
        className="w-full"
        orientation="horizontal"
      />
    </AIServiceMobileLayout>
  );
};

export default AIBiomarkers;
