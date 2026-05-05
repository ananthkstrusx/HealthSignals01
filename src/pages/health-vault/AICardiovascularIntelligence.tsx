import React from 'react';
import { 
  Heart, 
  Activity, 
  Brain, 
  TrendingUp, 
  AlertTriangle,
  CheckCircle,
  Zap,
  BarChart3,
  FileText,
  Settings
} from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { HealthMobileLayout } from '@/components/health/HealthMobileLayout';
import { MobileOptimizedTabs } from '@/components/ai-services/MobileOptimizedTabs';
import { CVHealthDashboard } from '@/components/ai-cardiovascular/CVHealthDashboard';
import { ECGAnalysisPanel } from '@/components/ai-cardiovascular/ECGAnalysisPanel';
// VitalFusionPanel removed — AcuVital One is now the primary scan interface
import { RiskAssessmentPanel } from '@/components/ai-cardiovascular/RiskAssessmentPanel';
import { AIInsightsPanel } from '@/components/ai-cardiovascular/AIInsightsPanel';
import { TrendAnalysisPanel } from '@/components/ai-cardiovascular/TrendAnalysisPanel';
import { AlertsPanel } from '@/components/ai-cardiovascular/AlertsPanel';
import { CardioEmotiveIntelligencePanel } from '@/components/ai-cardiovascular/CardioEmotiveIntelligencePanel';
import { useSecurePermissions } from '@/hooks/useSecurePermissions';

const AICardiovascularIntelligence: React.FC = () => {
  const { user } = useAuth();
  const { hasRole, isAdmin } = useSecurePermissions();
  
  const hasAdvancedAccess = isAdmin() || hasRole('super_user') || hasRole('physician');

  const tabItems = [
    {
      value: "cardioemotive",
      label: "CardioEmotive Intelligence™",
      icon: Heart,
      content: <CardioEmotiveIntelligencePanel />,
      badge: "Signature"
    },
    {
      value: "dashboard",
      label: "CV Health Dashboard",
      icon: Heart,
      content: <CVHealthDashboard />
    },
    {
      value: "ecg-analysis",
      label: "ECG Analysis",
      icon: Activity,
      content: <ECGAnalysisPanel />
    },
    {
      value: "risk-assessment",
      label: "Risk Assessment",
      icon: AlertTriangle,
      content: <RiskAssessmentPanel />
    },
    {
      value: "ai-insights",
      label: "AI Insights",
      icon: Zap,
      content: <AIInsightsPanel />
    },
    {
      value: "trends",
      label: "Trend Analysis",
      icon: BarChart3,
      content: <TrendAnalysisPanel />
    },
    {
      value: "alerts",
      label: "Alerts & Monitoring",
      icon: CheckCircle,
      content: <AlertsPanel />
    },
    ...(hasAdvancedAccess ? [
      {
        value: "advanced-settings",
        label: "Advanced Settings",
        icon: Settings,
        content: <div className="p-4">Advanced cardiovascular intelligence settings</div>,
        badge: "Advanced"
      }
    ] : [])
  ];

  const badges = [
    { label: "AI-Powered", variant: "default" as const, icon: Brain },
    { label: "Real-time Monitoring", variant: "secondary" as const, icon: Activity },
    { label: "Predictive Analytics", variant: "outline" as const, icon: TrendingUp },
    ...(hasAdvancedAccess ? [{ label: "Clinical Grade", variant: "destructive" as const, icon: Heart }] : [])
  ];

  return (
    <HealthMobileLayout
      title="AI Cardiovascular Health Intelligence"
      description="Unified intelligence layer integrating AI ECG analysis, biomarkers, SpectraSense vitals, and demographics for actionable cardiovascular health insights"
      icon={Heart}
      badges={badges}
    >
      <MobileOptimizedTabs 
        tabs={tabItems}
        defaultValue="cardioemotive"
        variant="default"
        className="w-full"
      />
    </HealthMobileLayout>
  );
};

export default AICardiovascularIntelligence;