import React from 'react';
import { CheckSquare } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';

type ValidationStatus = 'Experimental' | 'Internally Validated' | 'Externally Benchmarked';
const statusColors: Record<ValidationStatus, string> = {
  'Experimental': 'bg-amber-100 text-amber-800',
  'Internally Validated': 'bg-blue-100 text-blue-800',
  'Externally Benchmarked': 'bg-emerald-100 text-emerald-800',
};

interface GroundTruthEntry {
  output: string;
  groundTruth: string;
  validationSource: string;
  limitations: string;
  status: ValidationStatus;
}

const acuvitalEntries: GroundTruthEntry[] = [
  { output: 'Heart Rate', groundTruth: 'ECG-derived R-R intervals', validationSource: 'Clinical-grade 12-lead ECG', limitations: 'Motion artifacts >3g may reduce accuracy', status: 'Externally Benchmarked' },
  { output: 'Blood Pressure Trend', groundTruth: 'Cuff-based sphygmomanometer', validationSource: 'Calibration against validated device', limitations: 'Requires periodic recalibration; not suitable for acute hypertensive crisis', status: 'Internally Validated' },
  { output: 'SpO2 Estimate', groundTruth: 'Pulse oximetry (FDA-cleared)', validationSource: 'Controlled desaturation study', limitations: 'Reduced accuracy in low perfusion states', status: 'Internally Validated' },
  { output: 'Stress Index', groundTruth: 'HRV analysis (SDNN, RMSSD)', validationSource: 'Research-grade HRV monitors', limitations: 'Population-level patterns; individual variation exists', status: 'Experimental' },
];

const physiotraceEntries: GroundTruthEntry[] = [
  { output: 'Recovery Score', groundTruth: 'Clinician functional assessment', validationSource: 'Standardized rehab outcome scales (FIM, Barthel)', limitations: 'Subjective component in ground truth assessment', status: 'Internally Validated' },
  { output: 'Mobility Trend', groundTruth: 'Timed Up and Go (TUG) test', validationSource: 'Physiotherapist-administered TUG', limitations: 'Home-based measurements have wider variance', status: 'Internally Validated' },
  { output: 'Fall Risk Prediction', groundTruth: 'Longitudinal fall incident records', validationSource: '12-month prospective follow-up', limitations: 'Under-reporting of minor falls', status: 'Experimental' },
];

const twinsphereEntries: GroundTruthEntry[] = [
  { output: 'Cardiovascular Risk Trajectory', groundTruth: 'Framingham/QRISK3 validated outcomes', validationSource: 'Longitudinal cohort data', limitations: 'Population-derived; individual risk may differ', status: 'Externally Benchmarked' },
  { output: 'Medication Impact Simulation', groundTruth: 'Published pharmacokinetic models', validationSource: 'Peer-reviewed PK/PD studies', limitations: 'Assumes standard adherence patterns', status: 'Experimental' },
  { output: 'Multi-morbidity Interaction', groundTruth: 'Clinical expert panel consensus', validationSource: 'Delphi method expert validation', limitations: 'Limited real-world longitudinal data for 3+ conditions', status: 'Experimental' },
];

const renderTable = (title: string, entries: GroundTruthEntry[]) => (
  <Card className="border-[hsl(var(--united-navy)/0.15)]">
    <CardHeader className="pb-2"><CardTitle className="text-sm">{title}</CardTitle></CardHeader>
    <CardContent>
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b text-left">
              <th className="py-2 pr-3 text-xs font-semibold text-muted-foreground">AI Output</th>
              <th className="py-2 pr-3 text-xs font-semibold text-muted-foreground">Ground Truth</th>
              <th className="py-2 pr-3 text-xs font-semibold text-muted-foreground">Validation Source</th>
              <th className="py-2 pr-3 text-xs font-semibold text-muted-foreground">Limitations</th>
              <th className="py-2 text-xs font-semibold text-muted-foreground">Status</th>
            </tr>
          </thead>
          <tbody>
            {entries.map((e) => (
              <tr key={e.output} className="border-b last:border-0">
                <td className="py-2 pr-3 font-medium">{e.output}</td>
                <td className="py-2 pr-3 text-muted-foreground">{e.groundTruth}</td>
                <td className="py-2 pr-3 text-muted-foreground">{e.validationSource}</td>
                <td className="py-2 pr-3 text-muted-foreground text-xs">{e.limitations}</td>
                <td className="py-2"><Badge className={`text-[10px] ${statusColors[e.status]}`}>{e.status}</Badge></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </CardContent>
  </Card>
);

const GroundTruthPage: React.FC = () => {
  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <CheckSquare className="h-5 w-5 text-[hsl(var(--united-navy))]" />
        <h2 className="text-xl font-bold text-foreground">Ground Truth Definition</h2>
      </div>
      <p className="text-sm text-muted-foreground">Every AI output must have a defined ground truth, validation source, and documented limitations.</p>

      {renderTable('AcuVital One', acuvitalEntries)}
      {renderTable('PhysioTrace™', physiotraceEntries)}
      {renderTable('TwinSphere', twinsphereEntries)}
    </div>
  );
};

export default GroundTruthPage;
