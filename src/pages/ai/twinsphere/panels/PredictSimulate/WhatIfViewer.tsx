import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { GitBranch, ArrowRight } from "lucide-react";
import { Badge } from "@/components/ui/badge";

interface SimulationResult {
  id: string;
  name: string;
  baseline: number;
  simulated: number;
  unit: string;
  impact: 'positive' | 'negative' | 'neutral';
}

interface WhatIfViewerProps {
  patientId: string;
  simulationId?: string;
}

const mockResults: SimulationResult[] = [
  { id: 'sbp', name: 'Systolic BP', baseline: 142, simulated: 128, unit: 'mmHg', impact: 'positive' },
  { id: 'dbp', name: 'Diastolic BP', baseline: 88, simulated: 82, unit: 'mmHg', impact: 'positive' },
  { id: 'hr', name: 'Heart Rate', baseline: 78, simulated: 72, unit: 'bpm', impact: 'positive' },
  { id: 'glucose', name: 'Blood Glucose', baseline: 126, simulated: 118, unit: 'mg/dL', impact: 'positive' },
];

export function WhatIfViewer({ patientId, simulationId }: WhatIfViewerProps) {
  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center gap-2 text-base">
          <div className="p-1.5 rounded-lg bg-violet-500/10">
            <GitBranch className="h-4 w-4 text-violet-500" />
          </div>
          Simulation Comparison
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="mb-4 p-3 rounded-lg bg-muted/50">
          <p className="text-sm text-muted-foreground">
            <strong>Scenario:</strong> Increase Lisinopril from 10mg to 20mg daily
          </p>
        </div>
        
        <div className="space-y-3">
          <div className="grid grid-cols-3 text-xs font-medium text-muted-foreground pb-2 border-b">
            <span>Parameter</span>
            <span className="text-center">Current → Projected</span>
            <span className="text-right">Impact</span>
          </div>
          
          {mockResults.map((result) => {
            const diff = result.simulated - result.baseline;
            const diffPercent = ((diff / result.baseline) * 100).toFixed(1);
            
            return (
              <div key={result.id} className="grid grid-cols-3 items-center py-2">
                <span className="text-sm font-medium">{result.name}</span>
                <div className="flex items-center justify-center gap-2 text-sm">
                  <span className="text-muted-foreground">{result.baseline}</span>
                  <ArrowRight className="h-3 w-3 text-muted-foreground" />
                  <span className="font-medium">{result.simulated}</span>
                  <span className="text-xs text-muted-foreground">{result.unit}</span>
                </div>
                <div className="flex justify-end">
                  <Badge 
                    variant="outline" 
                    className={result.impact === 'positive' 
                      ? 'bg-green-500/10 text-green-600 border-green-200' 
                      : result.impact === 'negative'
                      ? 'bg-red-500/10 text-red-600 border-red-200'
                      : 'bg-gray-500/10 text-gray-600 border-gray-200'
                    }
                  >
                    {diff > 0 ? '+' : ''}{diffPercent}%
                  </Badge>
                </div>
              </div>
            );
          })}
        </div>
      </CardContent>
    </Card>
  );
}
