import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Activity, AlertCircle, CheckCircle, TrendingUp, BarChart3, Loader2 } from 'lucide-react';
import { useToast } from '@/components/ui/use-toast';
import { useAIBVM } from '@/hooks/aibvm/useAIBVM';

interface BiomarkerConfig {
  name: string;
  unit: string;
  normalRange: { min: number; max: number };
  icon: React.ComponentType<{ className?: string }>;
  color: string;
}

interface ValidationEntry {
  id: string;
  forecura_value: number;
  reference_value: number;
  accuracy_score: number;
  deviation: number;
  created_at: string;
}

interface BiomarkerValidationNodeProps {
  biomarker: BiomarkerConfig;
}

export const BiomarkerValidationNode: React.FC<BiomarkerValidationNodeProps> = ({ biomarker }) => {
  const { toast } = useToast();
  const { createBiomarkerValidationEntry, fetchBiomarkerValidationEntries, isLoading: hookLoading } = useAIBVM();
  const [validationData, setValidationData] = useState<ValidationEntry[]>([]);
  const [newEntry, setNewEntry] = useState({
    forecura_value: '',
    reference_value: ''
  });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isLoadingData, setIsLoadingData] = useState(true);
  const [stats, setStats] = useState({
    totalEntries: 0,
    avgAccuracy: 0,
    avgDeviation: 0,
    calibrationStatus: 'needs_improvement'
  });

  // Fetch existing validation data from database on mount
  useEffect(() => {
    const loadValidationData = async () => {
      setIsLoadingData(true);
      try {
        const dbEntries = await fetchBiomarkerValidationEntries(biomarker.name.toLowerCase().replace(/\s+/g, '_'));
        
        // Transform database entries to local format
        const transformedEntries: ValidationEntry[] = dbEntries.map((entry: any) => ({
          id: entry.id,
          forecura_value: entry.bias ? (entry.absolute_error || 0) : 0,
          reference_value: entry.relative_error ? ((entry.absolute_error || 0) / (entry.relative_error / 100)) : 0,
          accuracy_score: entry.is_outlier ? 65 : 95,
          deviation: entry.bias || 0,
          created_at: entry.calculated_at
        }));
        
        setValidationData(transformedEntries);
        calculateStats(transformedEntries);
      } catch (error) {
        console.error('Error loading validation data:', error);
      } finally {
        setIsLoadingData(false);
      }
    };
    
    loadValidationData();
  }, [biomarker.name, fetchBiomarkerValidationEntries]);

  const calculateStats = (data: ValidationEntry[]) => {
    if (data.length === 0) {
      setStats({
        totalEntries: 0,
        avgAccuracy: 0,
        avgDeviation: 0,
        calibrationStatus: 'needs_improvement'
      });
      return;
    }

    const totalAccuracy = data.reduce((sum, entry) => sum + entry.accuracy_score, 0);
    const totalDeviation = data.reduce((sum, entry) => sum + Math.abs(entry.deviation), 0);

    const avgAccuracy = totalAccuracy / data.length;
    const avgDeviation = totalDeviation / data.length;

    let calibrationStatus = 'needs_improvement';
    if (avgAccuracy > 90) {
      calibrationStatus = 'excellent';
    } else if (avgAccuracy > 80) {
      calibrationStatus = 'good';
    } else if (avgAccuracy > 70) {
      calibrationStatus = 'fair';
    }

    setStats({
      totalEntries: data.length,
      avgAccuracy: Math.round(avgAccuracy * 10) / 10,
      avgDeviation: Math.round(avgDeviation * 10) / 10,
      calibrationStatus
    });
  };

  const handleSubmit = async () => {
    const forecuraValue = parseFloat(newEntry.forecura_value);
    const refValue = parseFloat(newEntry.reference_value);

    if (!forecuraValue || !refValue) {
      toast({
        title: 'Error',
        description: 'Please fill in all fields with valid numbers',
        variant: 'destructive'
      });
      return;
    }

    setIsSubmitting(true);

    try {
      const deviation = refValue - forecuraValue;
      const accuracyScore = Math.max(0, 100 - (Math.abs(deviation) / refValue * 100));

      // Save to database
      const dbEntry = await createBiomarkerValidationEntry({
        biomarker_type: biomarker.name.toLowerCase().replace(/\s+/g, '_'),
        forecura_value: forecuraValue,
        reference_value: refValue,
        deviation: deviation,
        accuracy_score: accuracyScore
      });

      const newValidationEntry: ValidationEntry = {
        id: dbEntry?.id || Date.now().toString(),
        forecura_value: forecuraValue,
        reference_value: refValue,
        deviation: deviation,
        accuracy_score: accuracyScore,
        created_at: new Date().toISOString()
      };

      console.log(`${biomarker.name} Validation Entry (Persisted):`, {
        forecura: `${forecuraValue} ${biomarker.unit}`,
        reference: `${refValue} ${biomarker.unit}`,
        deviation: `${deviation.toFixed(2)} ${biomarker.unit}`,
        accuracy: `${accuracyScore.toFixed(1)}%`,
        db_id: dbEntry?.id
      });

      const updatedData = [newValidationEntry, ...validationData];
      setValidationData(updatedData);
      calculateStats(updatedData);

      toast({
        title: 'Validation Data Saved',
        description: `Accuracy: ${accuracyScore.toFixed(1)}%. Data persisted to database.`,
      });

      setNewEntry({
        forecura_value: '',
        reference_value: ''
      });

    } catch (error) {
      console.error('Error saving validation data:', error);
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

  const Icon = biomarker.icon;

  return (
    <div className="space-y-6">
      {/* Calibration Status Overview */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Icon className="h-5 w-5 text-primary" />
            {biomarker.name} Calibration Status
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
            <div className="text-center">
              <div className="text-2xl font-bold text-primary">{stats.totalEntries}</div>
              <div className="text-sm text-muted-foreground">Validation Points</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-primary">{stats.avgAccuracy}%</div>
              <div className="text-sm text-muted-foreground">Avg Accuracy</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-orange-600">±{stats.avgDeviation}</div>
              <div className="text-sm text-muted-foreground">Avg Deviation ({biomarker.unit})</div>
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

      {/* Add New Validation Entry */}
      <Card>
        <CardHeader>
          <CardTitle>Submit Validation Data</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <Label htmlFor="forecura_value">Forecura {biomarker.name} ({biomarker.unit})</Label>
              <Input
                id="forecura_value"
                type="number"
                step="0.1"
                placeholder={`e.g., ${biomarker.normalRange.min}`}
                value={newEntry.forecura_value}
                onChange={(e) => setNewEntry(prev => ({...prev, forecura_value: e.target.value}))}
                disabled={isSubmitting}
              />
            </div>
            <div>
              <Label htmlFor="reference_value">Reference {biomarker.name} ({biomarker.unit})</Label>
              <Input
                id="reference_value"
                type="number"
                step="0.1"
                placeholder={`e.g., ${biomarker.normalRange.max}`}
                value={newEntry.reference_value}
                onChange={(e) => setNewEntry(prev => ({...prev, reference_value: e.target.value}))}
                disabled={isSubmitting}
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
              const isAccurate = entry.accuracy_score >= 90;
              return (
                <div 
                  key={entry.id} 
                  className={`p-3 rounded-lg border ${isAccurate ? 'bg-green-50 border-green-200' : 'bg-yellow-50 border-yellow-200'}`}
                >
                  <div className="flex justify-between items-start">
                    <div className="flex-1">
                      <div className="text-sm font-medium">
                        Forecura: {entry.forecura_value} {biomarker.unit} | Reference: {entry.reference_value} {biomarker.unit}
                      </div>
                      <div className="text-xs text-muted-foreground mt-1">
                        Deviation: {entry.deviation > 0 ? '+' : ''}{entry.deviation.toFixed(2)} {biomarker.unit} | 
                        Accuracy: {entry.accuracy_score.toFixed(1)}%
                      </div>
                    </div>
                    <div className="ml-2">
                      {isAccurate ? 
                        <CheckCircle className="h-4 w-4 text-green-600" /> : 
                        <AlertCircle className="h-4 w-4 text-yellow-600" />
                      }
                    </div>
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
