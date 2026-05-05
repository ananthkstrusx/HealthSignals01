import React from 'react';
import { Shield, Download, HeartPulse, Navigation, Globe } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { useToast } from '@/hooks/use-toast';

const products = [
  {
    name: 'AcuVital One',
    icon: HeartPulse,
    version: 'v2.1.0 — 2026-02-15',
    does: 'Analyzes non-invasive physiological signals to identify patterns and deviations from baseline health states.',
    doesNot: 'Does NOT provide clinical diagnosis, treatment recommendations, or replace physician decision-making.',
    oversight: [
      'All signal interpretations require clinician review before clinical action',
      'Confidence scores below threshold trigger mandatory human review',
      'No auto-generated clinical recommendations — advisory only',
    ],
  },
  {
    name: 'PhysioTrace™',
    icon: Navigation,
    version: 'v1.4.0 — 2026-02-10',
    does: 'Tracks longitudinal functional recovery and mobility trends to support rehabilitation planning.',
    doesNot: 'Does NOT replace clinical assessment, prescribe exercises, or determine treatment endpoints.',
    oversight: [
      'Recovery scores require clinician interpretation before care plan changes',
      'Trajectory predictions are advisory — clinician sign-off mandatory',
      'Functional milestones must be confirmed by clinical observation',
    ],
  },
  {
    name: 'TwinSphere',
    icon: Globe,
    version: 'v1.2.0 — 2026-02-01',
    does: 'Simulates longitudinal health scenarios and risk trajectories using digital twin modeling.',
    doesNot: 'Does NOT prescribe treatments, recommend interventions, or replace expert clinical judgment.',
    oversight: [
      'Simulation assumptions must be reviewed by domain expert before use',
      'Risk forecasts carry mandatory uncertainty disclaimers',
      'All simulation parameters are auditable and version-controlled',
    ],
  },
];

const AIPurposeBoundariesPage: React.FC = () => {
  const { toast } = useToast();

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <Shield className="h-5 w-5 text-[hsl(var(--united-navy))]" />
        <h2 className="text-xl font-bold text-foreground">AI Purpose & Boundaries</h2>
      </div>

      {products.map((p) => {
        const Icon = p.icon;
        return (
          <Card key={p.name} className="border-[hsl(var(--united-navy)/0.15)]">
            <CardHeader className="pb-2">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Icon className="h-5 w-5 text-[hsl(var(--united-navy))]" />
                  <CardTitle className="text-base">{p.name}</CardTitle>
                </div>
                <Badge variant="secondary" className="text-[10px]">{p.version}</Badge>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <p className="text-xs font-semibold text-emerald-700 mb-1">WHAT IT DOES</p>
                <p className="text-sm text-muted-foreground">{p.does}</p>
              </div>
              <div>
                <p className="text-xs font-semibold text-destructive mb-1">WHAT IT DOES NOT DO</p>
                <p className="text-sm text-muted-foreground">{p.doesNot}</p>
              </div>
              <div>
                <p className="text-xs font-semibold text-[hsl(var(--united-navy))] mb-1">MANDATORY HUMAN OVERSIGHT</p>
                <ul className="text-sm text-muted-foreground space-y-1">
                  {p.oversight.map((item, i) => (
                    <li key={i}>• {item}</li>
                  ))}
                </ul>
              </div>
              <Button variant="outline" size="sm" onClick={() => toast({ title: 'Generating PDF', description: `${p.name} compliance PDF will be ready shortly.` })}>
                <Download className="mr-2 h-3 w-3" /> Download Compliance PDF
              </Button>
            </CardContent>
          </Card>
        );
      })}
    </div>
  );
};

export default AIPurposeBoundariesPage;
