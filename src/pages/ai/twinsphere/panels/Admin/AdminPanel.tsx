import { useTwinSphere } from "../../context/useTwinSphere";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Users, Info, Shield } from "lucide-react";
import { ModelGovernancePanel } from "../../components/ModelGovernancePanel";
import { IntegrationHubPanel } from "../../components/IntegrationHubPanel";
import { SafetyCompliancePanel } from "../../components/SafetyCompliancePanel";
import { CohortDashboard } from "./CohortDashboard";
import { DriftMonitor } from "./DriftMonitor";

import { ModelAudit } from "./ModelAudit";
import TwinSphereGovernancePanel from "@/components/twinsphere/TwinSphereGovernancePanel";

export function AdminPanel() {
  const { twinState } = useTwinSphere();

  return (
    <div className="space-y-6">
      <Card className="border-primary/20 bg-gradient-to-br from-primary/5 to-transparent">
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center gap-2 text-lg">
            <div className="p-1.5 rounded-lg bg-primary/10"><Info className="h-4 w-4 text-primary" /></div>
            Admin / Cohort Intelligence
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground">
            Administrative tools for model governance, system integrations, and safety compliance. 
            Access population-level analytics and model audit trails.
          </p>
        </CardContent>
      </Card>

      {/* AcuVital One Governance Integration */}
      <Card className="border-purple-500/20">
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center gap-2 text-lg">
            <div className="p-1.5 rounded-lg bg-purple-500/10"><Shield className="h-4 w-4 text-purple-500" /></div>
            AcuVital One Governance Bridge
          </CardTitle>
        </CardHeader>
        <CardContent>
          <TwinSphereGovernancePanel />
        </CardContent>
      </Card>

      <CohortDashboard patientId={twinState.patientId} />
      
      <div className="grid gap-6 md:grid-cols-2">
        <DriftMonitor patientId={twinState.patientId} />
        <ModelAudit patientId={twinState.patientId} />
      </div>

      
      <ModelGovernancePanel patientId={twinState.patientId} />
      <IntegrationHubPanel patientId={twinState.patientId} />
      <SafetyCompliancePanel patientId={twinState.patientId} />
    </div>
  );
}