
import React, { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Badge } from '@/components/ui/badge';
import { Brain, BarChart3, Settings, Play, Zap, Users } from 'lucide-react';
import { TrainingAnalysisTab } from './ml-training/TrainingAnalysisTab';
import { ModelsTab } from './ml-training/ModelsTab';
import { MonitoringTab } from './ml-training/MonitoringTab';
import { EvaluationTab } from './ml-training/EvaluationTab';
import MLTrainingOrchestrator from './ml-training/MLTrainingOrchestrator';
import { AdvancedMLFineTuner } from '../ai-biomarkers/ml-optimization/AdvancedMLFineTuner';
import { ECGDataHierarchyDashboard } from './data-hierarchy/ECGDataHierarchyDashboard';
import { useAuth } from '@/contexts/AuthContext';
import { useSecurePermissions } from '@/hooks/useSecurePermissions';

export function MLTrainingPanel() {
  const [activeTab, setActiveTab] = useState('orchestrator');
  const { user } = useAuth();
  const { hasRole } = useSecurePermissions(user?.id);
  const isSuperUser = hasRole('super_user');

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Brain className="h-6 w-6" />
          ML Training & Model Management
          <Badge variant="outline">PyTorch v4.1</Badge>
          <Badge variant="default">Global Population Ready</Badge>
        </CardTitle>
        <CardDescription>
          Enhanced ML training optimized for global population (Fitzpatrick I-VI, Ages 15-82) with focus on HT, Diabetes, and Low Hb conditions
        </CardDescription>
      </CardHeader>
      <CardContent>
        <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
          <div className="relative w-full overflow-hidden">
            <div className="overflow-x-auto scrollbar-hide">
              <TabsList className={`inline-flex md:grid ${isSuperUser ? 'md:grid-cols-3 lg:grid-cols-7' : 'md:grid-cols-3 lg:grid-cols-6'} gap-1 sm:gap-2 p-1 sm:p-2 h-auto w-full md:w-auto min-w-full`}>
                <TabsTrigger value="orchestrator" className="flex items-center justify-center gap-1 sm:gap-2 px-2 sm:px-3 py-2 sm:py-3 text-xs sm:text-sm whitespace-nowrap flex-shrink-0">
                  <Users className="h-3 w-3 sm:h-4 sm:w-4 flex-shrink-0" />
                  <span className="hidden lg:inline">Global Population</span>
                  <span className="lg:hidden">Global</span>
                </TabsTrigger>
                <TabsTrigger value="optimization" className="flex items-center justify-center gap-1 sm:gap-2 px-2 sm:px-3 py-2 sm:py-3 text-xs sm:text-sm whitespace-nowrap flex-shrink-0">
                  <Zap className="h-3 w-3 sm:h-4 sm:w-4 flex-shrink-0" />
                  <span className="hidden lg:inline">95% Optimization</span>
                  <span className="lg:hidden">Optimize</span>
                </TabsTrigger>
                <TabsTrigger value="analysis" className="flex items-center justify-center gap-1 sm:gap-2 px-2 sm:px-3 py-2 sm:py-3 text-xs sm:text-sm whitespace-nowrap flex-shrink-0">
                  <Play className="h-3 w-3 sm:h-4 sm:w-4 flex-shrink-0" />
                  <span className="hidden lg:inline">Train Analysis</span>
                  <span className="lg:hidden">Train</span>
                </TabsTrigger>
                <TabsTrigger value="models" className="flex items-center justify-center gap-1 sm:gap-2 px-2 sm:px-3 py-2 sm:py-3 text-xs sm:text-sm whitespace-nowrap flex-shrink-0">
                  <Brain className="h-3 w-3 sm:h-4 sm:w-4 flex-shrink-0" />
                  <span>Models</span>
                </TabsTrigger>
                <TabsTrigger value="monitor" className="flex items-center justify-center gap-1 sm:gap-2 px-2 sm:px-3 py-2 sm:py-3 text-xs sm:text-sm whitespace-nowrap flex-shrink-0">
                  <BarChart3 className="h-3 w-3 sm:h-4 sm:w-4 flex-shrink-0" />
                  <span>Monitor</span>
                </TabsTrigger>
                <TabsTrigger value="evaluate" className="flex items-center justify-center gap-1 sm:gap-2 px-2 sm:px-3 py-2 sm:py-3 text-xs sm:text-sm whitespace-nowrap flex-shrink-0">
                  <Settings className="h-3 w-3 sm:h-4 sm:w-4 flex-shrink-0" />
                  <span>Evaluate</span>
                </TabsTrigger>
                {isSuperUser && (
                  <TabsTrigger value="hierarchy" className="flex items-center justify-center gap-1 sm:gap-2 px-2 sm:px-3 py-2 sm:py-3 text-xs sm:text-sm whitespace-nowrap flex-shrink-0">
                    <Brain className="h-3 w-3 sm:h-4 sm:w-4 flex-shrink-0" />
                    <span className="hidden lg:inline">Data Hierarchy</span>
                    <span className="lg:hidden">Hierarchy</span>
                  </TabsTrigger>
                )}
              </TabsList>
            </div>
          </div>

          <TabsContent value="orchestrator" className="mt-6">
            <MLTrainingOrchestrator />
          </TabsContent>

          <TabsContent value="optimization" className="mt-6">
            <AdvancedMLFineTuner />
          </TabsContent>

          <TabsContent value="analysis" className="mt-6">
            <TrainingAnalysisTab />
          </TabsContent>

          <TabsContent value="models" className="mt-6">
            <ModelsTab />
          </TabsContent>

          <TabsContent value="monitor" className="mt-6">
            <MonitoringTab />
          </TabsContent>

          <TabsContent value="evaluate" className="mt-6">
            <EvaluationTab />
          </TabsContent>

          {isSuperUser && (
            <TabsContent value="hierarchy" className="mt-6">
              <ECGDataHierarchyDashboard />
            </TabsContent>
          )}
        </Tabs>
      </CardContent>
    </Card>
  );
}
