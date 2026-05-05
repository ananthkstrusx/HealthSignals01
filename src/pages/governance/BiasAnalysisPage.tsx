import React from 'react';
import { Users } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';

const ageData = [
  { group: '18-30', acuvital: 94, physiotrace: 92, twinsphere: 90 },
  { group: '31-50', acuvital: 95, physiotrace: 93, twinsphere: 91 },
  { group: '51-70', acuvital: 92, physiotrace: 89, twinsphere: 88 },
  { group: '70+', acuvital: 88, physiotrace: 85, twinsphere: 84 },
];

const genderData = [
  { group: 'Male', acuvital: 93, physiotrace: 91, twinsphere: 89 },
  { group: 'Female', acuvital: 94, physiotrace: 92, twinsphere: 90 },
  { group: 'Other', acuvital: 91, physiotrace: 88, twinsphere: 87 },
];

const sections = [
  { title: 'AcuVital One — Signal Robustness', items: ['Skin tone variability: ±2.1% accuracy range', 'Ambient light conditions: stable above 200 lux', 'Motion artifact tolerance: validated to 3g acceleration'] },
  { title: 'PhysioTrace™ — Recovery Accuracy', items: ['Baseline mobility level affects prediction window', 'Post-surgical vs. chronic rehab: separate models', 'Elderly population (70+): wider confidence intervals'] },
  { title: 'TwinSphere — Simulation Stability', items: ['Multi-morbidity cohorts: validated to 3 concurrent conditions', 'Data density threshold: minimum 12 data points for trajectory', 'Population-specific calibration for South Asian demographics'] },
];

const BiasAnalysisPage: React.FC = () => {
  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <Users className="h-5 w-5 text-[hsl(var(--united-navy))]" />
        <h2 className="text-xl font-bold text-foreground">Bias & Subpopulation Analysis</h2>
        <Badge variant="secondary" className="text-[10px]">BODH</Badge>
      </div>

      {/* Age Band Performance */}
      <Card className="border-[hsl(var(--united-navy)/0.15)]">
        <CardHeader className="pb-2"><CardTitle className="text-sm">Performance by Age Band (Accuracy %)</CardTitle></CardHeader>
        <CardContent>
          <div className="h-[220px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={ageData}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="group" tick={{ fontSize: 11 }} />
                <YAxis domain={[80, 100]} tick={{ fontSize: 11 }} />
                <Tooltip />
                <Bar dataKey="acuvital" fill="hsl(210, 100%, 13%)" name="AcuVital" />
                <Bar dataKey="physiotrace" fill="hsl(45, 80%, 45%)" name="PhysioTrace" />
                <Bar dataKey="twinsphere" fill="hsl(210, 100%, 50%)" name="TwinSphere" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </CardContent>
      </Card>

      {/* Gender Performance */}
      <Card className="border-[hsl(var(--united-navy)/0.15)]">
        <CardHeader className="pb-2"><CardTitle className="text-sm">Performance by Gender (Accuracy %)</CardTitle></CardHeader>
        <CardContent>
          <div className="h-[200px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={genderData}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="group" tick={{ fontSize: 11 }} />
                <YAxis domain={[80, 100]} tick={{ fontSize: 11 }} />
                <Tooltip />
                <Bar dataKey="acuvital" fill="hsl(210, 100%, 13%)" name="AcuVital" />
                <Bar dataKey="physiotrace" fill="hsl(45, 80%, 45%)" name="PhysioTrace" />
                <Bar dataKey="twinsphere" fill="hsl(210, 100%, 50%)" name="TwinSphere" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </CardContent>
      </Card>

      {/* Product-Specific Notes */}
      {sections.map((section) => (
        <Card key={section.title} className="border-[hsl(var(--united-navy)/0.15)]">
          <CardHeader className="pb-2"><CardTitle className="text-sm">{section.title}</CardTitle></CardHeader>
          <CardContent>
            <ul className="text-sm text-muted-foreground space-y-1">
              {section.items.map((item, i) => <li key={i}>• {item}</li>)}
            </ul>
          </CardContent>
        </Card>
      ))}
    </div>
  );
};

export default BiasAnalysisPage;
