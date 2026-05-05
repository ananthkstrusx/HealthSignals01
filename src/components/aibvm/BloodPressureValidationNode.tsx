import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Gauge, AlertCircle, CheckCircle, TrendingUp, BarChart3, Loader2 } from 'lucide-react';
import { useToast } from '@/components/ui/use-toast';
import { useAIBVM } from '@/hooks/aibvm/useAIBVM';

// Helper function to classify blood pressure readings
function classifyBloodPressure(systolic: number, diastolic: number): string {
  if (systolic >= 180 || diastolic >= 120) return 'Hypertensive Crisis';
  if (systolic >= 140 || diastolic >= 90) return 'Hypertension';
  if (systolic >= 130 || diastolic >= 80) return 'Stage 1 Hypertension';
  if (systolic >= 120 && diastolic < 80) return 'Elevated';
  if (systolic < 90 || diastolic < 60) return 'Hypotension';
  return 'Normal';
}

interface ValidationEntry {
  id: string;
  forecura_systolic: number;
  forecura_diastolic: number;
  reference_systolic: number;
  reference_diastolic: number;
  heart_rate: number;
  accuracy_score: number;
  deviation_systolic: number;
  deviation_diastolic: number;
  created_at: string;
}

export const BloodPressureValidationNode: React.FC = () => {
  const { toast } = useToast();
  const { createBPValidationEntry, fetchBPValidationEntries, isLoading: hookLoading } = useAIBVM();
  const [validationData, setValidationData] = useState<ValidationEntry[]>([]);
  const [newEntry, setNewEntry] = useState({
    forecura_systolic: '',
    forecura_diastolic: '',
    reference_systolic: '',
    reference_diastolic: '',
    heart_rate: ''
  });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isLoadingData, setIsLoadingData] = useState(true);
  const [testScenario, setTestScenario] = useState('normal');
  const [stats, setStats] = useState({
    totalEntries: 0,
    avgAccuracy: 0,
    avgDeviationSystolic: 0,
    avgDeviationDiastolic: 0,
    calibrationStatus: 'needs_improvement',
    extremeValueAccuracy: 0,
    crisisDetectionRate: 0
  });

  // Fetch existing validation data from database on mount
  useEffect(() => {
    const loadValidationData = async () => {
      setIsLoadingData(true);
      try {
        const dbEntries = await fetchBPValidationEntries();
        
        // Transform database entries to local format
        const transformedEntries: ValidationEntry[] = dbEntries.map((entry: any) => {
          const envData = entry.environmental_data || {};
          return {
            id: entry.id,
            forecura_systolic: envData.forecura_systolic || 0,
            forecura_diastolic: envData.forecura_diastolic || 0,
            reference_systolic: envData.reference_systolic || 0,
            reference_diastolic: envData.reference_diastolic || 0,
            heart_rate: envData.heart_rate || 0,
            accuracy_score: envData.accuracy_score || 0,
            deviation_systolic: envData.deviation_systolic || 0,
            deviation_diastolic: envData.deviation_diastolic || 0,
            created_at: entry.measurement_timestamp
          };
        });
        
        setValidationData(transformedEntries);
        calculateStats(transformedEntries);
      } catch (error) {
        console.error('Error loading BP validation data:', error);
      } finally {
        setIsLoadingData(false);
      }
    };
    
    loadValidationData();
  }, [fetchBPValidationEntries]);

  const calculateStats = (data: ValidationEntry[]) => {
    if (data.length === 0) {
      setStats({
        totalEntries: 0,
        avgAccuracy: 0,
        avgDeviationSystolic: 0,
        avgDeviationDiastolic: 0,
        calibrationStatus: 'needs_improvement',
        extremeValueAccuracy: 0,
        crisisDetectionRate: 0
      });
      return;
    }

    const totalAccuracy = data.reduce((sum, entry) => sum + entry.accuracy_score, 0);
    const totalDevSystolic = data.reduce((sum, entry) => sum + Math.abs(entry.deviation_systolic), 0);
    const totalDevDiastolic = data.reduce((sum, entry) => sum + Math.abs(entry.deviation_diastolic), 0);

    const avgAccuracy = totalAccuracy / data.length;
    const avgDeviationSystolic = totalDevSystolic / data.length;
    const avgDeviationDiastolic = totalDevDiastolic / data.length;

    // Calculate extreme value performance
    const extremeEntries = data.filter(entry => 
      entry.reference_systolic >= 180 || entry.reference_systolic <= 90 ||
      entry.reference_diastolic >= 120 || entry.reference_diastolic <= 60
    );
    const extremeValueAccuracy = extremeEntries.length > 0 
      ? extremeEntries.reduce((sum, entry) => sum + entry.accuracy_score, 0) / extremeEntries.length 
      : 0;

    // Calculate crisis detection rate (BP >= 180/120)
    const crisisEntries = data.filter(entry => 
      entry.reference_systolic >= 180 || entry.reference_diastolic >= 120
    );
    const crisisDetectionRate = crisisEntries.length > 0
      ? crisisEntries.filter(entry => 
          entry.forecura_systolic >= 170 || entry.forecura_diastolic >= 110
        ).length / crisisEntries.length * 100
      : 0;

    let calibrationStatus = 'needs_improvement';
    if (avgAccuracy > 85 && avgDeviationSystolic < 10 && avgDeviationDiastolic < 8 && extremeValueAccuracy > 80) {
      calibrationStatus = 'excellent';
    } else if (avgAccuracy > 75 && avgDeviationSystolic < 15 && avgDeviationDiastolic < 12) {
      calibrationStatus = 'good';
    } else if (avgAccuracy > 65) {
      calibrationStatus = 'fair';
    }

    setStats({
      totalEntries: data.length,
      avgAccuracy: Math.round(avgAccuracy * 10) / 10,
      avgDeviationSystolic: Math.round(avgDeviationSystolic * 10) / 10,
      avgDeviationDiastolic: Math.round(avgDeviationDiastolic * 10) / 10,
      calibrationStatus,
      extremeValueAccuracy: Math.round(extremeValueAccuracy * 10) / 10,
      crisisDetectionRate: Math.round(crisisDetectionRate * 10) / 10
    });
  };

  const handleSubmit = async () => {
    const forecuraSystolic = parseFloat(newEntry.forecura_systolic);
    const forecuraDiastolic = parseFloat(newEntry.forecura_diastolic);
    const refSystolic = parseFloat(newEntry.reference_systolic);
    const refDiastolic = parseFloat(newEntry.reference_diastolic);
    const heartRate = parseFloat(newEntry.heart_rate);

    if (!forecuraSystolic || !forecuraDiastolic || !refSystolic || !refDiastolic || !heartRate) {
      toast({
        title: 'Error',
        description: 'Please fill in all fields with valid numbers',
        variant: 'destructive'
      });
      return;
    }

    setIsSubmitting(true);

    try {
      // Calculate deviations and accuracy
      const deviationSystolic = refSystolic - forecuraSystolic;
      const deviationDiastolic = refDiastolic - forecuraDiastolic;
      
      // Calculate accuracy score (inverse of normalized error)
      const maxDeviation = Math.max(Math.abs(deviationSystolic), Math.abs(deviationDiastolic));
      const accuracyScore = Math.max(0, 100 - (maxDeviation / 2)); // 2 mmHg = 1% penalty

      // Save to database
      const dbEntry = await createBPValidationEntry({
        forecura_systolic: forecuraSystolic,
        forecura_diastolic: forecuraDiastolic,
        reference_systolic: refSystolic,
        reference_diastolic: refDiastolic,
        heart_rate: heartRate,
        deviation_systolic: deviationSystolic,
        deviation_diastolic: deviationDiastolic,
        accuracy_score: accuracyScore
      });

      const newValidationEntry: ValidationEntry = {
        id: dbEntry?.id || Date.now().toString(),
        forecura_systolic: forecuraSystolic,
        forecura_diastolic: forecuraDiastolic,
        reference_systolic: refSystolic,
        reference_diastolic: refDiastolic,
        heart_rate: heartRate,
        deviation_systolic: deviationSystolic,
        deviation_diastolic: deviationDiastolic,
        accuracy_score: accuracyScore,
        created_at: new Date().toISOString()
      };

      // Log the validation event with BP classification
      const bpClassification = classifyBloodPressure(refSystolic, refDiastolic);
      const forecuraClassification = classifyBloodPressure(forecuraSystolic, forecuraDiastolic);
      
      console.log('BP Validation Entry (Persisted to DB):', {
        forecura: `${forecuraSystolic}/${forecuraDiastolic}`,
        reference: `${refSystolic}/${refDiastolic}`,
        deviation: `${deviationSystolic.toFixed(1)}/${deviationDiastolic.toFixed(1)}`,
        accuracy: `${accuracyScore.toFixed(1)}%`,
        reference_classification: bpClassification,
        forecura_classification: forecuraClassification,
        classification_match: bpClassification === forecuraClassification,
        db_id: dbEntry?.id
      });

      // Update local data
      const updatedData = [newValidationEntry, ...validationData];
      setValidationData(updatedData);
      calculateStats(updatedData);

      toast({
        title: 'Validation Data Saved',
        description: `Accuracy: ${accuracyScore.toFixed(1)}%. Data persisted to database.`,
      });

      // Reset form
      setNewEntry({
        forecura_systolic: '',
        forecura_diastolic: '',
        reference_systolic: '',
        reference_diastolic: '',
        heart_rate: ''
      });

    } catch (error) {
      console.error('Error saving BP validation data:', error);
      toast({
        title: 'Error',
        description: 'Failed to save validation data to database',
        variant: 'destructive'
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'excellent': return 'text-green-600 bg-green-50 border-green-200';
      case 'good': return 'text-blue-600 bg-blue-50 border-blue-200';
      case 'fair': return 'text-yellow-600 bg-yellow-50 border-yellow-200';
      default: return 'text-red-600 bg-red-50 border-red-200';
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'excellent': return <CheckCircle className="h-4 w-4" />;
      case 'good': return <TrendingUp className="h-4 w-4" />;
      default: return <AlertCircle className="h-4 w-4" />;
    }
  };

  return (
    <div className="space-y-6">
      {/* Calibration Status Overview */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Gauge className="h-5 w-5 text-primary" />
            Blood Pressure Calibration Status
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 md:grid-cols-6 gap-4">
            <div className="text-center">
              <div className="text-2xl font-bold text-primary">{stats.totalEntries}</div>
              <div className="text-sm text-muted-foreground">Validation Points</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-blue-600">{stats.avgAccuracy}%</div>
              <div className="text-sm text-muted-foreground">Avg Accuracy</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-orange-600">±{stats.avgDeviationSystolic}</div>
              <div className="text-sm text-muted-foreground">Systolic Dev (mmHg)</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-purple-600">±{stats.avgDeviationDiastolic}</div>
              <div className="text-sm text-muted-foreground">Diastolic Dev (mmHg)</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-red-600">{stats.extremeValueAccuracy}%</div>
              <div className="text-sm text-muted-foreground">Extreme BP Accuracy</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-pink-600">{stats.crisisDetectionRate}%</div>
              <div className="text-sm text-muted-foreground">Crisis Detection</div>
            </div>
          </div>
          
          <div className="mt-4 flex items-center justify-center">
            <Badge className={`px-3 py-1 ${getStatusColor(stats.calibrationStatus)}`}>
              {getStatusIcon(stats.calibrationStatus)}
              <span className="ml-1 capitalize">{stats.calibrationStatus.replace('_', ' ')}</span>
            </Badge>
          </div>
        </CardContent>
      </Card>

      {/* Test Scenario Selector */}
      <Card>
        <CardHeader>
          <CardTitle>Quick Test Scenarios</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-2 mb-4">
            <Button 
              variant={testScenario === 'normal' ? 'default' : 'outline'}
              size="sm"
              onClick={() => {
                setTestScenario('normal');
                setNewEntry({
                  forecura_systolic: '125',
                  forecura_diastolic: '82',
                  reference_systolic: '128',
                  reference_diastolic: '85',
                  heart_rate: '75'
                });
              }}
            >
              Normal BP
            </Button>
            <Button 
              variant={testScenario === 'elevated' ? 'default' : 'outline'}
              size="sm"
              onClick={() => {
                setTestScenario('elevated');
                setNewEntry({
                  forecura_systolic: '142',
                  forecura_diastolic: '92',
                  reference_systolic: '145',
                  reference_diastolic: '95',
                  heart_rate: '88'
                });
              }}
            >
              Elevated BP
            </Button>
            <Button 
              variant={testScenario === 'crisis' ? 'default' : 'outline'}
              size="sm"
              onClick={() => {
                setTestScenario('crisis');
                setNewEntry({
                  forecura_systolic: '195',
                  forecura_diastolic: '125',
                  reference_systolic: '200',
                  reference_diastolic: '128',
                  heart_rate: '120'
                });
              }}
            >
              HTN Crisis
            </Button>
            <Button 
              variant={testScenario === 'hypotension' ? 'default' : 'outline'}
              size="sm"
              onClick={() => {
                setTestScenario('hypotension');
                setNewEntry({
                  forecura_systolic: '82',
                  forecura_diastolic: '55',
                  reference_systolic: '85',
                  reference_diastolic: '58',
                  heart_rate: '45'
                });
              }}
            >
              Hypotension
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Add New Validation Entry */}
      <Card>
        <CardHeader>
          <CardTitle>Submit Validation Data</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
            <div>
              <Label htmlFor="forecura_systolic">Forecura Systolic</Label>
              <Input
                id="forecura_systolic"
                type="number"
                placeholder="120"
                value={newEntry.forecura_systolic}
                onChange={(e) => setNewEntry(prev => ({...prev, forecura_systolic: e.target.value}))}
              />
            </div>
            <div>
              <Label htmlFor="forecura_diastolic">Forecura Diastolic</Label>
              <Input
                id="forecura_diastolic"
                type="number"
                placeholder="83"
                value={newEntry.forecura_diastolic}
                onChange={(e) => setNewEntry(prev => ({...prev, forecura_diastolic: e.target.value}))}
              />
            </div>
            <div>
              <Label htmlFor="reference_systolic">Cuff Systolic</Label>
              <Input
                id="reference_systolic"
                type="number"
                placeholder="139"
                value={newEntry.reference_systolic}
                onChange={(e) => setNewEntry(prev => ({...prev, reference_systolic: e.target.value}))}
              />
            </div>
            <div>
              <Label htmlFor="reference_diastolic">Cuff Diastolic</Label>
              <Input
                id="reference_diastolic"
                type="number"
                placeholder="95"
                value={newEntry.reference_diastolic}
                onChange={(e) => setNewEntry(prev => ({...prev, reference_diastolic: e.target.value}))}
              />
            </div>
            <div>
              <Label htmlFor="heart_rate">Heart Rate</Label>
              <Input
                id="heart_rate"
                type="number"
                placeholder="81"
                value={newEntry.heart_rate}
                onChange={(e) => setNewEntry(prev => ({...prev, heart_rate: e.target.value}))}
              />
            </div>
          </div>
          
          <Button 
            onClick={handleSubmit} 
            disabled={isSubmitting || hookLoading}
            className="w-full"
          >
            {isSubmitting ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Saving to Database...
              </>
            ) : 'Submit Validation Data'}
          </Button>
        </CardContent>
      </Card>

      {/* Recent Validation Entries */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <BarChart3 className="h-5 w-5" />
            Recent Validation Entries
          </CardTitle>
        </CardHeader>
        <CardContent>
          {isLoadingData ? (
            <div className="flex items-center justify-center py-8">
              <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
              <span className="ml-2 text-muted-foreground">Loading validation history...</span>
            </div>
          ) : validationData.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              No validation entries yet. Submit your first validation above.
            </div>
          ) : (
          <div className="space-y-2 max-h-64 overflow-y-auto">
            {validationData.slice(0, 10).map((entry) => {
              const refClassification = classifyBloodPressure(entry.reference_systolic, entry.reference_diastolic);
              const forecuraClassification = classifyBloodPressure(entry.forecura_systolic, entry.forecura_diastolic);
              const classificationMatch = refClassification === forecuraClassification;
              
              return (
                <div key={entry.id} className="flex items-center justify-between p-3 border rounded-lg">
                  <div className="flex items-center gap-4">
                    <div className="text-sm">
                      <div className="font-medium">
                        Forecura: {entry.forecura_systolic}/{entry.forecura_diastolic} | 
                        Cuff: {entry.reference_systolic}/{entry.reference_diastolic}
                      </div>
                      <div className="text-muted-foreground">
                        Deviation: {entry.deviation_systolic > 0 ? '+' : ''}{entry.deviation_systolic.toFixed(1)}/
                        {entry.deviation_diastolic > 0 ? '+' : ''}{entry.deviation_diastolic.toFixed(1)} mmHg
                      </div>
                      <div className="text-xs">
                        Ref: {refClassification} | Forecura: {forecuraClassification}
                        {classificationMatch ? ' ✓' : ' ✗'}
                      </div>
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="font-medium text-primary">{entry.accuracy_score.toFixed(1)}%</div>
                    <div className="text-xs text-muted-foreground">HR: {entry.heart_rate}</div>
                    {(entry.reference_systolic >= 180 || entry.reference_diastolic >= 120) && (
                      <Badge variant="destructive" className="text-xs mt-1">CRISIS</Badge>
                    )}
                    {(entry.reference_systolic <= 90 || entry.reference_diastolic <= 60) && (
                      <Badge variant="secondary" className="text-xs mt-1">HYPO</Badge>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
};