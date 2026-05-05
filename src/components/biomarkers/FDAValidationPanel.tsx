import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Progress } from '@/components/ui/progress';
import { FileText, Download, AlertTriangle, CheckCircle2, XCircle, TrendingUp } from 'lucide-react';
import { fdaSyntheticDataGenerator, FDAValidationReport, FDA_THRESHOLDS } from '@/services/fdaSyntheticDataGenerator';
import { fdaValidationCalculator } from '@/services/fdaValidationMetrics';
import FDAModelFineTuningPanel from './FDAModelFineTuningPanel';
import { toast } from 'sonner';

const FDAValidationPanel: React.FC = () => {
  const [validationReports, setValidationReports] = useState<Record<string, FDAValidationReport> | null>(null);
  const [isGenerating, setIsGenerating] = useState(false);
  const [selectedBiomarker, setSelectedBiomarker] = useState<string>('bloodPressure');

  const generateValidationData = async () => {
    setIsGenerating(true);
    try {
      toast.info('Generating FDA-compliant synthetic datasets...');
      
      // Generate comprehensive synthetic datasets
      const datasets = fdaSyntheticDataGenerator.generateComprehensiveDataset();
      
      toast.info('Calculating validation metrics...');
      
      // Calculate FDA validation metrics
      const reports = fdaValidationCalculator.generateComprehensiveReport(datasets);
      
      setValidationReports(reports);
      toast.success('FDA validation analysis completed!');
    } catch (error) {
      console.error('FDA validation generation failed:', error);
      toast.error('Failed to generate FDA validation data');
    } finally {
      setIsGenerating(false);
    }
  };

  const downloadReport = (biomarkerType: string) => {
    if (!validationReports?.[biomarkerType]) return;
    
    const report = validationReports[biomarkerType];
    const blob = new Blob([JSON.stringify(report, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `fda_validation_${biomarkerType}_${new Date().toISOString().split('T')[0]}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    
    toast.success(`Downloaded ${biomarkerType} validation report`);
  };

  const exportCSVData = (biomarkerType: string) => {
    if (!validationReports?.[biomarkerType]) return;
    
    const data = validationReports[biomarkerType].rawData;
    const csvHeaders = [
      'PatientID', 'Age', 'Sex', 'Race', 'Ethnicity', 'Region', 'SkinTone', 'BMI', 
      'Comorbidities', 'DeviceReading', 'ReferenceValue', 'VisitDate', 'SampleType', 'InterferenceFlags'
    ];
    
    const csvContent = [
      csvHeaders.join(','),
      ...data.map(patient => [
        patient.patientId,
        patient.age,
        patient.sex,
        patient.race,
        patient.ethnicity,
        patient.region,
        patient.skinTone,
        patient.bmi,
        `"${patient.comorbidities.join(';')}"`,
        typeof patient.deviceReading === 'object' ? 
          `"${patient.deviceReading.systolic}/${patient.deviceReading.diastolic}"` : 
          patient.deviceReading,
        typeof patient.referenceValue === 'object' ? 
          `"${patient.referenceValue.systolic}/${patient.referenceValue.diastolic}"` : 
          patient.referenceValue,
        patient.visitDate,
        patient.sampleType,
        `"${patient.interferenceFlags.join(';')}"`
      ].join(','))
    ].join('\n');
    
    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `fda_synthetic_data_${biomarkerType}_${new Date().toISOString().split('T')[0]}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    
    toast.success(`Exported ${biomarkerType} synthetic dataset`);
  };

  const getComplianceIcon = (grade: string) => {
    switch (grade) {
      case 'A':
        return <CheckCircle2 className="h-5 w-5 text-green-600" />;
      case 'B':
        return <CheckCircle2 className="h-5 w-5 text-blue-600" />;
      case 'C':
        return <AlertTriangle className="h-5 w-5 text-yellow-600" />;
      case 'F':
        return <XCircle className="h-5 w-5 text-red-600" />;
      default:
        return <AlertTriangle className="h-5 w-5 text-gray-600" />;
    }
  };

  const getThresholdInfo = (biomarkerType: string) => {
    switch (biomarkerType) {
      case 'bloodPressure':
        return {
          name: 'Blood Pressure (ISO 81060-2)',
          thresholds: [
            `Mean Error ≤ ${FDA_THRESHOLDS.bloodPressure.meanErrorThreshold} mmHg`,
            `SD ≤ ${FDA_THRESHOLDS.bloodPressure.sdThreshold} mmHg`,
            `Min Subjects ≥ ${FDA_THRESHOLDS.bloodPressure.minSubjects}`
          ]
        };
      case 'hba1c':
        return {
          name: 'HbA1c (NGSP Certified)',
          thresholds: [
            `CV ≤ ${FDA_THRESHOLDS.hba1c.cvThreshold}%`,
            `Bias ≤ ${FDA_THRESHOLDS.hba1c.biasThreshold}% HbA1c`,
            `Sensitivity/Specificity ≥ ${FDA_THRESHOLDS.hba1c.sensitivityThreshold}%`
          ]
        };
      case 'hemoglobin':
        return {
          name: 'Hemoglobin (CLSI EP9-A3)',
          thresholds: [
            `Bias ≤ ${FDA_THRESHOLDS.hemoglobin.pocBiasThreshold} g/dL`,
            `Total Error ≤ ${FDA_THRESHOLDS.hemoglobin.totalErrorThreshold}%`,
            `Anemia Agreement ≥ ${FDA_THRESHOLDS.hemoglobin.anemiaAgreementThreshold}%`
          ]
        };
      case 'cholesterol':
        return {
          name: 'Total Cholesterol (NCEP)',
          thresholds: [
            `CV ≤ ${FDA_THRESHOLDS.cholesterol.cvThreshold}%`,
            `Bias ≤ ${FDA_THRESHOLDS.cholesterol.biasThreshold}%`,
            `Total Error ≤ ${FDA_THRESHOLDS.cholesterol.totalErrorThreshold}%`
          ]
        };
      default:
        return { name: 'Unknown', thresholds: [] };
    }
  };

  return (
    <div className="space-y-6">
      <Tabs defaultValue="validation" className="w-full">
        <div className="relative w-full overflow-hidden">
          <div className="overflow-x-auto scrollbar-hide">
            <TabsList className="inline-flex md:grid md:grid-cols-2 gap-1 h-auto p-1 w-full md:w-auto min-w-full">
              <TabsTrigger value="validation" className="px-3 py-2.5 text-xs sm:text-sm whitespace-nowrap flex-shrink-0">
                Validation & Data Generation
              </TabsTrigger>
              <TabsTrigger value="fine-tuning" className="px-3 py-2.5 text-xs sm:text-sm whitespace-nowrap flex-shrink-0">
                Model Fine-Tuning
              </TabsTrigger>
            </TabsList>
          </div>
        </div>

        <TabsContent value="validation" className="space-y-6">
          <Card className="border-blue-200 bg-gradient-to-r from-blue-50 to-indigo-50">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-blue-900">
                <FileText className="h-6 w-6" />
                FDA Validation & Synthetic Data Generation
              </CardTitle>
              <p className="text-sm text-blue-700">
                Generate FDA-compliant synthetic datasets and validation metrics for ML training optimization
              </p>
            </CardHeader>
            <CardContent>
              <div className="flex gap-4">
                <Button 
                  onClick={generateValidationData}
                  disabled={isGenerating}
                  className="flex items-center gap-2"
                >
                  {isGenerating ? (
                    <>
                      <div className="animate-spin rounded-full h-4 w-4 border-2 border-white border-t-transparent" />
                      Generating...
                    </>
                  ) : (
                    <>
                      <TrendingUp className="h-4 w-4" />
                      Generate FDA Validation Data
                    </>
                  )}
                </Button>
                
                {validationReports && (
                  <div className="flex gap-2">
                    <Button
                      variant="outline"
                      onClick={() => downloadReport(selectedBiomarker)}
                      className="flex items-center gap-2"
                    >
                      <Download className="h-4 w-4" />
                      Download Report
                    </Button>
                    <Button
                      variant="outline"
                      onClick={() => exportCSVData(selectedBiomarker)}
                      className="flex items-center gap-2"
                    >
                      <FileText className="h-4 w-4" />
                      Export CSV
                    </Button>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>

          {validationReports && (
            <Tabs value={selectedBiomarker} onValueChange={setSelectedBiomarker}>
              <TabsList className="grid w-full grid-cols-4">
                <TabsTrigger value="bloodPressure">Blood Pressure</TabsTrigger>
                <TabsTrigger value="hba1c">HbA1c</TabsTrigger>
                <TabsTrigger value="hemoglobin">Hemoglobin</TabsTrigger>
                <TabsTrigger value="cholesterol">Cholesterol</TabsTrigger>
              </TabsList>

              {Object.entries(validationReports).map(([biomarkerType, report]) => (
                <TabsContent key={biomarkerType} value={biomarkerType} className="space-y-6">
                  {/* FDA Compliance Overview */}
                  <Card>
                    <CardHeader>
                      <CardTitle className="flex items-center justify-between">
                        <span>{getThresholdInfo(biomarkerType).name}</span>
                        <div className="flex items-center gap-2">
                          {getComplianceIcon(report.fdaCompliance.performanceGrade)}
                          <Badge variant={
                            report.fdaCompliance.performanceGrade === 'A' ? 'default' :
                            report.fdaCompliance.performanceGrade === 'B' ? 'secondary' :
                            report.fdaCompliance.performanceGrade === 'C' ? 'outline' : 'destructive'
                          }>
                            Grade {report.fdaCompliance.performanceGrade}
                          </Badge>
                        </div>
                      </CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                        <div className="space-y-2">
                          <p className="text-sm font-medium">Compliance Score</p>
                          <div className="space-y-2">
                            <Progress value={report.fdaCompliance.complianceScore} className="h-2" />
                            <p className="text-sm text-muted-foreground">
                              {report.fdaCompliance.complianceScore.toFixed(1)}% FDA Compliant
                            </p>
                          </div>
                        </div>
                        
                        <div className="space-y-2">
                          <p className="text-sm font-medium">Total Subjects</p>
                          <p className="text-2xl font-bold">{report.totalSubjects.toLocaleString()}</p>
                        </div>
                        
                        <div className="space-y-2">
                          <p className="text-sm font-medium">Meets FDA Thresholds</p>
                          <div className="flex items-center gap-2">
                            {report.fdaCompliance.meetsThresholds ? (
                              <CheckCircle2 className="h-5 w-5 text-green-600" />
                            ) : (
                              <XCircle className="h-5 w-5 text-red-600" />
                            )}
                            <span className={report.fdaCompliance.meetsThresholds ? 'text-green-600' : 'text-red-600'}>
                              {report.fdaCompliance.meetsThresholds ? 'Yes' : 'No'}
                            </span>
                          </div>
                        </div>
                      </div>

                      <div className="space-y-2">
                        <p className="text-sm font-medium">FDA Requirements</p>
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-2">
                          {getThresholdInfo(biomarkerType).thresholds.map((threshold, index) => (
                            <div key={index} className="text-xs bg-gray-50 p-2 rounded">
                              {threshold}
                            </div>
                          ))}
                        </div>
                      </div>
                    </CardContent>
                  </Card>

                  {/* Performance Metrics */}
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                    <Card>
                      <CardContent className="pt-6">
                        <div className="space-y-2">
                          <p className="text-sm font-medium">Bias</p>
                          <p className="text-2xl font-bold">
                            {report.overallMetrics.bias.toFixed(3)}
                          </p>
                          <p className="text-xs text-muted-foreground">
                            {biomarkerType === 'bloodPressure' ? 'mmHg' : 
                             biomarkerType === 'hba1c' ? '% HbA1c' :
                             biomarkerType === 'hemoglobin' ? 'g/dL' : 'mg/dL'}
                          </p>
                        </div>
                      </CardContent>
                    </Card>

                    <Card>
                      <CardContent className="pt-6">
                        <div className="space-y-2">
                          <p className="text-sm font-medium">Standard Deviation</p>
                          <p className="text-2xl font-bold">
                            {report.overallMetrics.standardDeviation.toFixed(3)}
                          </p>
                          <p className="text-xs text-muted-foreground">
                            {biomarkerType === 'bloodPressure' ? 'mmHg' : 
                             biomarkerType === 'hba1c' ? '% HbA1c' :
                             biomarkerType === 'hemoglobin' ? 'g/dL' : 'mg/dL'}
                          </p>
                        </div>
                      </CardContent>
                    </Card>

                    <Card>
                      <CardContent className="pt-6">
                        <div className="space-y-2">
                          <p className="text-sm font-medium">Correlation (R²)</p>
                          <p className="text-2xl font-bold">
                            {report.overallMetrics.rSquared.toFixed(3)}
                          </p>
                          <p className="text-xs text-muted-foreground">
                            {(report.overallMetrics.rSquared * 100).toFixed(1)}%
                          </p>
                        </div>
                      </CardContent>
                    </Card>

                    <Card>
                      <CardContent className="pt-6">
                        <div className="space-y-2">
                          <p className="text-sm font-medium">Within Threshold</p>
                          <p className="text-2xl font-bold">
                            {report.overallMetrics.withinThresholdPercentage.toFixed(1)}%
                          </p>
                          <p className="text-xs text-muted-foreground">
                            Acceptable Error Range
                          </p>
                        </div>
                      </CardContent>
                    </Card>
                  </div>

                  {/* Clinical Performance */}
                  <Card>
                    <CardHeader>
                      <CardTitle>Clinical Decision Performance</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                        <div className="space-y-4">
                          <div className="space-y-2">
                            <p className="text-sm font-medium">Sensitivity</p>
                            <div className="space-y-2">
                              <Progress value={report.overallMetrics.sensitivity} className="h-2" />
                              <p className="text-sm text-muted-foreground">
                                {report.overallMetrics.sensitivity.toFixed(1)}%
                              </p>
                            </div>
                          </div>
                          
                          <div className="space-y-2">
                            <p className="text-sm font-medium">Specificity</p>
                            <div className="space-y-2">
                              <Progress value={report.overallMetrics.specificity} className="h-2" />
                              <p className="text-sm text-muted-foreground">
                                {report.overallMetrics.specificity.toFixed(1)}%
                              </p>
                            </div>
                          </div>
                        </div>

                        <div className="space-y-2">
                          <p className="text-sm font-medium">Limits of Agreement</p>
                          <div className="space-y-1">
                            <p className="text-sm">
                              Upper: {report.overallMetrics.limitOfAgreement.upper.toFixed(2)}
                            </p>
                            <p className="text-sm">
                              Lower: {report.overallMetrics.limitOfAgreement.lower.toFixed(2)}
                            </p>
                          </div>
                        </div>

                        <div className="space-y-2">
                          <p className="text-sm font-medium">Regression Analysis</p>
                          <div className="space-y-1 text-sm">
                            <p>Slope: {report.overallMetrics.slope.toFixed(3)}</p>
                            <p>Intercept: {report.overallMetrics.intercept.toFixed(3)}</p>
                            <p>r: {report.overallMetrics.correlationCoefficient.toFixed(3)}</p>
                          </div>
                        </div>
                      </div>
                    </CardContent>
                  </Card>

                  {/* Demographic Stratification */}
                  <Card>
                    <CardHeader>
                      <CardTitle>Demographic Performance Stratification</CardTitle>
                      <p className="text-sm text-muted-foreground">
                        FDA requires demonstrated performance across diverse populations
                      </p>
                    </CardHeader>
                    <CardContent>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        {Object.entries(report.stratifiedMetrics).map(([category, metrics]) => (
                          <div key={category} className="space-y-4">
                            <h4 className="font-medium text-sm">
                              {category.replace('by', '').replace(/([A-Z])/g, ' $1').trim()}
                            </h4>
                            <div className="space-y-2">
                              {Object.entries(metrics).slice(0, 5).map(([subgroup, subMetrics]) => (
                                <div key={subgroup} className="flex justify-between items-center text-sm">
                                  <span className="truncate max-w-20">{subgroup}</span>
                                  <div className="flex gap-4 text-xs">
                                    <span>Bias: {subMetrics.bias.toFixed(2)}</span>
                                    <span>R²: {subMetrics.rSquared.toFixed(3)}</span>
                                  </div>
                                </div>
                              ))}
                            </div>
                          </div>
                        ))}
                      </div>
                    </CardContent>
                  </Card>
                </TabsContent>
              ))}
            </Tabs>
          )}
        </TabsContent>

        <TabsContent value="fine-tuning" className="space-y-4">
          <FDAModelFineTuningPanel />
        </TabsContent>
      </Tabs>
    </div>
  );
};

export default FDAValidationPanel;