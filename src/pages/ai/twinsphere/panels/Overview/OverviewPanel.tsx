import { useMemo, useState } from "react";
import { useTwinSphere } from "../../context/useTwinSphere";
import { BiomarkerCard } from "./BiomarkerCard";
import { ECGCard } from "./ECGCard";
import { RespiratoryCard } from "./RespiratoryCard";
import { CognitiveCard } from "./CognitiveCard";
import { WellbeingCard } from "./WellbeingCard";
import { DermatologyCard } from "./DermatologyCard";
import { ImagingCard } from "./ImagingCard";
import { WoundCard } from "./WoundCard";
import { LifestyleCard } from "./LifestyleCard";
import { SymptomsCard } from "./SymptomsCard";
import { AnthropometryCard } from "./AnthropometryCard";
import { OrganSystemsGrid } from "./OrganSystemsGrid";
import { MultiHorizonForecast } from "../PredictSimulate/MultiHorizonForecast";

// New premium components
import { HealthStateBanner } from "../../components/HealthStateBanner";
import { VitalsRingsSection } from "../../components/VitalsRingsSection";
import { RiskContinuum } from "../../components/RiskContinuum";
import { InsightBlock } from "../../components/InsightBlock";
import { TrustFooter } from "../../components/TrustFooter";
import { PanelDock } from "../../layouts/PanelDock";
import { DualLoopArchitecturePanel } from "../../components/architecture";
import { generateOrganExpandedContent } from "../../utils/organInsightContent";

import { NavigationTile } from "@/components/dashboard/NavigationTile";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { 
  Activity, 
  Brain, 
  Footprints, 
  MessageSquare, 
  HeartHandshake, 
  FileText 
} from "lucide-react";
import { useDashboardSectionConfig } from "@/hooks/useDashboardSectionConfig";
import { LucideIcon } from "lucide-react";

type OverviewSectionId = 'vitals' | 'functional' | 'activity' | 'symptoms' | 'care' | 'emr';

const sectionConfig: Record<OverviewSectionId, { icon: LucideIcon; title: string }> = {
  vitals: { icon: Activity, title: "Vitals & Biomarkers" },
  functional: { icon: Brain, title: "Functional Health" },
  activity: { icon: Footprints, title: "Activity & Lifestyle" },
  symptoms: { icon: MessageSquare, title: "Symptoms & Conditions" },
  care: { icon: HeartHandshake, title: "Care Management" },
  emr: { icon: FileText, title: "EMR Integration" },
};

export function OverviewPanel() {
  const { twinState, isLoading } = useTwinSphere();
  const { visibleSections, getDefaultExpandedSections, loading: configLoading } = useDashboardSectionConfig('twinsphere');
  
  // State for tracking which tile is expanded - null by default (minimized)
  const [expandedTile, setExpandedTile] = useState<OverviewSectionId | null>(null);

  const defaultExpanded = useMemo(() => getDefaultExpandedSections(), [getDefaultExpandedSections]);

  if (isLoading || configLoading) {
    return (
      <div className="space-y-4">
        <div className="h-32 rounded-2xl bg-gradient-to-br from-slate-100 to-slate-50 dark:from-slate-900 dark:to-slate-950 animate-pulse" />
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="h-[100px] rounded-xl bg-slate-100 dark:bg-slate-900 animate-pulse" />
          ))}
        </div>
      </div>
    );
  }

  // Generate quick insights from organ systems
  const generateQuickInsights = () => {
    const insights = [];
    const organSystems = Object.entries(twinState.organSystems);
    
    // Find best performing system
    const bestSystem = organSystems.reduce((best, [key, organ]) => 
      organ.score > (best?.score ?? 0) ? { key, ...organ } : best, 
      null as any
    );
    
    // Find system needing attention
    const needsAttention = organSystems.find(([_, organ]) => organ.status === 'warning' || organ.status === 'critical');
    
    if (bestSystem) {
      // Generate rich expanded content for the best performing system
      const expandedContent = generateOrganExpandedContent(
        bestSystem.key,
        bestSystem,
        twinState
      );
      
      insights.push({
        headline: `${bestSystem.name} performing well`,
        interpretation: `Your ${bestSystem.name.toLowerCase()} health score is ${Math.round(bestSystem.score)}/100, indicating good function.`,
        priority: "low" as const,
        confidence: twinState.modelConfidence,
        disclaimer: "This assessment is based on AI analysis and should not replace professional medical evaluation.",
        expandedContent,
      });
    }
    
    if (needsAttention) {
      const [key, organ] = needsAttention;
      // Generate expanded content for the system needing attention
      const expandedContent = generateOrganExpandedContent(
        key,
        organ,
        twinState
      );
      
      insights.push({
        headline: `Monitor ${organ.name}`,
        interpretation: `Your ${organ.name.toLowerCase()} metrics show some variation. Consider discussing with your healthcare provider.`,
        priority: organ.status === 'critical' ? "high" as const : "medium" as const,
        confidence: twinState.modelConfidence,
        disclaimer: "AI estimates are for screening only. Consult a healthcare professional for diagnosis.",
        expandedContent,
      });
    }
    
    return insights;
  };

  const quickInsights = generateQuickInsights();

  const isSectionVisible = (sectionId: OverviewSectionId) => 
    visibleSections.some(s => s.sectionId === sectionId);

  const handleTileClick = (sectionId: OverviewSectionId) => {
    setExpandedTile(expandedTile === sectionId ? null : sectionId);
  };

  // Get visible sections for tile grid
  const visibleTileSections = (['vitals', 'functional', 'activity', 'symptoms', 'care', 'emr'] as OverviewSectionId[])
    .filter(isSectionVisible);

  // Get active section config
  const activeConfig = expandedTile ? sectionConfig[expandedTile] : null;
  const ActiveIcon = activeConfig?.icon;

  // Render content based on expanded tile
  const renderExpandedContent = () => {
    switch (expandedTile) {
      case 'vitals':
        return (
          <div className="space-y-6 pt-2">
            {/* Vital Rings Section */}
            <VitalsRingsSection />
            
            {/* Risk Continuum */}
            <RiskContinuum />
            
            {/* Quick Insights */}
            {quickInsights.length > 0 && (
              <div className="space-y-3">
                <h3 className="text-sm font-medium text-muted-foreground">Quick Insights</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {quickInsights.map((insight, index) => (
                    <InsightBlock
                      key={index}
                      headline={insight.headline}
                      interpretation={insight.interpretation}
                      priority={insight.priority}
                      confidence={insight.confidence}
                      disclaimer={insight.disclaimer}
                      dataSource="TwinSphere"
                    />
                  ))}
                </div>
              </div>
            )}
            
            {/* Organ Systems Grid */}
            <OrganSystemsGrid />
            
            {/* Legacy cards for additional data */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              <BiomarkerCard twinState={twinState} />
              <ECGCard twinState={twinState} />
              <RespiratoryCard twinState={twinState} />
            </div>
          </div>
        );
      
      case 'functional':
        return (
          <div className="space-y-4 pt-2">
            <InsightBlock
              headline="Functional Health Signals"
              interpretation="Cognitive and functional health assessments from AcuVital One and AI Cognitive services."
              priority="low"
              dataSource="AcuVital One"
            />
            
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              <CognitiveCard twinState={twinState} />
              <WellbeingCard twinState={twinState} />
              <AnthropometryCard twinState={twinState} />
            </div>
          </div>
        );
      
      case 'activity':
        return (
          <div className="space-y-4 pt-2">
            {twinState?.lifestyle ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <LifestyleCard twinState={twinState} />
              </div>
            ) : (
              <Card className="rounded-2xl border-slate-200/50 dark:border-slate-700/50">
                <CardContent className="py-8">
                  <div className="text-center text-muted-foreground">
                    <Footprints className="h-12 w-12 mx-auto mb-4 opacity-50" />
                    <p>No activity data available</p>
                    <p className="text-xs mt-1">Connect a wearable device to track activity</p>
                  </div>
                </CardContent>
              </Card>
            )}
          </div>
        );
      
      case 'symptoms':
        return (
          <div className="space-y-4 pt-2">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              <SymptomsCard twinState={twinState} />
              <DermatologyCard twinState={twinState} />
              <WoundCard twinState={twinState} />
            </div>
          </div>
        );
      
      case 'care':
        return (
          <div className="space-y-4 pt-2">
            {/* Multi-Horizon Risk Forecast */}
            <MultiHorizonForecast patientId={twinState?.patientId || ''} />
            
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <ImagingCard twinState={twinState} />
            </div>
          </div>
        );
      
      case 'emr':
        return (
          <div className="space-y-4 pt-2">
            <Card className="rounded-2xl border-slate-200/50 dark:border-slate-700/50">
              <CardContent className="py-8">
                <div className="text-center text-muted-foreground">
                  <FileText className="h-12 w-12 mx-auto mb-4 opacity-50" />
                  <p>Electronic Medical Records</p>
                  <p className="text-xs mt-1">Clinical notes, diagnoses, and treatment history</p>
                  <p className="text-xs mt-2 text-teal-600 dark:text-teal-400">Connect to EMR system for full integration</p>
                </div>
              </CardContent>
            </Card>
          </div>
        );
      
      default:
        return null;
    }
  };

  return (
    <div className="space-y-4 sm:space-y-6">
      {/* Health State Banner - Hero Section */}
      <HealthStateBanner 
        userName={twinState.patientId ? `Patient ${twinState.patientId.slice(0, 8)}` : undefined}
      />

      {/* Digital Twin Philosophy Summary */}
      <div className="px-4 py-3 rounded-xl bg-gradient-to-r from-teal-500/5 via-cyan-500/5 to-teal-500/5 border border-teal-500/10">
        <p className="text-xs text-muted-foreground leading-relaxed text-center break-words">
          <span className="font-medium text-foreground">Your Digital Twin</span> learns by building a patient specific physiological baseline, adapting longitudinally to your individual variability, and enforcing proprietary consistency logic, using ML only where validated and clinically safe.
        </p>
      </div>

      {/* Dual-Loop Digital Twin Architecture */}
      <DualLoopArchitecturePanel />

      {/* Intelligence Panels - Living Digital Twin Experience */}
      <PanelDock />

      {/* Navigation Tiles Grid - United Airlines Style */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
        {visibleTileSections.map((sectionId) => {
          const config = sectionConfig[sectionId];
          return (
            <NavigationTile
              key={sectionId}
              sectionId={sectionId}
              title={config.title}
              icon={config.icon}
              isActive={expandedTile === sectionId}
              onClick={() => handleTileClick(sectionId)}
            />
          );
        })}
      </div>

      {/* Expanded Content Panel - Below Tiles */}
      {expandedTile && activeConfig && ActiveIcon && (
        <Card className="rounded-xl border-t-4 border-t-[hsl(210,100%,13%)] overflow-hidden animate-fade-in">
          <CardHeader className="bg-gradient-to-r from-[hsl(210,100%,13%)] to-[hsl(210,100%,25%)] text-white py-3">
            <CardTitle className="flex items-center gap-2 text-base">
              <ActiveIcon className="h-5 w-5" />
              {activeConfig.title}
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-4">
            {renderExpandedContent()}
          </CardContent>
        </Card>
      )}

      {/* Trust Footer */}
      <TrustFooter showDataSources={true} />
    </div>
  );
}
