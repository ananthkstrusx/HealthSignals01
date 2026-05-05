import React from 'react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { DataSourceManager } from './DataSourceManager';
import { SyntheticGeneratorConfig } from './SyntheticGeneratorConfig';
import { TrainingStrategyPanel } from './TrainingStrategyPanel';
import { DomainGapAuditPanel } from './DomainGapAuditPanel';
import { ValidationMetricsPanel } from './ValidationMetricsPanel';
import { DataProvenanceTracker } from './DataProvenanceTracker';

export const ECGDataHierarchyDashboard: React.FC = () => {
  return (
    <div className="space-y-6">
      <div className="bg-gradient-to-r from-purple-100 to-blue-100 p-4 rounded-lg">
        <h2 className="text-2xl font-bold mb-2">ECG Data Source Hierarchy & Forecura Policy</h2>
        <p className="text-sm text-muted-foreground">
          Comprehensive data management system following Forecura's 4-tier architecture for ML training.
          All metrics reported use Tier 1 (real clinical) validation/test data only.
        </p>
      </div>

      <Tabs defaultValue="sources" className="w-full">
        <TabsList className="grid w-full grid-cols-6">
          <TabsTrigger value="sources">Data Sources</TabsTrigger>
          <TabsTrigger value="synthetic">Generator</TabsTrigger>
          <TabsTrigger value="training">Training</TabsTrigger>
          <TabsTrigger value="audit">Domain Gap</TabsTrigger>
          <TabsTrigger value="validation">Validation</TabsTrigger>
          <TabsTrigger value="provenance">Provenance</TabsTrigger>
        </TabsList>

        <TabsContent value="sources">
          <DataSourceManager />
        </TabsContent>

        <TabsContent value="synthetic">
          <SyntheticGeneratorConfig />
        </TabsContent>

        <TabsContent value="training">
          <TrainingStrategyPanel />
        </TabsContent>

        <TabsContent value="audit">
          <DomainGapAuditPanel />
        </TabsContent>

        <TabsContent value="validation">
          <ValidationMetricsPanel />
        </TabsContent>

        <TabsContent value="provenance">
          <DataProvenanceTracker />
        </TabsContent>
      </Tabs>
    </div>
  );
};
