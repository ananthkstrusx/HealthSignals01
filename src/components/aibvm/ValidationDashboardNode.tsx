import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { BarChart3, TrendingUp, AlertTriangle, Download, RefreshCw, Target } from 'lucide-react';
import { useAIBVM } from '@/hooks/aibvm/useAIBVM';
import { EnvironmentalDataCard } from './EnvironmentalDataCard';

export const ValidationDashboardNode: React.FC = () => {
  const { fetchValidationMetrics, calculateValidationMetrics, fetchMeasurements, fetchLabData } = useAIBVM();
  const [validationMetrics, setValidationMetrics] = useState([]);
  const [measurements, setMeasurements] = useState([]);
  const [labData, setLabData] = useState([]);
  const [selectedBiomarker, setSelectedBiomarker] = useState('all');
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    setIsLoading(true);
    try {
      const [metricsData, measurementsData, labDataData] = await Promise.all([
        fetchValidationMetrics(),
        fetchMeasurements(),
        fetchLabData()
      ]);
      
      setValidationMetrics(metricsData);
      setMeasurements(measurementsData);
      setLabData(labDataData);
    } catch (error) {
      console.error('Error loading validation data:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const biomarkerTypes = [...new Set(measurements.map((m: any) => m.biomarker_type))];

  const calculateAggregateMetrics = (biomarkerType?: string) => {
    const filteredMetrics = biomarkerType 
      ? validationMetrics.filter((m: any) => m.biomarker_type === biomarkerType)
      : validationMetrics;

    if (filteredMetrics.length === 0) return null;

    const absoluteErrors = filteredMetrics.map((m: any) => m.absolute_error).filter(e => e !== null);
    const relativeErrors = filteredMetrics.map((m: any) => m.relative_error).filter(e => e !== null);
    const biases = filteredMetrics.map((m: any) => m.bias).filter(b => b !== null);

    return {
      sampleSize: filteredMetrics.length,
      meanAbsoluteError: absoluteErrors.length > 0 ? absoluteErrors.reduce((a, b) => a + b, 0) / absoluteErrors.length : 0,
      meanRelativeError: relativeErrors.length > 0 ? relativeErrors.reduce((a, b) => a + b, 0) / relativeErrors.length : 0,
      meanBias: biases.length > 0 ? biases.reduce((a, b) => a + b, 0) / biases.length : 0,
      outlierCount: filteredMetrics.filter((m: any) => m.is_outlier).length,
      driftFlags: filteredMetrics.filter((m: any) => m.model_drift_flag).length
    };
  };

  const overallMetrics = calculateAggregateMetrics();
  const selectedBiomarkerMetrics = selectedBiomarker && selectedBiomarker !== 'all' ? calculateAggregateMetrics(selectedBiomarker) : null;

  const exportValidationReport = () => {
    const reportData = validationMetrics.map((metric: any) => ({
      study_id: metric.study_id,
      biomarker_type: metric.biomarker_type,
      absolute_error: metric.absolute_error,
      relative_error: metric.relative_error,
      bias: metric.bias,
      is_outlier: metric.is_outlier,
      model_drift_flag: metric.model_drift_flag,
      calculated_at: metric.calculated_at
    }));

    const csvContent = [
      'Study ID,Biomarker Type,Absolute Error,Relative Error (%),Bias,Is Outlier,Model Drift,Calculated At',
      ...reportData.map(row => 
        `${row.study_id},${row.biomarker_type},${row.absolute_error},${row.relative_error},${row.bias},${row.is_outlier},${row.model_drift_flag},${row.calculated_at}`
      )
    ].join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `aibvm_validation_report_${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
    window.URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      {/* Node Header */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <BarChart3 className="h-5 w-5 text-primary" />
            Node 6: Validation Dashboard & Monitoring
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 text-xs sm:text-sm">
            <div className="space-y-1">
              <div className="font-semibold">Inputs:</div>
              <div className="break-words">Audit Log, Cloud Database, Lab Results</div>
            </div>
            <div className="space-y-1">
              <div className="font-semibold">Processing:</div>
              <div className="break-words">Detect missing readings/errors, Flag outliers vs lab references, Monitor AI model drift</div>
            </div>
            <div className="space-y-1">
              <div className="font-semibold">Outputs:</div>
              <div className="break-words">QC Reports, Real-time Alerts, Charts, Exportable CSV/PDF</div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Control Panel */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Target className="h-4 w-4" />
              Validation Controls
            </div>
            <div className="flex gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={loadData}
                disabled={isLoading}
              >
                <RefreshCw className="h-3 w-3 mr-1" />
                Refresh
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={exportValidationReport}
                disabled={validationMetrics.length === 0}
              >
                <Download className="h-3 w-3 mr-1" />
                Export Report
              </Button>
            </div>
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 gap-4">
            <div>
              <label className="text-sm font-medium mb-2 block">Filter by Biomarker</label>
              <div className="space-y-2">
                <div className="flex items-center space-x-2">
                  <input
                    type="checkbox"
                    id="all-biomarkers"
                    checked={selectedBiomarker === "all"}
                    onChange={(e) => setSelectedBiomarker(e.target.checked ? "all" : "")}
                    className="rounded"
                  />
                  <label htmlFor="all-biomarkers" className="text-sm font-medium">
                    All biomarkers
                  </label>
                </div>
                <div className="grid grid-cols-2 md:grid-cols-3 gap-2 max-h-32 overflow-y-auto">
                  {biomarkerTypes.filter(type => type && type.trim() !== '').map((type) => (
                    <div key={type} className="flex items-center space-x-2">
                      <input
                        type="checkbox"
                        id={`biomarker-${type}`}
                        checked={selectedBiomarker === type}
                        onChange={(e) => setSelectedBiomarker(e.target.checked ? type : "all")}
                        className="rounded"
                      />
                      <label htmlFor={`biomarker-${type}`} className="text-xs">
                        {type.replace('_', ' ').toUpperCase()}
                      </label>
                    </div>
                  ))}
                </div>
              </div>
            </div>
            <div className="flex items-end">
              <Button
                onClick={() => {
                  if (selectedBiomarker && selectedBiomarker !== "all") {
                    // Calculate metrics for selected biomarker across all studies
                    const studyIds = [...new Set(measurements
                      .filter((m: any) => m.biomarker_type === selectedBiomarker)
                      .map((m: any) => m.study_id)
                    )];
                    
                    studyIds.forEach(studyId => {
                      calculateValidationMetrics(studyId, selectedBiomarker);
                    });
                  } else {
                    // Calculate for all biomarkers
                    const allStudyIds = [...new Set(measurements.map((m: any) => m.study_id))];
                    allStudyIds.forEach(studyId => {
                      biomarkerTypes.forEach(biomarkerType => {
                        calculateValidationMetrics(studyId, biomarkerType);
                      });
                    });
                  }
                }}
                disabled={isLoading}
                className="w-full"
              >
                Calculate Metrics
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Validation Metrics Overview */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card>
          <CardContent className="p-4 sm:p-6">
            <div className="flex items-center justify-between">
              <div className="min-w-0 flex-1">
                <p className="text-xs sm:text-sm font-medium text-muted-foreground truncate">Total Validations</p>
                <p className="text-xl sm:text-2xl font-bold">{validationMetrics.length}</p>
              </div>
              <BarChart3 className="h-4 w-4 text-muted-foreground flex-shrink-0" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4 sm:p-6">
            <div className="flex items-center justify-between">
              <div className="min-w-0 flex-1">
                <p className="text-xs sm:text-sm font-medium text-muted-foreground truncate">Mean Abs. Error</p>
                <p className="text-xl sm:text-2xl font-bold">
                  {overallMetrics ? overallMetrics.meanAbsoluteError.toFixed(2) : '0'}
                </p>
              </div>
              <Target className="h-4 w-4 text-muted-foreground flex-shrink-0" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4 sm:p-6">
            <div className="flex items-center justify-between">
              <div className="min-w-0 flex-1">
                <p className="text-xs sm:text-sm font-medium text-muted-foreground truncate">Outliers</p>
                <p className="text-xl sm:text-2xl font-bold text-red-600">
                  {overallMetrics ? overallMetrics.outlierCount : 0}
                </p>
              </div>
              <AlertTriangle className="h-4 w-4 text-red-500 flex-shrink-0" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4 sm:p-6">
            <div className="flex items-center justify-between">
              <div className="min-w-0 flex-1">
                <p className="text-xs sm:text-sm font-medium text-muted-foreground truncate">Model Drift</p>
                <p className="text-xl sm:text-2xl font-bold text-yellow-600">
                  {overallMetrics ? overallMetrics.driftFlags : 0}
                </p>
              </div>
              <TrendingUp className="h-4 w-4 text-yellow-500 flex-shrink-0" />
            </div>
          </CardContent>
        </Card>
      </div>

      {selectedBiomarkerMetrics && (
        <Card>
          <CardHeader>
            <CardTitle>
              {selectedBiomarker.replace('_', ' ').toUpperCase()} Validation Results
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="p-4 border rounded-lg">
                <div className="text-sm font-medium text-muted-foreground">Mean Absolute Error</div>
                <div className="text-xl font-bold">{selectedBiomarkerMetrics.meanAbsoluteError.toFixed(3)}</div>
              </div>
              <div className="p-4 border rounded-lg">
                <div className="text-sm font-medium text-muted-foreground">Mean Relative Error (%)</div>
                <div className="text-xl font-bold">{selectedBiomarkerMetrics.meanRelativeError.toFixed(2)}%</div>
              </div>
              <div className="p-4 border rounded-lg">
                <div className="text-sm font-medium text-muted-foreground">Mean Bias</div>
                <div className="text-xl font-bold">{selectedBiomarkerMetrics.meanBias.toFixed(3)}</div>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Recent Validation Results */}
      <Card>
        <CardHeader>
          <CardTitle>Recent Validation Results</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-3 max-h-96 overflow-y-auto">
            {validationMetrics.slice(0, 20).map((metric: any) => (
              <div key={metric.id} className="p-3 border rounded-lg space-y-2">
                <div className="flex items-center justify-between">
                  <div className="font-medium">
                    {metric.biomarker_type.replace('_', ' ').toUpperCase()}
                  </div>
                  <div className="flex items-center gap-2">
                    {metric.is_outlier && (
                      <Badge variant="destructive">Outlier</Badge>
                    )}
                    {metric.model_drift_flag && (
                      <Badge variant="secondary">Drift</Badge>
                    )}
                  </div>
                </div>
                <div className="grid grid-cols-3 gap-2 text-sm text-muted-foreground">
                  <div>Abs Error: {metric.absolute_error?.toFixed(3) || 'N/A'}</div>
                  <div>Rel Error: {metric.relative_error?.toFixed(2) || 'N/A'}%</div>
                  <div>Bias: {metric.bias?.toFixed(3) || 'N/A'}</div>
                </div>
                <div className="text-xs text-muted-foreground">
                  Study: {metric.study_id.split('-')[1]} • 
                  {new Date(metric.calculated_at).toLocaleString()}
                </div>
                {metric.outlier_reason && (
                  <div className="text-xs text-red-600 bg-red-50 p-2 rounded">
                    {metric.outlier_reason}
                  </div>
                )}
              </div>
            ))}
            {validationMetrics.length === 0 && (
              <div className="text-center text-muted-foreground py-8">
                {isLoading ? 'Loading validation metrics...' : 'No validation metrics calculated yet'}
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Environmental Data Collection */}
      <EnvironmentalDataCard 
        onDataUpdate={(data) => {
          console.log('Environmental data updated:', data);
          // Store environmental data for validation context
        }}
      />
    </div>
  );
};