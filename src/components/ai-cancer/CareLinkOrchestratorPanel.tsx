import React from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

const CareLinkOrchestratorPanel: React.FC = () => {
  return (
    <Card>
      <CardHeader>
        <CardTitle>CareLink Orchestrator</CardTitle>
      </CardHeader>
      <CardContent className="space-y-3 text-sm">
        <div className="text-muted-foreground">
          Persona routing by kin proximity, faith metadata, language, and emotional bandwidth with urgency buffering from DACP.
        </div>
        <ul className="list-disc ml-6 space-y-1">
          
          <li>CNS drift + high stress + single caregiver → bilingual psych-oncology scheduling + mindfulness link.</li>
          <li>Reproductive alert in faith-sensitive setting → discreet referral + resonant education module.</li>
        </ul>
      </CardContent>
    </Card>
  );
};

export default CareLinkOrchestratorPanel;
