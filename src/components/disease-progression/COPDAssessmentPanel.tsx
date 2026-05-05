
import React, { useState } from 'react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Stethoscope, Database, TrendingUp } from 'lucide-react';
import COPDDataInputsTable from './COPDDataInputsTable';
import COPDRiskScorePanel from './COPDRiskScorePanel';

interface COPDAssessmentPanelProps {
  enabled: boolean;
}

const COPDAssessmentPanel: React.FC<COPDAssessmentPanelProps> = ({ enabled }) => {
  const [activeTab, setActiveTab] = useState('data-inputs');

  if (!enabled) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Stethoscope className="h-5 w-5" />
            COPD Risk Assessment
          </CardTitle>
          <CardDescription>
            COPD risk assessment is currently disabled. Enable it in the settings to access this feature.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="text-center py-8 text-muted-foreground">
            Enable COPD assessment in Disease Progression Settings to get started.
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Stethoscope className="h-5 w-5" />
            COPD Risk Assessment
          </CardTitle>
          <CardDescription>
            Comprehensive COPD risk assessment using Apollo Hospitals protocol with real health data integration
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-4">
            <TabsList className="grid w-full grid-cols-2">
              <TabsTrigger value="data-inputs" className="flex items-center gap-2">
                <Database className="h-4 w-4" />
                Data Inputs
              </TabsTrigger>
              <TabsTrigger value="risk-score" className="flex items-center gap-2">
                <TrendingUp className="h-4 w-4" />
                Risk Score
              </TabsTrigger>
            </TabsList>

            <TabsContent value="data-inputs" className="space-y-4">
              <COPDDataInputsTable />
            </TabsContent>

            <TabsContent value="risk-score" className="space-y-4">
              <COPDRiskScorePanel />
            </TabsContent>
          </Tabs>
        </CardContent>
      </Card>
    </div>
  );
};

export default COPDAssessmentPanel;
