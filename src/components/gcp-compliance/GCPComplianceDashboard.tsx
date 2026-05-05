import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Badge } from '@/components/ui/badge';
import { Shield, FileCheck, ClipboardCheck, Award, FileText, AlertTriangle, Calendar } from 'lucide-react';
import GCPChecklistWorkflow from './GCPChecklistWorkflow';
import SOPManagement from './SOPManagement';
import PICertificationDashboard from './PICertificationDashboard';
import ComplianceReportsPanel from './ComplianceReportsPanel';
import ALCOAValidator from './ALCOAValidator';
import DeviationManagement from './DeviationManagement';
import TrainingRecords from './TrainingRecords';

const GCPComplianceDashboard: React.FC = () => {
  const [activeTab, setActiveTab] = useState('checklist');

  return (
    <div className="space-y-6">
      <Card className="border-emerald-200 bg-gradient-to-r from-emerald-50 to-teal-50">
        <CardContent className="p-4">
          <div className="flex items-center gap-3">
            <Shield className="h-7 w-7 text-emerald-600" />
            <div className="flex-1">
              <h2 className="text-2xl font-bold text-emerald-900">
                GCP Compliance Certification System
              </h2>
              <p className="text-sm text-emerald-700 mt-1">
                Automated compliance workflow for Forecura AI Biomarkers Validation Module
              </p>
            </div>
            <div className="flex gap-2">
              <Badge variant="outline" className="text-emerald-700 border-emerald-300">
                <FileCheck className="w-3 h-3 mr-1" />
                ICH-GCP
              </Badge>
              <Badge variant="outline" className="text-teal-700 border-teal-300">
                <Shield className="w-3 h-3 mr-1" />
                ISO 14155
              </Badge>
              <Badge variant="outline" className="text-blue-700 border-blue-300">
                <ClipboardCheck className="w-3 h-3 mr-1" />
                ALCOA+
              </Badge>
            </div>
          </div>
        </CardContent>
      </Card>

      <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
        <TabsList className="grid w-full grid-cols-4 gap-2 p-2">
          <TabsTrigger value="checklist" className="flex items-center gap-2">
            <ClipboardCheck className="h-4 w-4" />
            GCP Checklist
          </TabsTrigger>
          <TabsTrigger value="sop" className="flex items-center gap-2">
            <FileText className="h-4 w-4" />
            SOP Management
          </TabsTrigger>
          <TabsTrigger value="certification" className="flex items-center gap-2">
            <Award className="h-4 w-4" />
            PI Certification
          </TabsTrigger>
          <TabsTrigger value="reports" className="flex items-center gap-2">
            <FileCheck className="h-4 w-4" />
            Compliance Reports
          </TabsTrigger>
        </TabsList>

        <TabsList className="grid w-full grid-cols-3 gap-2 p-2 mt-2">
          <TabsTrigger value="alcoa" className="flex items-center gap-2">
            <Shield className="h-4 w-4" />
            ALCOA+ Validator
          </TabsTrigger>
          <TabsTrigger value="deviations" className="flex items-center gap-2">
            <AlertTriangle className="h-4 w-4" />
            Deviations & CAPA
          </TabsTrigger>
          <TabsTrigger value="training" className="flex items-center gap-2">
            <Calendar className="h-4 w-4" />
            Training Records
          </TabsTrigger>
        </TabsList>

        <TabsContent value="checklist" className="space-y-4 mt-4">
          <GCPChecklistWorkflow />
        </TabsContent>

        <TabsContent value="sop" className="space-y-4 mt-4">
          <SOPManagement />
        </TabsContent>

        <TabsContent value="certification" className="space-y-4 mt-4">
          <PICertificationDashboard />
        </TabsContent>

        <TabsContent value="reports" className="space-y-4 mt-4">
          <ComplianceReportsPanel />
        </TabsContent>

        <TabsContent value="alcoa" className="space-y-4 mt-4">
          <ALCOAValidator />
        </TabsContent>

        <TabsContent value="deviations" className="space-y-4 mt-4">
          <DeviationManagement />
        </TabsContent>

        <TabsContent value="training" className="space-y-4 mt-4">
          <TrainingRecords />
        </TabsContent>
      </Tabs>
    </div>
  );
};

export default GCPComplianceDashboard;
