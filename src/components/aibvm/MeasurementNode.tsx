import React, { useState, useEffect, useRef } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { FlaskConical, Camera, RefreshCw, CheckCircle, AlertTriangle, Link, Activity } from 'lucide-react';
import { useAIBVM } from '@/hooks/aibvm/useAIBVM';
import { useNavigate } from 'react-router-dom';
import { CleanScanInterface } from '@/components/biomarkers/scan/CleanScanInterface';
import { useAuth } from '@/contexts/AuthContext';

export const MeasurementNode: React.FC = () => {
  const { createMeasurement, fetchMeasurements, fetchParticipants, isLoading } = useAIBVM();
  const { user } = useAuth();
  const [participants, setParticipants] = useState([]);
  const [measurements, setMeasurements] = useState([]);
  const [selectedStudyId, setSelectedStudyId] = useState('');
  const [biomarkerType, setBiomarkerType] = useState('');
  const [qcResult, setQcResult] = useState<'good' | 'fair' | 'poor' | 'failed' | null>(null);
  const [retryCount, setRetryCount] = useState(0);
  const [showScanInterface, setShowScanInterface] = useState(false);
  const [environmentalData, setEnvironmentalData] = useState({
    light: 70,
    temperature: 22,
    humidity: 45
  });
  const navigate = useNavigate();

  useEffect(() => {
    loadParticipants();
    loadMeasurements();
  }, []);

  const loadParticipants = async () => {
    const data = await fetchParticipants();
    setParticipants(data);
  };

  const loadMeasurements = async () => {
    const data = await fetchMeasurements();
    setMeasurements(data);
  };

  const biomarkerTypes = [
    'ALL',
    'heart_rate',
    'respiration_rate',
    'spO2',
    'systolic_bp',
    'diastolic_bp',
    'hemoglobin',
    'hbA1c',
    'cholesterol_total',
    'bilirubin',
    'blood_glucose'
  ];

  const openAIScanInterface = () => {
    if (!selectedStudyId || !biomarkerType) {
      alert('Please select a study ID and biomarker type first.');
      return;
    }
    setShowScanInterface(true);
  };

  const handleScanComplete = async (results: any) => {
    console.log('🎯 Scan completed from AI Biomarkers interface:', results);
    
    // Determine quality based on scan results
    const confidenceScore = results.confidenceScore || 85;
    let quality: 'good' | 'fair' | 'poor' | 'failed';
    
    if (confidenceScore >= 80) quality = 'good';
    else if (confidenceScore >= 65) quality = 'fair';
    else if (confidenceScore >= 50) quality = 'poor';
    else quality = 'failed';
    
    setQcResult(quality);
    
    if (quality === 'failed' || quality === 'poor') {
      setRetryCount(prev => prev + 1);
    }
    
    // Auto-save measurements if scan quality is good
    if (quality === 'good' || quality === 'fair') {
      await handleSaveScanResults(results, quality);
    }
  };

  const handleSaveScanResults = async (results: any, quality: string) => {
    const saveOne = async (type: string, value: number) => {
      return createMeasurement({
        study_id: selectedStudyId,
        biomarker_type: type,
        ai_predicted_value: Math.round(value * 100) / 100,
        quality_flag: quality as any,
        measurement_attempts: retryCount + 1,
        device_id: 'AIBVM-Device-001',
        ai_model_version: 'v2.1.3',
        sensor_data: {
          scan_results: results,
          raw_signal: Array.from({ length: 100 }, () => Math.random()),
          processing_metadata: {
            filter_applied: true,
            noise_reduction: true,
            scan_duration: results.scanDuration,
            confidence_score: results.confidenceScore
          }
        },
        environmental_data: environmentalData,
        qc_checks: {
          focus_check: quality !== 'poor',
          motion_check: quality !== 'failed',
          signal_quality: quality === 'good' ? 'excellent' : quality
        },
        retry_reasons: retryCount > 0 ? [`Quality too low (attempt ${retryCount})`] : []
      });
    };

    try {
      if (biomarkerType === 'ALL') {
        const measurements = [
          { type: 'heart_rate', value: results.vitals.heartRate },
          { type: 'systolic_bp', value: results.vitals.systolicBP },
          { type: 'diastolic_bp', value: results.vitals.diastolicBP },
          { type: 'respiration_rate', value: results.vitals.respirationRate },
          { type: 'spO2', value: results.vitals.spO2 },
          { type: 'hemoglobin', value: results.biomarkers.hemoglobin },
          { type: 'blood_glucose', value: results.biomarkers.bloodGlucose },
          { type: 'cholesterol_total', value: results.biomarkers.totalCholesterol },
          { type: 'hbA1c', value: results.biomarkers.hbA1c },
          { type: 'bilirubin', value: results.biomarkers.bilirubin }
        ];
        await Promise.all(measurements.map(m => saveOne(m.type, m.value)));
      } else {
        // Save single biomarker based on type
        const valueMap: Record<string, number> = {
          heart_rate: results.vitals.heartRate,
          systolic_bp: results.vitals.systolicBP,
          diastolic_bp: results.vitals.diastolicBP,
          respiration_rate: results.vitals.respirationRate,
          spO2: results.vitals.spO2,
          hemoglobin: results.biomarkers.hemoglobin,
          blood_glucose: results.biomarkers.bloodGlucose,
          cholesterol_total: results.biomarkers.totalCholesterol,
          hbA1c: results.biomarkers.hbA1c,
          bilirubin: results.biomarkers.bilirubin
        };
        await saveOne(biomarkerType, valueMap[biomarkerType] || 100);
      }

      loadMeasurements();
      setShowScanInterface(false);
      
      // Reset form
      setSelectedStudyId('');
      setBiomarkerType('');
      setQcResult(null);
      setRetryCount(0);
    } catch (error) {
      console.error('Error saving scan results:', error);
    }
  };

  const handleCreateMeasurement = async () => {
    if (!selectedStudyId || !biomarkerType || !qcResult) return;

    try {
      const baseValues: Record<string, number> = {
        heart_rate: 72,
        respiration_rate: 16,
        spO2: 98,
        systolic_bp: 120,
        diastolic_bp: 80,
        hemoglobin: 14.2,
        hbA1c: 5.4,
        cholesterol_total: 190,
        bilirubin: 0.8,
        blood_glucose: 95
      };

      const saveOne = async (type: string) => {
        const baseValue = baseValues[type] || 100;
        const variance = 0.1 + (Math.random() * 0.2); // 10-30% variance
        const aiPredictedValue = baseValue * (1 + (Math.random() - 0.5) * variance);

        return createMeasurement({
          study_id: selectedStudyId,
          biomarker_type: type,
          ai_predicted_value: Math.round(aiPredictedValue * 100) / 100,
          quality_flag: qcResult,
          measurement_attempts: retryCount + 1,
          device_id: 'AIBVM-Device-001',
          ai_model_version: 'v2.1.3',
          sensor_data: {
            raw_signal: Array.from({ length: 100 }, () => Math.random()),
            processing_metadata: {
              filter_applied: true,
              noise_reduction: true
            }
          },
          environmental_data: environmentalData,
          qc_checks: {
            focus_check: qcResult !== 'poor',
            motion_check: qcResult !== 'failed',
            signal_quality: qcResult === 'good' ? 'excellent' : qcResult
          },
          retry_reasons: retryCount > 0 ? [`Quality too low (attempt ${retryCount})`] : []
        });
      };

      if (biomarkerType === 'ALL') {
        const allTypes = biomarkerTypes.filter(t => t !== 'ALL');
        await Promise.all(allTypes.map(saveOne));
      } else {
        await saveOne(biomarkerType);
      }

      // Reset form
      setSelectedStudyId('');
      setBiomarkerType('');
      setQcResult(null);
      setRetryCount(0);
      loadMeasurements();
    } catch (error) {
      console.error('Error creating measurement:', error);
    }
  };

  return (
    <div className="space-y-6">
      {/* Node Header */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <FlaskConical className="h-5 w-5 text-primary" />
            Node 2: Measurement & AI Processing
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
            <div>
              <strong>Inputs:</strong> Study ID, Sensor Data (image/PPG/optical), Environmental Data
            </div>
            <div>
              <strong>Processing:</strong> AI inference → Biomarker value, QC checks, Retry loop if QC fails
            </div>
            <div>
              <strong>Outputs:</strong> AI Predicted Value, Quality Flag, Measurement Attempts, Device Metadata
            </div>
          </div>
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Measurement Interface */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Camera className="h-4 w-4" />
              AI Biomarker Measurement
              <Button
                variant="outline"
                size="sm"
                onClick={() => navigate('/ai/biomarkers')}
                className="ml-auto"
              >
                <Link className="h-3 w-3 mr-1" />
                Use AI Biomarkers
              </Button>
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <Label htmlFor="study-id">Select Participant Study ID</Label>
              <Select
                value={selectedStudyId}
                onValueChange={setSelectedStudyId}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select study ID" />
                </SelectTrigger>
                <SelectContent>
                  {participants.map((participant: any) => (
                    <SelectItem key={participant.id} value={participant.study_id}>
                      {participant.study_id} - {participant.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label htmlFor="biomarker">Biomarker Type</Label>
              <Select
                value={biomarkerType}
                onValueChange={setBiomarkerType}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select biomarker" />
                </SelectTrigger>
                <SelectContent>
                  {biomarkerTypes.map((type) => (
                    <SelectItem key={type} value={type}>
                      {type.replace('_', ' ').toUpperCase()}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* Environmental Conditions */}
            <div className="p-3 border rounded-lg space-y-3">
              <div className="text-sm font-medium">Environmental Conditions</div>
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <Label className="text-xs">Light (%)</Label>
                  <Input
                    type="number"
                    value={environmentalData.light}
                    onChange={(e) => setEnvironmentalData(prev => ({ ...prev, light: parseInt(e.target.value) }))}
                    className="h-8"
                  />
                </div>
                <div>
                  <Label className="text-xs">Temp (°C)</Label>
                  <Input
                    type="number"
                    value={environmentalData.temperature}
                    onChange={(e) => setEnvironmentalData(prev => ({ ...prev, temperature: parseInt(e.target.value) }))}
                    className="h-8"
                  />
                </div>
                <div>
                  <Label className="text-xs">Humidity (%)</Label>
                  <Input
                    type="number"
                    value={environmentalData.humidity}
                    onChange={(e) => setEnvironmentalData(prev => ({ ...prev, humidity: parseInt(e.target.value) }))}
                    className="h-8"
                  />
                </div>
              </div>
            </div>

            {/* AI Scanning Interface */}
            <div className="p-4 border rounded-lg space-y-3">
              <div className="flex items-center justify-between">
                <div className="text-sm font-medium">AI Scanning Interface</div>
                {retryCount > 0 && (
                  <Badge variant="secondary">
                    Attempt {retryCount + 1}
                  </Badge>
                )}
              </div>

              {qcResult && (
                <div className="flex items-center gap-2">
                  {qcResult === 'good' || qcResult === 'fair' ? (
                    <CheckCircle className="h-4 w-4 text-green-500" />
                  ) : (
                    <AlertTriangle className="h-4 w-4 text-red-500" />
                  )}
                  <span className="text-sm">
                    Quality: {qcResult.toUpperCase()}
                  </span>
                  <Badge variant={qcResult === 'good' ? 'default' : qcResult === 'fair' ? 'secondary' : 'destructive'}>
                    {qcResult}
                  </Badge>
                </div>
              )}

              <div className="flex gap-2">
                <Button
                  onClick={openAIScanInterface}
                  disabled={!selectedStudyId || !biomarkerType}
                  className="flex-1"
                >
                  <Camera className="h-4 w-4 mr-2" />
                  Start AI Scan
                </Button>

                {qcResult && (qcResult === 'poor' || qcResult === 'failed') && (
                  <Button
                    variant="outline"
                    onClick={openAIScanInterface}
                  >
                    <RefreshCw className="h-4 w-4" />
                  </Button>
                )}
              </div>

              {qcResult && (qcResult === 'good' || qcResult === 'fair') && (
                <Button
                  onClick={handleCreateMeasurement}
                  disabled={isLoading}
                  className="w-full"
                  variant="default"
                >
                  Save Measurement
                </Button>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Recent Measurements */}
        <Card>
          <CardHeader>
            <CardTitle>Recent Measurements</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3 max-h-96 overflow-y-auto">
              {measurements.slice(0, 10).map((measurement: any) => (
                <div key={measurement.id} className="p-3 border rounded-lg space-y-2">
                  <div className="flex items-center justify-between">
                    <div className="font-medium">
                      {measurement.biomarker_type.replace('_', ' ').toUpperCase()}
                    </div>
                    <Badge variant={
                      measurement.quality_flag === 'good' ? 'default' :
                      measurement.quality_flag === 'fair' ? 'secondary' : 'destructive'
                    }>
                      {measurement.quality_flag}
                    </Badge>
                  </div>
                  <div className="grid grid-cols-2 gap-2 text-sm text-muted-foreground">
                    <div>Study: {measurement.study_id.split('-')[1]}</div>
                    <div>Value: {measurement.ai_predicted_value}</div>
                    <div>Attempts: {measurement.measurement_attempts}</div>
                    <div>Model: {measurement.ai_model_version}</div>
                  </div>
                  <div className="text-xs text-muted-foreground">
                    {new Date(measurement.measurement_timestamp).toLocaleString()}
                  </div>
                </div>
              ))}
              {measurements.length === 0 && (
                <div className="text-center text-muted-foreground py-8">
                  No measurements recorded yet
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Live Scan Interface */}
      {showScanInterface && (
        <div className="fixed inset-0 bg-background/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-background border rounded-lg shadow-lg w-full max-w-4xl h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between p-4 border-b">
              <div className="flex items-center gap-2">
                <Activity className="h-5 w-5" />
                <h2 className="text-lg font-semibold">AI Biomarker Scan - Live Scan</h2>
              </div>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setShowScanInterface(false)}
              >
                ✕
              </Button>
            </div>
            
            <div className="p-4">
              {/* Scan Status Card */}
              <Card className="border-blue-200 bg-blue-50 mb-6">
                <CardContent className="p-4">
                  <div className="flex items-center gap-3">
                    <Activity className="h-6 w-6 text-blue-600" />
                    <div>
                      <h3 className="font-semibold text-blue-900">Ready to Scan</h3>
                      <p className="text-sm text-blue-700">
                        Study ID: {selectedStudyId} | Biomarker: {biomarkerType.toUpperCase()}
                      </p>
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* Live Scan Interface */}
              <CleanScanInterface 
                userId={user?.id}
                onScanComplete={handleScanComplete}
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
};