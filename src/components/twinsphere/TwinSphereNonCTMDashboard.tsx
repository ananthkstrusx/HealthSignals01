/**
 * TwinSphereNonCTMDashboard Component
 * Forecura TwinSphere™ (Non-CTM) Module
 * 
 * Scope:
 * - Wellness and general clinical monitoring
 * - Individual-level longitudinal data only
 * - No clinical trial governance
 * 
 * Rules:
 * - Rolling observation windows only
 * - No protocol locking
 * - No cohort aggregation
 * - No model training or real-time learning
 * - No diagnostic or prescriptive outputs
 */

import { Shield, Info } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { TwinPulseIndicator } from './TwinPulseIndicator';
import { LongitudinalBaselinePanel } from './LongitudinalBaselinePanel';
import { DataCompletenessPanel } from './DataCompletenessPanel';
import { ConfidenceReliabilityPanel } from './ConfidenceReliabilityPanel';
import { RollingObservationPanel } from './RollingObservationPanel';
import { ClinicalReferencePanel } from './ClinicalReferencePanel';
import { TwinMaturityPanel } from './TwinMaturityPanel';
import { ContextMaturityPanel } from './ContextMaturityPanel';
import { BaselineStabilityPanel } from './BaselineStabilityPanel';
import { ConfidenceEvolutionPanel } from './ConfidenceEvolutionPanel';
import { InterpretationReadinessPanel } from './InterpretationReadinessPanel';
import { SourceContributionPanel } from './SourceContributionPanel';
import { TwinContextTimelinePanel } from './TwinContextTimelinePanel';
import { TwinSphereMaturityPanel } from './TwinSphereMaturityPanel';
import { MaturityBreakdownPanel } from './MaturityBreakdownPanel';
import { AcuVitalContextPanel } from './AcuVitalContextPanel';
import { FooterConfidenceNote } from './FooterConfidenceNote';
import { ClinicalAIComparisonPanel } from './ClinicalAIComparisonPanel';
import { useTwinFreshness } from '@/hooks/useTwinFreshness';
import { useTwinSphereHealthData } from '@/hooks/useTwinSphereHealthData';
import { useTwinContext } from '@/pages/ai/twinsphere/context/TwinContext';
import { cn } from '@/lib/utils';

interface TwinSphereNonCTMDashboardProps {
  lastUpdated?: Date | string;
  className?: string;
}

export const TwinSphereNonCTMDashboard = ({
  lastUpdated,
  className,
}: TwinSphereNonCTMDashboardProps) => {
  const freshness = useTwinFreshness(lastUpdated);
  const { twinState, patientId } = useTwinContext();
  const healthData = useTwinSphereHealthData(patientId || undefined);

  return (
    <div className={cn("space-y-4 md:space-y-6 px-2 sm:px-0", className)}>
      {/* Header Bar - Mobile Optimized */}
      <header className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-2 sm:gap-3">
          <TwinPulseIndicator isFresh={freshness.isFresh} />
          <div className="min-w-0">
            <h1 className="text-lg sm:text-xl font-bold flex flex-wrap items-center gap-1 sm:gap-2">
              <Shield className="h-4 w-4 sm:h-5 sm:w-5 text-primary shrink-0" />
              <span className="truncate">Forecura TwinSphere™</span>
              <Badge variant="secondary" className="text-[10px] sm:text-xs font-normal shrink-0">
                Non-CTM
              </Badge>
            </h1>
            <p className="text-[10px] sm:text-xs text-muted-foreground truncate">
              Individual Longitudinal Health Representation
            </p>
          </div>
        </div>
        
        <div className="flex items-center gap-2 self-end sm:self-auto">
          <Badge 
            variant={freshness.isFresh ? "default" : "secondary"}
            className="text-[10px] sm:text-xs"
          >
            {freshness.isFresh ? 'Live' : 'Syncing...'}
          </Badge>
          <span className="text-[10px] sm:text-xs text-muted-foreground">
            {freshness.relativeTime}
          </span>
        </div>
      </header>

      {/* Module Scope Notice - Mobile Optimized */}
      <Alert className="border-primary/20 bg-primary/5">
        <Info className="h-4 w-4 text-primary shrink-0" />
        <AlertDescription className="text-[10px] sm:text-xs text-muted-foreground">
          <strong className="text-foreground">Wellness & Clinical Monitoring Module</strong> — 
          Provides longitudinal individual health representation for improved signal interpretation. 
          Read-only observation data with no diagnostic outputs.
        </AlertDescription>
      </Alert>

      {/* Tabbed Content - Mobile Optimized */}
      <Tabs defaultValue="overview" className="w-full">
        <TabsList className="grid w-full grid-cols-2 h-auto">
          <TabsTrigger value="overview" className="text-xs sm:text-sm py-2 sm:py-1.5">
            Overview
          </TabsTrigger>
          <TabsTrigger value="maturation" className="text-xs sm:text-sm py-2 sm:py-1.5">
            Context Maturation
          </TabsTrigger>
        </TabsList>

        {/* Overview Tab - With Real Clinical Data - Mobile First Grid */}
        <TabsContent value="overview" className="mt-3 sm:mt-4 space-y-3 sm:space-y-4">
          <div className="grid gap-3 sm:gap-4 grid-cols-1 md:grid-cols-2 lg:grid-cols-3">
            <LongitudinalBaselinePanel 
              clinicalVitals={healthData.vitalSigns}
              clinicalMeasurements={healthData.measurements}
              aiVitals={twinState.vitals}
              className="col-span-1" 
            />
            <DataCompletenessPanel 
              coverage={healthData.coverage}
              observationCounts={healthData.observationCounts}
              className="col-span-1" 
            />
            <ConfidenceReliabilityPanel className="col-span-1" />
            <RollingObservationPanel 
              observationCounts={healthData.observationCounts}
              className="col-span-1 md:col-span-2" 
            />
            <ClinicalReferencePanel 
              clinicalBloodWork={healthData.bloodWork}
              clinicalVitals={healthData.vitalSigns}
              className="col-span-1" 
            />
            <ClinicalAIComparisonPanel
              clinicalVitals={healthData.vitalSigns}
              aiVitals={twinState.vitals}
              className="col-span-1 md:col-span-2"
            />
            <TwinMaturityPanel className="col-span-1" />
          </div>
        </TabsContent>

        {/* Context Maturation Tab - Mobile First Grid */}
        <TabsContent value="maturation" className="mt-3 sm:mt-4 space-y-3 sm:space-y-4">
          <Alert className="border-amber-500/20 bg-amber-500/5">
            <Info className="h-4 w-4 text-amber-500 shrink-0" />
            <AlertDescription className="text-[10px] sm:text-xs text-muted-foreground">
              <strong className="text-foreground">Context Maturation Observation</strong> — 
              All metrics reflect data accumulation, consistency, and coverage only. 
              No model training, adaptive learning, or algorithmic changes are applied.
            </AlertDescription>
          </Alert>

          <div className="grid gap-3 sm:gap-4 grid-cols-1 md:grid-cols-2 lg:grid-cols-3">
            {/* Row 1: New Maturity Panels */}
            <TwinSphereMaturityPanel className="col-span-1" />
            <MaturityBreakdownPanel className="col-span-1" />
            <AcuVitalContextPanel className="col-span-1" />

            {/* Row 2: Context & Stability */}
            <ContextMaturityPanel className="col-span-1" />
            <BaselineStabilityPanel className="col-span-1" />
            <ConfidenceEvolutionPanel className="col-span-1" />

            {/* Row 3: Readiness & Sources */}
            <InterpretationReadinessPanel className="col-span-1 md:col-span-2" />
            <SourceContributionPanel className="col-span-1" />

            {/* Row 4: Timeline */}
            <TwinContextTimelinePanel className="col-span-1 md:col-span-2 lg:col-span-3" />
          </div>
        </TabsContent>
      </Tabs>

      {/* Footer */}
      <FooterConfidenceNote />

      {/* Compliance Footer - Mobile Optimized */}
      <div className="text-center text-[10px] sm:text-xs text-muted-foreground/70 pt-3 sm:pt-4 border-t border-border/30">
        <p className="hidden sm:block">
          Forecura TwinSphere™ (Non-CTM) • Rolling observation windows only • 
          No protocol locking • No cohort aggregation • No model training
        </p>
        <p className="sm:hidden">
          Forecura TwinSphere™ (Non-CTM) • Rolling observation only
        </p>
      </div>
    </div>
  );
};

export default TwinSphereNonCTMDashboard;
