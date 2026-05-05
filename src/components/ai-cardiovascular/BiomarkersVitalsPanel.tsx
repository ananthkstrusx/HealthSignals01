import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { 
  Droplets, 
  Heart, 
  Activity, 
  TrendingUp,
  TrendingDown,
  Camera,
  ExternalLink,
  AlertTriangle,
  CheckCircle
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { useBiomarkerReadings } from '@/hooks/useBiomarkerReadings';
import { Skeleton } from '@/components/ui/skeleton';

export const BiomarkersVitalsPanel: React.FC = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { latestReading, isLoading } = useBiomarkerReadings(user?.id);

  const handleStartScan = () => {
    navigate('/ai/biomarkers');
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'normal':
        return 'bg-green-100 text-green-800 border-green-200';
      case 'low':
      case 'borderline':
      case 'elevated':
        return 'bg-yellow-100 text-yellow-800 border-yellow-200';
      case 'high':
        return 'bg-red-100 text-red-800 border-red-200';
      default:
        return 'bg-gray-100 text-gray-800 border-gray-200';
    }
  };

  const getVitalStatus = (value: number, normalRange: { min: number; max: number }) => {
    if (value >= normalRange.min && value <= normalRange.max) {
      return { status: 'normal', color: 'text-green-600' };
    }
    if (value < normalRange.min) {
      return { status: 'low', color: 'text-blue-600' };
    }
    return { status: 'high', color: 'text-red-600' };
  };

  if (isLoading) {
    return (
      <div className="space-y-6">
        <Card>
          <CardHeader>
            <Skeleton className="h-6 w-64" />
          </CardHeader>
          <CardContent>
            <Skeleton className="h-32 w-full" />
          </CardContent>
        </Card>
      </div>
    );
  }

  const vitals = latestReading?.vitals || {};
  const biomarkers = latestReading?.biomarkers || {};
  const riskScores = latestReading?.risk_scores || {};

  return (
    <div className="space-y-6">
      {/* Live Scan Control */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Camera className="h-5 w-5 text-primary" />
            AI Biomarkers & Vitals (SpectraSense)
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="text-center space-y-4">
            <Button onClick={handleStartScan} className="flex items-center gap-2">
              <Camera className="h-4 w-4" />
              Start Live Scan
              <ExternalLink className="h-3 w-3" />
            </Button>
            <p className="text-sm text-muted-foreground">
              Launch the AI Biomarkers Live Scan to capture real-time vitals and biomarkers
            </p>
          </div>

          {!latestReading && (
            <div className="p-4 bg-blue-50 border border-blue-200 rounded-lg text-sm text-blue-800">
              No scan data available yet. Start a live scan to begin cardiovascular health monitoring and risk assessment.
            </div>
          )}
        </CardContent>
      </Card>

      {/* Latest Results */}
      {latestReading && (
        <>
          {/* Vital Signs */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center justify-between">
                <span className="flex items-center gap-2">
                  <Activity className="h-5 w-5 text-primary" />
                  Latest Vital Signs
                </span>
                <Badge variant="outline">
                  {latestReading.confidence_score || 90}% Confidence
                </Badge>
              </CardTitle>
            </CardHeader>
            <CardContent className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Heart Rate */}
              <div className="border rounded-lg p-4 space-y-2">
                <div className="flex items-center justify-between">
                  <h4 className="font-medium flex items-center gap-2">
                    <Heart className="h-4 w-4 text-red-500" />
                    Heart Rate
                  </h4>
                  <Badge variant="outline" className={getVitalStatus(vitals.heart_rate || 0, { min: 60, max: 100 }).color}>
                    {getVitalStatus(vitals.heart_rate || 0, { min: 60, max: 100 }).status}
                  </Badge>
                </div>
                <div className="text-2xl font-bold">
                  {vitals.heart_rate || '--'} <span className="text-sm text-muted-foreground">bpm</span>
                </div>
              </div>

              {/* Blood Pressure */}
              <div className="border rounded-lg p-4 space-y-2">
                <div className="flex items-center justify-between">
                  <h4 className="font-medium">Blood Pressure</h4>
                  <Badge variant="outline" className={
                    vitals.systolic_bp < 120 && vitals.diastolic_bp < 80 
                      ? 'text-green-600' 
                      : vitals.systolic_bp < 130 
                        ? 'text-yellow-600' 
                        : 'text-red-600'
                  }>
                    {vitals.systolic_bp < 120 ? 'normal' : vitals.systolic_bp < 130 ? 'elevated' : 'high'}
                  </Badge>
                </div>
                <div className="text-2xl font-bold">
                  {vitals.systolic_bp || '--'}/{vitals.diastolic_bp || '--'}
                  <span className="text-sm text-muted-foreground ml-2">mmHg</span>
                </div>
              </div>

              {/* Oxygen Saturation */}
              <div className="border rounded-lg p-4 space-y-2">
                <div className="flex items-center justify-between">
                  <h4 className="font-medium">SpO2</h4>
                  <Badge variant="outline" className={vitals.oxygen_saturation >= 95 ? 'text-green-600' : 'text-yellow-600'}>
                    {vitals.oxygen_saturation >= 95 ? 'normal' : 'low'}
                  </Badge>
                </div>
                <div className="text-2xl font-bold">
                  {vitals.oxygen_saturation || '--'}<span className="text-sm text-muted-foreground">%</span>
                </div>
              </div>

              {/* HRV */}
              <div className="border rounded-lg p-4 space-y-2">
                <div className="flex items-center justify-between">
                  <h4 className="font-medium">HRV (SDNN)</h4>
                  <Badge variant="outline" className="text-blue-600">
                    variability
                  </Badge>
                </div>
                <div className="text-2xl font-bold">
                  {vitals.hrv || '--'} <span className="text-sm text-muted-foreground">ms</span>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Biomarkers */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Droplets className="h-5 w-5 text-primary" />
                AI-Estimated Biomarkers
              </CardTitle>
            </CardHeader>
            <CardContent className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Hemoglobin */}
              {biomarkers.hemoglobin && (
                <div className="border rounded-lg p-4 space-y-2">
                  <h4 className="font-medium">Hemoglobin</h4>
                  <div className="text-2xl font-bold">
                    {biomarkers.hemoglobin.toFixed(1)} <span className="text-sm text-muted-foreground">g/dL</span>
                  </div>
                  <div className="text-xs text-muted-foreground">
                    Normal: 12.0-15.5 (F), 13.5-17.5 (M)
                  </div>
                </div>
              )}

              {/* Blood Glucose */}
              {biomarkers.blood_glucose && (
                <div className="border rounded-lg p-4 space-y-2">
                  <h4 className="font-medium">Blood Glucose</h4>
                  <div className="text-2xl font-bold">
                    {biomarkers.blood_glucose} <span className="text-sm text-muted-foreground">mg/dL</span>
                  </div>
                  <div className="text-xs text-muted-foreground">
                    Normal fasting: 70-100 mg/dL
                  </div>
                </div>
              )}

              {/* HbA1c */}
              {biomarkers.hbA1c && (
                <div className="border rounded-lg p-4 space-y-2">
                  <h4 className="font-medium">HbA1c</h4>
                  <div className="text-2xl font-bold">
                    {biomarkers.hbA1c.toFixed(1)}<span className="text-sm text-muted-foreground">%</span>
                  </div>
                  <div className="text-xs text-muted-foreground">
                    Normal: &lt;5.7%
                  </div>
                </div>
              )}

              {/* Total Cholesterol */}
              {biomarkers.total_cholesterol && (
                <div className="border rounded-lg p-4 space-y-2">
                  <h4 className="font-medium">Total Cholesterol</h4>
                  <div className="text-2xl font-bold">
                    {biomarkers.total_cholesterol} <span className="text-sm text-muted-foreground">mg/dL</span>
                  </div>
                  <div className="text-xs text-muted-foreground">
                    Desirable: &lt;200 mg/dL
                  </div>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Cardiovascular Risk Integration */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Heart className="h-5 w-5 text-primary" />
                CV Health Score & Risk Assessment
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {/* Risk Scores */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="border rounded-lg p-4 space-y-2 text-center">
                  <h4 className="text-sm font-medium text-muted-foreground">CVD Risk</h4>
                  <div className="text-3xl font-bold text-primary">
                    {riskScores.cardiovascular || '--'}
                  </div>
                  <Badge variant="outline" className={
                    (riskScores.cardiovascular || 0) < 30 ? 'bg-green-100' : 
                    (riskScores.cardiovascular || 0) < 60 ? 'bg-yellow-100' : 'bg-red-100'
                  }>
                    {(riskScores.cardiovascular || 0) < 30 ? 'Low Risk' : 
                     (riskScores.cardiovascular || 0) < 60 ? 'Moderate' : 'High Risk'}
                  </Badge>
                </div>

                <div className="border rounded-lg p-4 space-y-2 text-center">
                  <h4 className="text-sm font-medium text-muted-foreground">Metabolic Risk</h4>
                  <div className="text-3xl font-bold text-primary">
                    {riskScores.metabolic_risk || '--'}
                  </div>
                  <Badge variant="outline">Score</Badge>
                </div>

                <div className="border rounded-lg p-4 space-y-2 text-center">
                  <h4 className="text-sm font-medium text-muted-foreground">Overall Health</h4>
                  <div className="text-3xl font-bold text-primary">
                    {riskScores.overall || '--'}
                  </div>
                  <Badge variant="outline">Score</Badge>
                </div>
              </div>

              {/* ML Model Integration Info */}
              <div className="p-4 bg-blue-50 border border-blue-200 rounded-lg">
                <h4 className="font-medium text-blue-900 mb-2 flex items-center gap-2">
                  <CheckCircle className="h-4 w-4" />
                  ML Model Analysis Complete
                </h4>
                <p className="text-sm text-blue-800 mb-2">
                  This scan data has been integrated into cardiovascular health intelligence models for:
                </p>
                <ul className="text-sm text-blue-800 space-y-1">
                  <li>• Real-time CVD risk stratification</li>
                  <li>• Metabolic syndrome prediction</li>
                  <li>• Disease progression modeling</li>
                  <li>• Personalized health recommendations</li>
                </ul>
              </div>

              {/* Scan timestamp */}
              <div className="text-xs text-muted-foreground text-center">
                Last scan: {new Date(latestReading.scan_date).toLocaleString()}
              </div>
            </CardContent>
          </Card>
        </>
      )}
    </div>
  );
};
