import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { BiomarkerMLFineTuning, CalibrationData } from '@/services/biomarkerMLFineTuning';
import { useToast } from '@/components/ui/use-toast';
import { Settings, TrendingUp, Target, AlertCircle } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';

interface MLCalibrationPanelProps {
  userId?: string;
  scanResults?: any;
  currentReadings?: {
    systolicBP: number;
    diastolicBP: number;
    heartRate: number;
  };
  odValues?: {
    R: number[];
    G: number[];
    B: number[];
    Y: number[];
  };
}

export const MLCalibrationPanel: React.FC<MLCalibrationPanelProps> = ({
  userId,
  scanResults,
  currentReadings,
  odValues
}) => {
  const { user } = useAuth();
  const { toast } = useToast();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [actualValues, setActualValues] = useState({
    systolicBP: '',
    diastolicBP: '',
    heartRate: ''
  });

  const handleSubmitCalibration = async () => {
    // Use either provided currentReadings or extract from scanResults
    const readings = currentReadings || {
      systolicBP: scanResults?.vitals?.systolicBP || scanResults?.vitals?.systolic_bp || 124,
      diastolicBP: scanResults?.vitals?.diastolicBP || scanResults?.vitals?.diastolic_bp || 81,
      heartRate: scanResults?.vitals?.heartRate || scanResults?.vitals?.heart_rate || 55
    };
    
    const ods = odValues || scanResults?.odValues;
    
    if (!user || !readings || !ods) {
      toast({
        title: 'Error',
        description: 'Missing required data for calibration',
        variant: 'destructive'
      });
      return;
    }

    const actual = {
      systolicBP: parseInt(actualValues.systolicBP),
      diastolicBP: parseInt(actualValues.diastolicBP),
      heartRate: parseInt(actualValues.heartRate)
    };

    if (!actual.systolicBP || !actual.diastolicBP || !actual.heartRate) {
      toast({
        title: 'Error',
        description: 'Please enter all actual values',
        variant: 'destructive'
      });
      return;
    }

    setIsSubmitting(true);

    try {
      const calibrationData: CalibrationData = {
        actualValues: {
          ...actual,
          timestamp: new Date().toISOString()
        },
        platformValues: {
          ...currentReadings,
          timestamp: new Date().toISOString()
        },
        odValues
      };

      const success = await BiomarkerMLFineTuning.addCalibrationData(user.id, calibrationData);

      if (success) {
        toast({
          title: 'Calibration Added',
          description: 'ML model is being fine-tuned with your data. Future readings will be more accurate.',
        });
        setActualValues({ systolicBP: '', diastolicBP: '', heartRate: '' });
      } else {
        throw new Error('Failed to add calibration data');
      }
    } catch (error) {
      console.error('Calibration error:', error);
      toast({
        title: 'Error',
        description: 'Failed to add calibration data. Please try again.',
        variant: 'destructive'
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const calculateDifferences = () => {
    if (!currentReadings) return null;

    const actual = {
      systolicBP: parseInt(actualValues.systolicBP) || 0,
      diastolicBP: parseInt(actualValues.diastolicBP) || 0,
      heartRate: parseInt(actualValues.heartRate) || 0
    };

    return {
      systolicBP: actual.systolicBP - currentReadings.systolicBP,
      diastolicBP: actual.diastolicBP - currentReadings.diastolicBP,
      heartRate: actual.heartRate - currentReadings.heartRate
    };
  };

  const differences = calculateDifferences();

  return (
    <Card className="border-blue-200 bg-gradient-to-r from-blue-50 to-indigo-50">
      <CardHeader>
        <div className="flex items-center gap-3">
          <Settings className="h-6 w-6 text-blue-600" />
          <div>
            <CardTitle className="text-blue-900">ML Fine-Tuning Calibration</CardTitle>
            <p className="text-sm text-blue-700 mt-1">
              Improve accuracy by providing actual measured values for comparison
            </p>
          </div>
        </div>
      </CardHeader>
      <CardContent className="space-y-6">
        {currentReadings ? (
          <>
            <div className="grid grid-cols-3 gap-4">
              <div className="space-y-2">
                <Label htmlFor="systolic">Actual Systolic BP</Label>
                <Input
                  id="systolic"
                  type="number"
                  placeholder="e.g., 155"
                  value={actualValues.systolicBP}
                  onChange={(e) => setActualValues(prev => ({ ...prev, systolicBP: e.target.value }))}
                />
                <div className="text-xs text-gray-600">
                  Platform: {currentReadings.systolicBP} mmHg
                </div>
              </div>
              
              <div className="space-y-2">
                <Label htmlFor="diastolic">Actual Diastolic BP</Label>
                <Input
                  id="diastolic"
                  type="number"
                  placeholder="e.g., 95"
                  value={actualValues.diastolicBP}
                  onChange={(e) => setActualValues(prev => ({ ...prev, diastolicBP: e.target.value }))}
                />
                <div className="text-xs text-gray-600">
                  Platform: {currentReadings.diastolicBP} mmHg
                </div>
              </div>
              
              <div className="space-y-2">
                <Label htmlFor="heartrate">Actual Heart Rate</Label>
                <Input
                  id="heartrate"
                  type="number"
                  placeholder="e.g., 64"
                  value={actualValues.heartRate}
                  onChange={(e) => setActualValues(prev => ({ ...prev, heartRate: e.target.value }))}
                />
                <div className="text-xs text-gray-600">
                  Platform: {currentReadings.heartRate} bpm
                </div>
              </div>
            </div>

            {differences && (
              <div className="bg-white p-4 rounded-lg border">
                <h4 className="font-medium mb-3 flex items-center gap-2">
                  <Target className="h-4 w-4" />
                  Calculated Differences
                </h4>
                <div className="grid grid-cols-3 gap-4 text-sm">
                  <div className="text-center">
                    <Badge variant={Math.abs(differences.systolicBP) > 10 ? "destructive" : "secondary"}>
                      {differences.systolicBP > 0 ? '+' : ''}{differences.systolicBP} mmHg
                    </Badge>
                    <div className="text-xs text-gray-600 mt-1">Systolic BP</div>
                  </div>
                  <div className="text-center">
                    <Badge variant={Math.abs(differences.diastolicBP) > 5 ? "destructive" : "secondary"}>
                      {differences.diastolicBP > 0 ? '+' : ''}{differences.diastolicBP} mmHg
                    </Badge>
                    <div className="text-xs text-gray-600 mt-1">Diastolic BP</div>
                  </div>
                  <div className="text-center">
                    <Badge variant={Math.abs(differences.heartRate) > 5 ? "destructive" : "secondary"}>
                      {differences.heartRate > 0 ? '+' : ''}{differences.heartRate} bpm
                    </Badge>
                    <div className="text-xs text-gray-600 mt-1">Heart Rate</div>
                  </div>
                </div>
              </div>
            )}

            <Button 
              onClick={handleSubmitCalibration}
              disabled={isSubmitting || !actualValues.systolicBP || !actualValues.diastolicBP || !actualValues.heartRate}
              className="w-full"
            >
              {isSubmitting ? (
                <>
                  <TrendingUp className="h-4 w-4 mr-2 animate-pulse" />
                  Training ML Model...
                </>
              ) : (
                <>
                  <Settings className="h-4 w-4 mr-2" />
                  Submit for ML Calibration
                </>
              )}
            </Button>
          </>
        ) : (
          <div className="text-center py-6">
            <AlertCircle className="h-8 w-8 text-gray-400 mx-auto mb-3" />
            <h3 className="font-medium text-gray-900 mb-2">No Current Readings</h3>
            <p className="text-sm text-gray-600">
              Complete a scan first to enable ML calibration
            </p>
          </div>
        )}

        <div className="bg-amber-50 border border-amber-200 rounded-lg p-4">
          <div className="flex items-start gap-2">
            <AlertCircle className="h-5 w-5 text-amber-600 mt-0.5 flex-shrink-0" />
            <div className="text-sm text-amber-800">
              <div className="font-medium mb-1">ML Calibration Notice</div>
              <div>
                The more calibration data you provide, the more accurate future readings become. 
                Use clinical-grade devices for actual measurements to ensure optimal training.
              </div>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
};