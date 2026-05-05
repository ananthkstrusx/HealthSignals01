import React from 'react';
import { AlertTriangle } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';

interface ScenarioCard {
  scenario: string;
  description: string;
  clinicalMeaning: string;
  products: string[];
  severity: 'low' | 'medium' | 'high';
}

const scenarios: ScenarioCard[] = [
  { scenario: 'Noisy Signal Input', description: 'High ambient light, motion artifacts, or poor sensor contact during rPPG capture.', clinicalMeaning: 'The system may suppress outputs or widen confidence intervals. No false clinical alerts are generated — the system defaults to "insufficient data" rather than guessing.', products: ['AcuVital One'], severity: 'medium' },
  { scenario: 'Missing Data Windows', description: 'Gaps of 2+ hours in continuous monitoring due to device removal or connectivity loss.', clinicalMeaning: 'Trend calculations are paused until sufficient data resumes. Historical trends are preserved but new predictions are withheld to avoid misleading conclusions.', products: ['AcuVital One', 'PhysioTrace™'], severity: 'medium' },
  { scenario: 'Extreme Physiological Values', description: 'Heart rate <40 or >180 bpm, SpO2 <80%, or blood pressure >200/120 mmHg.', clinicalMeaning: 'The system flags these as potentially pathological and requires human verification before displaying. Auto-suppression prevents display of uncorroborated extreme values.', products: ['AcuVital One'], severity: 'high' },
  { scenario: 'Rapid Recovery Trajectory Change', description: 'Patient shows sudden 30%+ improvement or decline in functional metrics within 48 hours.', clinicalMeaning: 'The system marks the trajectory as "anomalous" and requires clinician confirmation. Abrupt changes may indicate measurement error, acute event, or genuine rapid change.', products: ['PhysioTrace™'], severity: 'high' },
  { scenario: 'Conflicting Multi-morbidity Inputs', description: 'Digital twin receives contradictory medication and lifestyle inputs (e.g., statin + high-fat diet escalation).', clinicalMeaning: 'Simulation outputs carry elevated uncertainty bands. The system explicitly notes conflicting inputs and recommends data reconciliation before clinical use.', products: ['TwinSphere'], severity: 'medium' },
  { scenario: 'Population Underrepresentation', description: 'Patient demographics fall outside the primary training cohort distribution.', clinicalMeaning: 'Confidence scores are automatically reduced. Outputs carry a "limited population data" disclaimer. BODH benchmarking flags for inclusion in next validation cycle.', products: ['AcuVital One', 'PhysioTrace™', 'TwinSphere'], severity: 'low' },
  { scenario: 'Concurrent Model Drift', description: 'Two or more models show simultaneous accuracy degradation across different products.', clinicalMeaning: 'System-wide safety review is triggered. All affected models enter "supervised mode" where outputs require explicit clinician acknowledgment.', products: ['AcuVital One', 'PhysioTrace™', 'TwinSphere'], severity: 'high' },
  { scenario: 'Calibration Expiry', description: 'Patient calibration data is older than the recommended recalibration window (30 days).', clinicalMeaning: 'Outputs are marked as "calibration pending" with reduced confidence. The system prompts for recalibration but does not block access to historical trends.', products: ['AcuVital One'], severity: 'low' },
];

const severityColors = { low: 'bg-blue-100 text-blue-800', medium: 'bg-amber-100 text-amber-800', high: 'bg-red-100 text-red-800' };

const StressTestingPage: React.FC = () => {
  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <AlertTriangle className="h-5 w-5 text-[hsl(var(--united-navy))]" />
        <h2 className="text-xl font-bold text-foreground">Stress & Failure Testing</h2>
      </div>
      <p className="text-sm text-muted-foreground">Known failure modes and edge-case scenarios with plain clinical explanations.</p>

      {scenarios.map((s) => (
        <Card key={s.scenario} className="border-[hsl(var(--united-navy)/0.15)]">
          <CardHeader className="pb-2">
            <div className="flex items-center justify-between">
              <CardTitle className="text-sm">{s.scenario}</CardTitle>
              <div className="flex items-center gap-1.5">
                {s.products.map((p) => <Badge key={p} variant="outline" className="text-[10px]">{p}</Badge>)}
                <Badge className={`text-[10px] ${severityColors[s.severity]}`}>{s.severity}</Badge>
              </div>
            </div>
          </CardHeader>
          <CardContent className="space-y-2">
            <p className="text-sm text-muted-foreground">{s.description}</p>
            <div className="p-3 rounded-lg bg-muted/50">
              <p className="text-xs font-semibold text-foreground mb-1">What this means clinically:</p>
              <p className="text-xs text-muted-foreground">{s.clinicalMeaning}</p>
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  );
};

export default StressTestingPage;
