import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Users, Smartphone, Sun } from 'lucide-react';

interface FairnessMetric {
  category: string;
  subgroups: {
    name: string;
    bias: number;
    performance: number;
    syntheticAugmentation: number;
  }[];
}

const fairnessData: FairnessMetric[] = [
  {
    category: 'Demographics',
    subgroups: [
      { name: 'Age 18-35', bias: 0.12, performance: 94, syntheticAugmentation: 8 },
      { name: 'Age 36-55', bias: 0.15, performance: 95, syntheticAugmentation: 5 },
      { name: 'Age 56+', bias: 0.18, performance: 93, syntheticAugmentation: 15 }
    ]
  },
  {
    category: 'Skin Tone (Fitzpatrick)',
    subgroups: [
      { name: 'Type I-II', bias: 0.14, performance: 94, syntheticAugmentation: 6 },
      { name: 'Type III-IV', bias: 0.13, performance: 95, syntheticAugmentation: 4 },
      { name: 'Type V-VI', bias: 0.16, performance: 93, syntheticAugmentation: 18 }
    ]
  },
  {
    category: 'Device Models',
    subgroups: [
      { name: 'iPhone 13+', bias: 0.11, performance: 96, syntheticAugmentation: 3 },
      { name: 'Samsung S21+', bias: 0.14, performance: 94, syntheticAugmentation: 7 },
      { name: 'Other devices', bias: 0.17, performance: 92, syntheticAugmentation: 12 }
    ]
  },
  {
    category: 'Lighting Conditions',
    subgroups: [
      { name: 'Bright/Natural', bias: 0.10, performance: 96, syntheticAugmentation: 2 },
      { name: 'Indoor/Moderate', bias: 0.14, performance: 94, syntheticAugmentation: 6 },
      { name: 'Low light', bias: 0.19, performance: 91, syntheticAugmentation: 22 }
    ]
  }
];

const getCategoryIcon = (category: string) => {
  if (category.includes('Demographics')) return Users;
  if (category.includes('Device')) return Smartphone;
  if (category.includes('Lighting')) return Sun;
  return Users;
};

export const FairnessMonitor: React.FC = () => {
  return (
    <div className="space-y-4">
      {fairnessData.map((metric) => {
        const Icon = getCategoryIcon(metric.category);
        const maxBiasDelta = Math.max(...metric.subgroups.map(s => s.bias)) - Math.min(...metric.subgroups.map(s => s.bias));
        const fairnessPass = maxBiasDelta <= 0.2;

        return (
          <Card key={metric.category}>
            <CardHeader>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <Icon className="h-5 w-5 text-primary" />
                  <CardTitle className="text-lg">{metric.category}</CardTitle>
                </div>
                <Badge className={fairnessPass ? 'bg-green-100 text-green-800 border-green-200' : 'bg-amber-100 text-amber-800 border-amber-200'}>
                  {fairnessPass ? 'Pass' : 'Review'} (Δbias: {maxBiasDelta.toFixed(2)})
                </Badge>
              </div>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {metric.subgroups.map((subgroup) => (
                  <div key={subgroup.name} className="space-y-2">
                    <div className="flex justify-between items-center">
                      <span className="font-medium">{subgroup.name}</span>
                      <div className="flex gap-4 text-sm">
                        <span className="text-muted-foreground">
                          Bias: <span className="font-medium">{subgroup.bias.toFixed(2)}</span>
                        </span>
                        <span className="text-muted-foreground">
                          Performance: <span className="font-medium">{subgroup.performance}%</span>
                        </span>
                      </div>
                    </div>
                    <div className="space-y-1">
                      <div className="flex justify-between text-xs text-muted-foreground">
                        <span>Synthetic Augmentation</span>
                        <span>{subgroup.syntheticAugmentation}%</span>
                      </div>
                      <Progress value={subgroup.syntheticAugmentation} className="h-1.5" />
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        );
      })}

      <Card>
        <CardHeader>
          <CardTitle>Explainability Factors</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-3 text-sm">
            <div className="p-3 bg-muted rounded-lg">
              <div className="font-medium mb-2">Key Deviation Factors (Ranked by Impact)</div>
              <ul className="space-y-1 text-muted-foreground">
                <li>1. Lighting conditions (variance: 42%)</li>
                <li>2. Motion artifacts (variance: 28%)</li>
                <li>3. ROI signal-to-noise ratio (variance: 18%)</li>
                <li>4. Device camera quality (variance: 12%)</li>
              </ul>
            </div>
            <div className="flex justify-between items-center p-3 border rounded-lg">
              <span className="text-muted-foreground">Overall Fairness Status</span>
              <Badge className="bg-green-100 text-green-800 border-green-200">
                Pass (p = 0.08 {'>'}  0.05)
              </Badge>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};
