import React from 'react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { PerformanceMetricsCard, ClinicianCard } from './PerformanceMetricsCard';
import { ROCPRCurveChart } from './ROCPRCurveChart';
import { MonitoringAlertsPanel } from './MonitoringAlertsPanel';
import { ErrorAnalysisTable } from './ErrorAnalysisTable';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Download, RefreshCw } from 'lucide-react';

// Mock data for demonstration
const mockMetrics = [
  {
    condition: 'Atrial Fibrillation',
    sensitivity: 0.928,
    sensitivityCI: [0.905, 0.945] as [number, number],
    specificity: 0.991,
    specificityCI: [0.989, 0.993] as [number, number],
    ppv: 0.940,
    npv: 0.989,
    rocAUC: 0.987,
    threshold: 0.37,
    testSet: 'TestSiteA_2025-09',
    prevalence: 0.12
  },
  {
    condition: 'STEMI',
    sensitivity: 0.965,
    sensitivityCI: [0.942, 0.981] as [number, number],
    specificity: 0.952,
    specificityCI: [0.948, 0.956] as [number, number],
    ppv: 0.823,
    npv: 0.993,
    rocAUC: 0.991,
    threshold: 0.45,
    testSet: 'TestSiteA_2025-09',
    prevalence: 0.08
  },
  {
    condition: 'Brugada Pattern',
    sensitivity: 0.885,
    sensitivityCI: [0.841, 0.918] as [number, number],
    specificity: 0.978,
    specificityCI: [0.974, 0.982] as [number, number],
    ppv: 0.712,
    npv: 0.996,
    rocAUC: 0.968,
    threshold: 0.28,
    testSet: 'TestSiteA_2025-09',
    prevalence: 0.03
  }
];

const mockROCData = {
  condition: 'Atrial Fibrillation',
  rocCurvePoints: Array.from({ length: 100 }, (_, i) => ({
    threshold: i / 100,
    fpr: Math.pow(i / 100, 2),
    tpr: Math.sqrt(i / 100)
  })),
  prCurvePoints: Array.from({ length: 100 }, (_, i) => ({
    threshold: i / 100,
    recall: Math.sqrt(i / 100),
    precision: 0.9 - (i / 200)
  })),
  markedPoints: [
    { name: "Youden's J (Active)", threshold: 0.37, sens: 0.928, spec: 0.991 },
    { name: 'Fixed Spec 90%', threshold: 0.52, sens: 0.960, spec: 0.900 },
    { name: 'Fixed Sens 95%', threshold: 0.21, sens: 0.950, spec: 0.875 }
  ],
  rocAUC: 0.987,
  prAUC: 0.962
};

const mockAlerts = [
  {
    id: '1',
    alertType: 'sensitivity_drop' as const,
    severity: 'warning' as const,
    condition: 'Atrial Fibrillation',
    testSetName: 'TestSiteB',
    metricName: 'Sensitivity',
    baselineValue: 93.6,
    currentValue: 91.2,
    changeMagnitude: -2.4,
    message: 'Sensitivity dropped by 2.4% on TestSiteB',
    recommendation: 'Investigate device model X and demographic males>70. Consider threshold recalibration.',
    createdAt: new Date().toISOString(),
    acknowledged: false,
    resolved: false
  }
];

const mockErrors = [
  {
    id: '1',
    sampleId: 'ECG-2025-001',
    errorType: 'false_positive' as const,
    condition: 'Atrial Fibrillation',
    predictedScore: 0.42,
    thresholdUsed: 0.37,
    primaryCause: 'Artifact - motion',
    topFeatures: [
      { feature: 'RR_irregularity', value: 0.28, importance: 0.82 },
      { feature: 'P_wave_absence', value: 0.65, importance: 0.73 },
      { feature: 'Baseline_wander', value: 0.42, importance: 0.61 }
    ],
    recommendedAction: 'Artifact detection preprocessing',
    mitigationDetails: 'Implement enhanced motion artifact detection. Consider requiring 30s stable signal before analysis.',
    patientAge: 68,
    patientSex: 'M',
    deviceModel: 'Holter-X100',
    siteId: 'TestSiteB'
  },
  {
    id: '2',
    sampleId: 'ECG-2025-002',
    errorType: 'false_negative' as const,
    condition: 'STEMI',
    predictedScore: 0.38,
    thresholdUsed: 0.45,
    primaryCause: 'Atypical presentation - posterior MI',
    topFeatures: [
      { feature: 'ST_elevation_V2_V4', value: 0.8, importance: 0.65 },
      { feature: 'Reciprocal_changes', value: 0.5, importance: 0.58 }
    ],
    recommendedAction: 'Synthetic augmentation',
    mitigationDetails: 'Generate additional synthetic posterior MI cases for fine-tuning. Current training set has <5% posterior MI representation.',
    patientAge: 72,
    patientSex: 'F',
    deviceModel: '12-Lead-Pro',
    siteId: 'TestSiteA'
  }
];

export const PerformanceMetricsDashboard: React.FC = () => {
  const handleExportReport = () => {
    // Implement export logic
    console.log('Exporting performance report...');
  };

  const handleRefreshMetrics = () => {
    // Implement refresh logic
    console.log('Refreshing metrics...');
  };

  return (
    <div className="space-y-6">
      {/* Header Actions */}
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-bold">Performance Metrics</h2>
          <p className="text-muted-foreground">
            Sensitivity, Specificity, and comprehensive evaluation metrics
          </p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={handleRefreshMetrics}>
            <RefreshCw className="h-4 w-4 mr-2" />
            Refresh
          </Button>
          <Button onClick={handleExportReport}>
            <Download className="h-4 w-4 mr-2" />
            Export Report
          </Button>
        </div>
      </div>

      <Tabs defaultValue="metrics" className="space-y-4">
        <TabsList className="grid w-full grid-cols-4">
          <TabsTrigger value="metrics">Metrics</TabsTrigger>
          <TabsTrigger value="curves">ROC/PR Curves</TabsTrigger>
          <TabsTrigger value="monitoring">Monitoring</TabsTrigger>
          <TabsTrigger value="errors">Error Analysis</TabsTrigger>
        </TabsList>

        {/* Metrics Tab */}
        <TabsContent value="metrics" className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {mockMetrics.map((metric, idx) => (
              <PerformanceMetricsCard key={idx} metric={metric} />
            ))}
          </div>

          {/* Clinician Cards Section */}
          <Card>
            <CardHeader>
              <CardTitle>Clinician Quick Reference Cards</CardTitle>
              <CardDescription>
                Simplified metrics for clinical decision-making
              </CardDescription>
            </CardHeader>
            <CardContent className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {mockMetrics.map((metric, idx) => (
                <ClinicianCard key={idx} metric={metric} />
              ))}
            </CardContent>
          </Card>
        </TabsContent>

        {/* ROC/PR Curves Tab */}
        <TabsContent value="curves" className="space-y-4">
          <ROCPRCurveChart {...mockROCData} />
        </TabsContent>

        {/* Monitoring Tab */}
        <TabsContent value="monitoring" className="space-y-4">
          <MonitoringAlertsPanel alerts={mockAlerts} />
          
          <Card>
            <CardHeader>
              <CardTitle>Continuous Monitoring Setup</CardTitle>
              <CardDescription>
                Weekly sensitivity/specificity checks with automated alerting
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="p-4 border rounded-lg">
                  <div className="font-semibold mb-2">Alert Thresholds</div>
                  <div className="space-y-1 text-sm">
                    <div>Sensitivity/Specificity drop: &gt;2%</div>
                    <div>K-S test p-value: &lt;0.01</div>
                    <div>Sample frequency: Weekly</div>
                  </div>
                </div>
                <div className="p-4 border rounded-lg">
                  <div className="font-semibold mb-2">Post-Deployment Sampling</div>
                  <div className="space-y-1 text-sm">
                    <div>Random samples: 100/month</div>
                    <div>Stratified by: Site, Device, Demographics</div>
                    <div>Human review: Cardiologist consensus</div>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Error Analysis Tab */}
        <TabsContent value="errors" className="space-y-4">
          <ErrorAnalysisTable errors={mockErrors} />
        </TabsContent>
      </Tabs>
    </div>
  );
};