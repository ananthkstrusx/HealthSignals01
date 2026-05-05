import React, { useState } from 'react';
import { GitBranch, RotateCcw, ChevronDown, ChevronUp } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { useToast } from '@/hooks/use-toast';

interface ModelVersion {
  version: string;
  date: string;
  rationale: string;
  performanceDelta: string;
  approvalStatus: string;
  approvedBy: string;
  changelog: string[];
}

interface ProductRegistry {
  product: string;
  models: { name: string; versions: ModelVersion[] }[];
}

const registry: ProductRegistry[] = [
  { product: 'AcuVital One', models: [
    { name: 'Signal Interpreter', versions: [
      { version: 'v2.1.0', date: '2026-02-15', rationale: 'Improved motion artifact filtering for elderly patients', performanceDelta: '+1.2% accuracy, -0.3% false positive rate', approvalStatus: 'Approved', approvedBy: 'Dr. R. Mehta', changelog: ['Enhanced Butterworth bandpass filter parameters', 'Added adaptive thresholding for skin tone variability', 'Updated persistence window from 3 to 5 scans'] },
      { version: 'v2.0.3', date: '2026-01-20', rationale: 'Calibration decay factor adjustment', performanceDelta: '+0.5% accuracy for uncalibrated users', approvalStatus: 'Approved', approvedBy: 'Dr. S. Chen', changelog: ['Reduced calibration decay from 0.95 to 0.90', 'Added demographic-aware confidence adjustments'] },
    ]},
    { name: 'Biomarker Estimator', versions: [
      { version: 'v1.8.3', date: '2026-02-10', rationale: 'Added hemoglobin estimation pathway', performanceDelta: 'New capability — baseline established', approvalStatus: 'Approved', approvedBy: 'Dr. R. Mehta', changelog: ['Integrated rPPG-based hemoglobin estimation', 'Set initial confidence threshold at 70%', 'Added suppression for melanin index >0.8'] },
    ]},
  ]},
  { product: 'PhysioTrace™', models: [
    { name: 'Recovery Predictor', versions: [
      { version: 'v1.4.0', date: '2026-02-08', rationale: 'Separate pathways for surgical vs. chronic rehab', performanceDelta: '+3.1% accuracy for post-surgical cohort', approvalStatus: 'Approved', approvedBy: 'Dr. A. Kumar', changelog: ['Split model into surgical and chronic rehabilitation pathways', 'Added baseline mobility scoring integration', 'Widened confidence intervals for 70+ age group'] },
    ]},
    { name: 'Mobility Analyzer', versions: [
      { version: 'v1.2.1', date: '2026-01-20', rationale: 'Suspended — high override rate detected', performanceDelta: '-2.4% accuracy in home-based measurements', approvalStatus: 'Suspended', approvedBy: 'System Auto-Suspend', changelog: ['Override rate exceeded 8/30 threshold', 'Root cause: sensor placement variability in home setting', 'Remediation: additional calibration step planned for v1.3.0'] },
    ]},
  ]},
  { product: 'TwinSphere', models: [
    { name: 'Risk Trajectory Engine', versions: [
      { version: 'v1.2.0', date: '2026-02-01', rationale: 'South Asian demographic calibration', performanceDelta: '+2.8% accuracy for target demographic', approvalStatus: 'Approved', approvedBy: 'Dr. P. Sharma', changelog: ['Added population-specific cardiovascular risk coefficients', 'Integrated QRISK3 validation dataset', 'Updated uncertainty quantification methodology'] },
    ]},
  ]},
];

const ModelRegistryPage: React.FC = () => {
  const { toast } = useToast();
  const [expanded, setExpanded] = useState<string | null>(null);

  const toggleExpand = (key: string) => setExpanded((prev) => prev === key ? null : key);

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <GitBranch className="h-5 w-5 text-[hsl(var(--united-navy))]" />
        <h2 className="text-xl font-bold text-foreground">Model Registry & Traceability</h2>
      </div>

      {registry.map((product) => (
        <div key={product.product} className="space-y-3">
          <h2 className="text-base font-semibold text-foreground">{product.product}</h2>
          {product.models.map((model) => (
            <Card key={model.name} className="border-[hsl(var(--united-navy)/0.15)]">
              <CardHeader className="pb-2"><CardTitle className="text-sm">{model.name}</CardTitle></CardHeader>
              <CardContent className="space-y-2">
                {model.versions.map((v) => {
                  const key = `${model.name}-${v.version}`;
                  const isExpanded = expanded === key;
                  return (
                    <div key={v.version} className="border rounded-lg p-3">
                      <div className="flex items-center justify-between cursor-pointer" onClick={() => toggleExpand(key)}>
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-mono font-medium">{v.version}</span>
                          <span className="text-xs text-muted-foreground">{v.date}</span>
                          <Badge className={`text-[10px] ${v.approvalStatus === 'Approved' ? 'bg-emerald-100 text-emerald-800' : v.approvalStatus === 'Suspended' ? 'bg-amber-100 text-amber-800' : 'bg-red-100 text-red-800'}`}>
                            {v.approvalStatus}
                          </Badge>
                        </div>
                        <div className="flex items-center gap-1">
                          <Button size="sm" variant="ghost" className="h-6 px-2 text-red-600" onClick={(e) => { e.stopPropagation(); toast({ title: 'Rollback initiated', description: `Rolling back to ${v.version}` }); }}>
                            <RotateCcw className="h-3 w-3" />
                          </Button>
                          {isExpanded ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
                        </div>
                      </div>
                      {isExpanded && (
                        <div className="mt-3 space-y-2 text-xs text-muted-foreground">
                          <p><strong>Rationale:</strong> {v.rationale}</p>
                          <p><strong>Performance:</strong> {v.performanceDelta}</p>
                          <p><strong>Approved by:</strong> {v.approvedBy}</p>
                          <div>
                            <strong>Changelog:</strong>
                            <ul className="mt-1 space-y-0.5 ml-3">
                              {v.changelog.map((c, i) => <li key={i}>• {c}</li>)}
                            </ul>
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </CardContent>
            </Card>
          ))}
        </div>
      ))}
    </div>
  );
};

export default ModelRegistryPage;
