import React from 'react';
import { Database, Brain, GitBranch, Zap, Heart, Activity, TrendingUp, Settings, FileText, BarChart3, History, Eye, Target } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { 
  ECGRealTimeAnalysis, 
  ECGImageAnalysis, 
  ECGMLTraining, 
  ECGLiveFeed, 
  ECGLLMInterpretation, 
  ECGRealWorldValidation, 
  ECGModelEvaluation, 
  ECGAdvancedMetrics,
  ECGAnalysisResults,
  ECGLiveFeedResults,
  ECGImageAnalysisResults
} from '@/components/ai-ecg/ECGComponents';
import { EcgBiomarkerIntegrationHub } from '@/components/ai-ecg/biomarker-integration/EcgBiomarkerIntegrationHub';
import { PerformanceMetricsDashboard } from '@/components/ai-ecg/performance/PerformanceMetricsDashboard';
import { OfflineStatusIndicator } from '@/components/biomarkers/OfflineStatusIndicator';
import { useSecurePermissions } from '@/hooks/useSecurePermissions';
import { MobileOptimizedTabs } from '@/components/ai-services/MobileOptimizedTabs';
import { AIServiceMobileLayout } from '@/components/ai-services/AIServiceMobileLayout';
import { TabWithPreamble } from '@/components/ai-biomarkers/TabWithPreamble';
import { biomarkerTabPreambles } from '@/components/ai-biomarkers/AIBiomarkerTabPreamble';

const AIECG: React.FC = () => {
  const { user } = useAuth();
  const { hasRole } = useSecurePermissions(user?.id);
  
  // SECURITY: Only super users can access ML Training and advanced features
  const hasRestrictedAccess = hasRole('super_user');

  const tabItems = [
    {
      value: "real-time",
      label: "Real-time Analysis",
      icon: Activity,
      content: (
        <TabWithPreamble
          preamble={biomarkerTabPreambles.ecgRealTime}
          icon={<Activity className="h-4 w-4 sm:h-5 sm:w-5 text-primary" />}
        >
          <ECGRealTimeAnalysis />
        </TabWithPreamble>
      )
    },
    {
      value: "image-analysis", 
      label: "Image Analysis",
      icon: FileText,
      content: (
        <TabWithPreamble
          preamble={biomarkerTabPreambles.ecgImageAnalysis}
          icon={<FileText className="h-4 w-4 sm:h-5 sm:w-5 text-primary" />}
        >
          <ECGImageAnalysis />
        </TabWithPreamble>
      )
    },
    {
      value: "image-results",
      label: "Image Results", 
      icon: Eye,
      content: (
        <TabWithPreamble
          preamble={biomarkerTabPreambles.ecgImageResults}
          icon={<Eye className="h-4 w-4 sm:h-5 sm:w-5 text-primary" />}
        >
          <ECGImageAnalysisResults />
        </TabWithPreamble>
      )
    },
    {
      value: "live-feed",
      label: "Live Feed",
      icon: TrendingUp,
      content: (
        <TabWithPreamble
          preamble={biomarkerTabPreambles.ecgLiveFeed}
          icon={<TrendingUp className="h-4 w-4 sm:h-5 sm:w-5 text-primary" />}
        >
          <ECGLiveFeed />
        </TabWithPreamble>
      )
    },
    {
      value: "live-results",
      label: "Live Results",
      icon: History, 
      content: (
        <TabWithPreamble
          preamble={biomarkerTabPreambles.ecgLiveResults}
          icon={<History className="h-4 w-4 sm:h-5 sm:w-5 text-primary" />}
        >
          <ECGLiveFeedResults />
        </TabWithPreamble>
      )
    },
    {
      value: "advanced-metrics",
      label: "Advanced Metrics", 
      icon: BarChart3,
      content: (
        <TabWithPreamble
          preamble={biomarkerTabPreambles.ecgAdvancedMetrics}
          icon={<BarChart3 className="h-4 w-4 sm:h-5 sm:w-5 text-primary" />}
        >
          <ECGAdvancedMetrics />
        </TabWithPreamble>
      )
    },
    ...(hasRestrictedAccess ? [
      {
        value: "biomarker-integration",
        label: "Biomarker Integration",
        icon: Heart,
        content: (
          <TabWithPreamble
            preamble={biomarkerTabPreambles.ecgBiomarkerIntegration}
            icon={<Heart className="h-4 w-4 sm:h-5 sm:w-5 text-primary" />}
          >
            <EcgBiomarkerIntegrationHub />
          </TabWithPreamble>
        ),
        badge: "Restricted"
      }
    ] : []),
    ...(hasRestrictedAccess ? [
      {
        value: "ml-training",
        label: "ML Training",
        icon: Brain,
        content: (
          <TabWithPreamble
            preamble={biomarkerTabPreambles.ecgMLTraining}
            icon={<Brain className="h-4 w-4 sm:h-5 sm:w-5 text-primary" />}
          >
            <ECGMLTraining />
          </TabWithPreamble>
        ),
        badge: "Restricted"
      },
      {
        value: "llm-interpretation", 
        label: "LLM Interpretation",
        icon: Settings,
        content: (
          <TabWithPreamble
            preamble={biomarkerTabPreambles.ecgLLMInterpretation}
            icon={<Settings className="h-4 w-4 sm:h-5 sm:w-5 text-primary" />}
          >
            <ECGLLMInterpretation />
          </TabWithPreamble>
        ),
        badge: "Restricted"
      },
      {
        value: "real-world-validation",
        label: "Real-World Validation",
        icon: GitBranch,
        content: (
          <TabWithPreamble
            preamble={biomarkerTabPreambles.ecgRealWorldValidation}
            icon={<GitBranch className="h-4 w-4 sm:h-5 sm:w-5 text-primary" />}
          >
            <ECGRealWorldValidation />
          </TabWithPreamble>
        ),
        badge: "Restricted"
      },
      {
        value: "model-evaluation",
        label: "Model Evaluation", 
        icon: Zap,
        content: (
          <TabWithPreamble
            preamble={biomarkerTabPreambles.ecgModelEvaluation}
            icon={<Zap className="h-4 w-4 sm:h-5 sm:w-5 text-primary" />}
          >
            <ECGModelEvaluation />
          </TabWithPreamble>
        ),
        badge: "Restricted"
      },
      {
        value: "performance-metrics",
        label: "Performance Metrics",
        icon: Target,
        content: (
          <TabWithPreamble
            preamble={biomarkerTabPreambles.ecgPerformanceMetrics}
            icon={<Target className="h-4 w-4 sm:h-5 sm:w-5 text-primary" />}
          >
            <PerformanceMetricsDashboard />
          </TabWithPreamble>
        ),
        badge: "Restricted"
      }
    ] : [])
  ];

  const badges = [
    { label: "Real Data Only", variant: "outline" as const, icon: Database },
    { label: "AI-Enhanced", variant: "default" as const, icon: Brain },
    { label: "Multi-Modal", variant: "secondary" as const, icon: GitBranch },
    ...(hasRestrictedAccess ? [{ label: "LLM Enhanced", variant: "destructive" as const, icon: Zap }] : []),
    ...(hasRole('super_user') ? [{ label: "Super User", variant: "destructive" as const }] : [])
  ];

  const headerActions = (
    <div className="flex items-center gap-2">
      <OfflineStatusIndicator compact className="text-xs sm:text-sm" />
    </div>
  );

  return (
    <AIServiceMobileLayout
      title="AI ECG Analysis"
      description="Advanced ECG analysis with real-time processing, AI-powered interpretation, and comprehensive cardiac health insights."
      badges={badges}
      headerActions={headerActions}
    >
      <MobileOptimizedTabs 
        tabs={tabItems}
        defaultValue="real-time"
        variant="default"
        className="w-full"
      />
    </AIServiceMobileLayout>
  );
};

export default AIECG;
