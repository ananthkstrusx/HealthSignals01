import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Heart, Droplet, FlaskConical, Candy, Activity, Wind, TrendingUp, Brain, Zap } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';

interface BiomarkerModule {
  id: string;
  name: string;
  icon: React.ComponentType<{ className?: string }>;
  targets: {
    bias: string;
    cv: string;
    r2: string;
    sensitivity: string;
    specificity: string;
  };
  currentPerformance: {
    bias: number;
    cv: number;
    r2: number;
    sensitivity: number;
    specificity: number;
  };
  status: 'optimal' | 'acceptable' | 'needs_calibration';
  syntheticDataUsage: number;
}

const modules: BiomarkerModule[] = [
  {
    id: 'hemoglobin',
    name: 'Hemoglobin (Hb)',
    icon: Droplet,
    targets: { bias: '±0.2 g/dL', cv: '≤3%', r2: '≥0.95', sensitivity: '≥90%', specificity: '≥90%' },
    currentPerformance: { bias: 0.15, cv: 2.8, r2: 0.96, sensitivity: 92, specificity: 93 },
    status: 'optimal',
    syntheticDataUsage: 15
  },
  {
    id: 'hba1c',
    name: 'HbA1c',
    icon: FlaskConical,
    targets: { bias: '≤0.15%', cv: '≤4%', r2: '≥0.94', sensitivity: '≥90%', specificity: '≥90%' },
    currentPerformance: { bias: 0.12, cv: 3.5, r2: 0.95, sensitivity: 91, specificity: 92 },
    status: 'optimal',
    syntheticDataUsage: 18
  },
  {
    id: 'glucose',
    name: 'Blood Glucose',
    icon: Candy,
    targets: { bias: '≤5 mg/dL', cv: '≤4%', r2: '≥0.94', sensitivity: '≥90%', specificity: '≥90%' },
    currentPerformance: { bias: 4.2, cv: 3.8, r2: 0.94, sensitivity: 89, specificity: 91 },
    status: 'acceptable',
    syntheticDataUsage: 22
  },
  {
    id: 'blood_pressure',
    name: 'Blood Pressure',
    icon: Activity,
    targets: { bias: '≤2 mmHg', cv: '≤3%', r2: '≥0.94', sensitivity: '≥90%', specificity: '≥90%' },
    currentPerformance: { bias: 1.8, cv: 2.9, r2: 0.95, sensitivity: 91, specificity: 92 },
    status: 'optimal',
    syntheticDataUsage: 16
  },
  {
    id: 'cholesterol',
    name: 'Total Cholesterol',
    icon: Brain,
    targets: { bias: '≤3 mg/dL', cv: '≤4%', r2: '≥0.94', sensitivity: '≥90%', specificity: '≥90%' },
    currentPerformance: { bias: 2.7, cv: 3.6, r2: 0.94, sensitivity: 90, specificity: 91 },
    status: 'optimal',
    syntheticDataUsage: 19
  },
  {
    id: 'bilirubin',
    name: 'Total Bilirubin',
    icon: Zap,
    targets: { bias: '≤0.1 mg/dL', cv: '≤3%', r2: '≥0.94', sensitivity: '≥90%', specificity: '≥90%' },
    currentPerformance: { bias: 0.08, cv: 2.7, r2: 0.95, sensitivity: 92, specificity: 93 },
    status: 'optimal',
    syntheticDataUsage: 17
  },
  {
    id: 'heart_rate',
    name: 'Heart Rate',
    icon: Heart,
    targets: { bias: '≤1 bpm', cv: '≤2%', r2: '≥0.98', sensitivity: '≥95%', specificity: '≥95%' },
    currentPerformance: { bias: 0.8, cv: 1.5, r2: 0.98, sensitivity: 96, specificity: 97 },
    status: 'optimal',
    syntheticDataUsage: 10
  },
  {
    id: 'spo2',
    name: 'SpO₂',
    icon: Activity,
    targets: { bias: '≤1%', cv: '≤2%', r2: '≥0.95', sensitivity: '≥92%', specificity: '≥92%' },
    currentPerformance: { bias: 0.9, cv: 1.8, r2: 0.96, sensitivity: 93, specificity: 94 },
    status: 'optimal',
    syntheticDataUsage: 12
  },
  {
    id: 'respiratory_rate',
    name: 'Respiratory Rate',
    icon: Wind,
    targets: { bias: '≤1 bpm', cv: '≤4%', r2: '≥0.95', sensitivity: '≥90%', specificity: '≥90%' },
    currentPerformance: { bias: 0.7, cv: 3.2, r2: 0.95, sensitivity: 91, specificity: 90 },
    status: 'optimal',
    syntheticDataUsage: 14
  }
];

export const ModuleCalibrationPanel: React.FC = () => {
  const [selectedModule, setSelectedModule] = useState(modules[0]);
  const { toast } = useToast();

  const handleRecalibrate = (moduleId: string) => {
    toast({
      title: "Calibration Initiated",
      description: `Starting recalibration for ${selectedModule.name} with synthetic data augmentation`,
    });
  };

  const getStatusBadge = (status: BiomarkerModule['status']) => {
    switch (status) {
      case 'optimal':
        return <Badge className="bg-green-100 text-green-800 border-green-200">Optimal</Badge>;
      case 'acceptable':
        return <Badge className="bg-amber-100 text-amber-800 border-amber-200">Acceptable</Badge>;
      case 'needs_calibration':
        return <Badge variant="destructive">Needs Calibration</Badge>;
    }
  };

  return (
    <div className="space-y-4">
      <Tabs value={selectedModule.id} onValueChange={(id) => setSelectedModule(modules.find(m => m.id === id)!)}>
        <div className="w-full overflow-x-auto">
          <TabsList className="inline-flex w-full min-w-max md:grid md:grid-cols-3 lg:grid-cols-9 gap-1">
            {modules.map((module) => {
              const Icon = module.icon;
              return (
                <TabsTrigger 
                  key={module.id} 
                  value={module.id} 
                  className="flex items-center gap-2 min-w-[120px] md:min-w-0"
                >
                  <Icon className="h-4 w-4 flex-shrink-0" />
                  <span className="hidden sm:inline truncate">{module.name.split(' ')[0]}</span>
                  <span className="sm:hidden truncate text-xs">{module.name.split(' ')[0].substring(0, 3)}</span>
                </TabsTrigger>
              );
            })}
          </TabsList>
        </div>

        {modules.map((module) => {
          const Icon = module.icon;
          return (
            <TabsContent key={module.id} value={module.id}>
              <Card>
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <Icon className="h-6 w-6 text-primary" />
                      <div>
                        <CardTitle>{module.name} Module</CardTitle>
                      </div>
                    </div>
                    {getStatusBadge(module.status)}
                  </div>
                </CardHeader>
                <CardContent className="space-y-6">
                  {/* Performance Metrics */}
                  <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
                    <div className="space-y-2">
                      <div className="text-sm text-muted-foreground">Bias</div>
                      <div className="text-2xl font-bold">{module.currentPerformance.bias}</div>
                      <div className="text-xs text-muted-foreground">Target: {module.targets.bias}</div>
                    </div>
                    <div className="space-y-2">
                      <div className="text-sm text-muted-foreground">CV</div>
                      <div className="text-2xl font-bold">{module.currentPerformance.cv}%</div>
                      <div className="text-xs text-muted-foreground">Target: {module.targets.cv}</div>
                    </div>
                    <div className="space-y-2">
                      <div className="text-sm text-muted-foreground">R²</div>
                      <div className="text-2xl font-bold">{module.currentPerformance.r2}</div>
                      <div className="text-xs text-muted-foreground">Target: {module.targets.r2}</div>
                    </div>
                    <div className="space-y-2">
                      <div className="text-sm text-muted-foreground">Sensitivity</div>
                      <div className="text-2xl font-bold">{module.currentPerformance.sensitivity}%</div>
                      <div className="text-xs text-muted-foreground">Target: {module.targets.sensitivity}</div>
                    </div>
                    <div className="space-y-2">
                      <div className="text-sm text-muted-foreground">Specificity</div>
                      <div className="text-2xl font-bold">{module.currentPerformance.specificity}%</div>
                      <div className="text-xs text-muted-foreground">Target: {module.targets.specificity}</div>
                    </div>
                  </div>

                  {/* Synthetic Data Usage */}
                  <div className="space-y-2">
                    <div className="flex justify-between text-sm">
                      <span className="text-muted-foreground">Synthetic Data Augmentation</span>
                      <span className="font-medium">{module.syntheticDataUsage}% of training set</span>
                    </div>
                    <Progress value={module.syntheticDataUsage} className="h-2" />
                  </div>

                  {/* Actions */}
                  <div className="flex gap-2">
                    <Button onClick={() => handleRecalibrate(module.id)}>
                      Recalibrate with Synthetic Data
                    </Button>
                    <Button variant="outline">View Calibration History</Button>
                  </div>
                </CardContent>
              </Card>
            </TabsContent>
          );
        })}
      </Tabs>
    </div>
  );
};
