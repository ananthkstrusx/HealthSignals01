import React from "react";
import { Microscope, Target, Camera, Heart, Atom, TrendingUp, Stethoscope, Settings } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import CancerRiskDashboard from "@/components/ai-cancer/CancerRiskDashboard";
import OrganSystemStratification from "@/components/ai-cancer/OrganSystemStratification";
import { 
  CancerImagingWorkflow,
  CancerCareLink,
  ProprietaryFormulae,
  CancerTrendsAndInsights,
  CancerPathologyWorkflow,
  CancerLLMInterpretation
} from "@/components/ai-cancer/CancerComponents";
import { MobileOptimizedTabs } from '@/components/ai-services/MobileOptimizedTabs';
import { AIServiceMobileLayout } from '@/components/ai-services/AIServiceMobileLayout';
import { TabWithPreamble } from '@/components/ai-biomarkers/TabWithPreamble';
import { cancerPreambles } from '@/components/ai-biomarkers/preambleDefinitions';

const AICancerIntelligence: React.FC = () => {
  const tabItems = [
    {
      value: "risk",
      label: "Risk Analysis",
      icon: Target,
      content: (
        <TabWithPreamble preamble={cancerPreambles.risk} icon={<Target className="h-5 w-5" />}>
          <CancerRiskDashboard />
        </TabWithPreamble>
      )
    },
    {
      value: "organs",
      label: "Organ Systems",
      icon: Heart,
      content: (
        <TabWithPreamble preamble={cancerPreambles.organs} icon={<Heart className="h-5 w-5" />}>
          <OrganSystemStratification />
        </TabWithPreamble>
      )
    },
    {
      value: "imaging",
      label: "Cancer Imaging",
      icon: Camera,
      content: (
        <TabWithPreamble preamble={cancerPreambles.imaging} icon={<Camera className="h-5 w-5" />}>
          <CancerImagingWorkflow />
        </TabWithPreamble>
      )
    },
    {
      value: "carelink",
      label: "CareLink",
      icon: Heart,
      content: (
        <TabWithPreamble preamble={cancerPreambles.carelink} icon={<Heart className="h-5 w-5" />}>
          <CancerCareLink />
        </TabWithPreamble>
      )
    },
    {
      value: "formulae",
      label: "Proprietary Formulae",
      icon: Atom,
      content: (
        <TabWithPreamble preamble={cancerPreambles.formulae} icon={<Atom className="h-5 w-5" />}>
          <ProprietaryFormulae />
        </TabWithPreamble>
      )
    },
    {
      value: "trends",
      label: "Trends",
      icon: TrendingUp,
      content: (
        <TabWithPreamble preamble={cancerPreambles.trends} icon={<TrendingUp className="h-5 w-5" />}>
          <CancerTrendsAndInsights />
        </TabWithPreamble>
      )
    },
    {
      value: "pathology",
      label: "Cancer Pathology Workflow",
      icon: Stethoscope,
      content: (
        <TabWithPreamble preamble={cancerPreambles.pathology} icon={<Stethoscope className="h-5 w-5" />}>
          <CancerPathologyWorkflow />
        </TabWithPreamble>
      )
    },
    {
      value: "tuning",
      label: "LLM Interpretation + ML Tuning",
      icon: Settings,
      content: (
        <TabWithPreamble preamble={cancerPreambles.tuning} icon={<Settings className="h-5 w-5" />}>
          <CancerLLMInterpretation />
        </TabWithPreamble>
      )
    }
  ];

  const badges = [
    { label: "Multimodal", variant: "outline" as const },
    { label: "Ethical-by-Design", variant: "outline" as const },
    { label: "Agentic", variant: "outline" as const }
  ];

  return (
    <AIServiceMobileLayout
        title="AI Cancer Intelligence"
        description="Comprehensive cancer risk assessment platform combining multi-modal AI analysis, ethical frameworks, and agentic reasoning for personalized oncology insights."
        badges={badges}
      >
        <MobileOptimizedTabs 
          tabs={tabItems}
          defaultValue="risk"
          variant="underline"
          className="w-full"
        />
      </AIServiceMobileLayout>
  );
};

export default AICancerIntelligence;