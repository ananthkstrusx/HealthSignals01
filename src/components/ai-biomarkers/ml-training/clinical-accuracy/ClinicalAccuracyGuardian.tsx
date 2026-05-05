import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Shield, Activity, TrendingUp, CheckCircle2 } from 'lucide-react';
import { ModuleCalibrationPanel } from './ModuleCalibrationPanel';
import { StatisticalValidationDashboard } from './StatisticalValidationDashboard';
import { FairnessMonitor } from './FairnessMonitor';
import { ClinicalValidationDashboard } from './ClinicalValidationDashboard';

export const ClinicalAccuracyGuardian: React.FC = () => {
  const [activeModule, setActiveModule] = useState('overview');

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <Shield className="h-6 w-6 text-primary" />
              <div>
                <CardTitle>Clinical Accuracy Guardian</CardTitle>
                <CardDescription>
                  Orchestrating AI modules for clinical-grade accuracy, sensitivity, and specificity
                </CardDescription>
              </div>
            </div>
            <div className="flex gap-2">
              <Badge variant="outline" className="bg-green-50 text-green-700 border-green-200">
                <CheckCircle2 className="h-3 w-3 mr-1" />
                FDA/CE-IVDR Ready
              </Badge>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <Alert className="mb-6 bg-blue-50 border-blue-200">
            <Activity className="h-4 w-4 text-blue-600" />
            <AlertDescription className="text-blue-900">
              <strong>Performance Standards:</strong> Bias ≤ clinical margin, CV ≤ 4%, 
              Sensitivity & Specificity ≥ 90%, R² ≥ 0.94
            </AlertDescription>
          </Alert>

          <Tabs value={activeModule} onValueChange={setActiveModule}>
            <div className="w-full overflow-x-auto">
              <TabsList className="inline-flex w-full min-w-max md:grid md:grid-cols-2 lg:grid-cols-4 gap-1">
                <TabsTrigger value="overview" className="min-w-[100px] md:min-w-0">Overview</TabsTrigger>
                <TabsTrigger value="modules" className="min-w-[100px] md:min-w-0">Module Calibration</TabsTrigger>
                <TabsTrigger value="statistics" className="min-w-[100px] md:min-w-0">Statistical Validation</TabsTrigger>
                <TabsTrigger value="fairness" className="min-w-[100px] md:min-w-0">Fairness & Explainability</TabsTrigger>
              </TabsList>
            </div>

            <TabsContent value="overview" className="space-y-4">
              <ClinicalValidationDashboard />
            </TabsContent>

            <TabsContent value="modules" className="space-y-4">
              <ModuleCalibrationPanel />
            </TabsContent>

            <TabsContent value="statistics" className="space-y-4">
              <StatisticalValidationDashboard />
            </TabsContent>

            <TabsContent value="fairness" className="space-y-4">
              <FairnessMonitor />
            </TabsContent>
          </Tabs>
        </CardContent>
      </Card>
    </div>
  );
};
