import { useTwinSphere } from "../../context/useTwinSphere";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Info } from "lucide-react";
import { LLMReportsPanel } from "../../components/LLMReportsPanel";
import { InterventionRecommender } from "../../components/InterventionRecommender";
import { ExplainabilityPanel } from "../../components/ExplainabilityPanel";
import { ClinicianExplanation } from "./ClinicianExplanation";
import { PatientExplanation } from "./PatientExplanation";
import { NudgesPanel } from "./NudgesPanel";
import { DTxPanel } from "./DTxPanel";
import { AvatarPanel } from "./AvatarPanel";
import { WeeklyInsights } from "./WeeklyInsights";
import { TwinLearningsPanel } from "./TwinLearningsPanel";
import { LearningTimelinePanel } from "./LearningTimelinePanel";
import { SimulationLabPanel } from "./SimulationLabPanel";
import { TherapySimulatorPanel } from "./TherapySimulatorPanel";
export function InsightsPanel() {
  const { twinState, isClinician } = useTwinSphere();

  return (
    <div className="space-y-6">
      <Card className="border-primary/20 bg-gradient-to-br from-primary/5 to-transparent">
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center gap-2 text-lg">
            <div className="p-1.5 rounded-lg bg-primary/10"><Info className="h-4 w-4 text-primary" /></div>
            Insights & Coaching
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground">
            AI-generated clinical insights and patient-friendly explanations. Includes intervention recommendations, 
            behavioral nudges, and detailed explainability reports showing how predictions were made.
          </p>
        </CardContent>
      </Card>

      {/* PLLM: Twin Intelligence & Longitudinal Learning */}
      <TwinLearningsPanel twinId={twinState.patientId} />

      {/* AI-Powered Therapy Simulator */}
      <TherapySimulatorPanel twinId={twinState.patientId} />

      <div className="grid gap-6 md:grid-cols-2">
        <LearningTimelinePanel twinId={twinState.patientId} />
        <SimulationLabPanel twinId={twinState.patientId} />
      </div>

      <WeeklyInsights patientId={twinState.patientId} />
      
      {isClinician ? (
        <ClinicianExplanation patientId={twinState.patientId} />
      ) : (
        <PatientExplanation patientId={twinState.patientId} />
      )}

      <div className="grid gap-6 md:grid-cols-2">
        <NudgesPanel patientId={twinState.patientId} />
        <DTxPanel patientId={twinState.patientId} />
      </div>

      <AvatarPanel patientId={twinState.patientId} />

      <LLMReportsPanel patientId={twinState.patientId} isClinician={isClinician} />
      <InterventionRecommender patientId={twinState.patientId} isClinician={isClinician} />
      <ExplainabilityPanel patientId={twinState.patientId} />
    </div>
  );
}
