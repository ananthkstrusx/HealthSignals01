import { useTwinSphere } from "../../context/useTwinSphere";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Info, Lock } from "lucide-react";
import { PredictionsPanel } from "../../components/PredictionsPanel";
import { SimulationRunner } from "../../components/SimulationRunner";
import { MultiHorizonForecast } from "./MultiHorizonForecast";
import { RiskSignatures } from "./RiskSignatures";
import { WhatIfViewer } from "./WhatIfViewer";
import { DiseaseProgressionCard } from "./DiseaseProgressionCard";
// BioAgeCard hidden until scientifically validated calculation is available
// import { BioAgeCard } from "./BioAgeCard";
import { CardioIntelligenceCard } from "./CardioIntelligenceCard";
import { Badge } from "@/components/ui/badge";
import { useMLAccess } from "@/hooks/useMLAccess";

/**
 * Hook to check if user is in the pilot program for simulation features
 */
function usePilotAccess(): boolean {
  // For now, restrict simulations to super_user only
  // In future, this could check a pilot_program_participants table
  const { hasMLAccess } = useMLAccess();
  return hasMLAccess;
}

export function PredictSimulatePanel() {
  const { twinState, isClinician } = useTwinSphere();
  const isPilotUser = usePilotAccess();

  return (
    <div className="space-y-6">
      <Card className="border-primary/20 bg-gradient-to-br from-primary/5 to-transparent">
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center gap-2 text-lg">
            <div className="p-1.5 rounded-lg bg-primary/10"><Info className="h-4 w-4 text-primary" /></div>
            Predict & Simulate
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground">
            Use your TwinSphere™ model to forecast health trajectories and simulate what-if scenarios. 
            Predictions are based on your diagnoses, medications, lab results, and AcuVital One scans.
            Multi-horizon forecasts show risk levels from 6 hours to 7 days.
          </p>
        </CardContent>
      </Card>

      <MultiHorizonForecast patientId={twinState.patientId} />
      <RiskSignatures patientId={twinState.patientId} />
      
      {/* BioAgeCard hidden - no scientifically validated calculation available */}
      {/* 
      <div className="grid gap-6 md:grid-cols-2">
        <BioAgeCard patientId={twinState.patientId} />
        <CardioIntelligenceCard patientId={twinState.patientId} />
      </div>
      */}
      
      {/* Only show CardioIntelligenceCard - it now uses real AcuVital data */}
      <CardioIntelligenceCard patientId={twinState.patientId} />

      <DiseaseProgressionCard patientId={twinState.patientId} />
      <PredictionsPanel patientId={twinState.patientId} />
      
      {/* Simulation section - Pilot Program Only */}
      {isPilotUser && isClinician && twinState.modelId ? (
        <>
          <Card className="border-amber-500/30 bg-amber-50/50 dark:bg-amber-950/20">
            <CardContent className="pt-4">
              <div className="flex items-center gap-2">
                <Badge variant="outline" className="bg-amber-100 text-amber-700 dark:bg-amber-900 dark:text-amber-300">
                  State Pilot Program
                </Badge>
                <span className="text-xs text-muted-foreground">
                  Simulation features active for approved pilot participants
                </span>
              </div>
            </CardContent>
          </Card>
          <SimulationRunner patientId={twinState.patientId} modelId={twinState.modelId} />
          <WhatIfViewer patientId={twinState.patientId} />
        </>
      ) : (
        <Card className="border-dashed border-2">
          <CardContent className="pt-6 text-center">
            <div className="flex flex-col items-center gap-3">
              <div className="p-3 rounded-full bg-muted">
                <Lock className="h-6 w-6 text-muted-foreground" />
              </div>
              <div>
                <p className="font-medium text-foreground">Simulation Features Restricted</p>
                <p className="text-sm text-muted-foreground mt-1">
                  What-if simulations and intervention modeling are available only to 
                  approved State Pilot Program participants.
                </p>
              </div>
              <Badge variant="outline" className="text-xs">
                Contact your administrator for pilot program access
              </Badge>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
