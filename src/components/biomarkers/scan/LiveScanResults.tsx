
import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Activity, Heart, Droplets, AlertTriangle, TrendingUp } from 'lucide-react';
import { LiveODWaveform } from './LiveODWaveform';

interface LiveScanResultsProps {
  currentVitals: {
    heartRate: number;
    bloodPressure: { systolic: number; diastolic: number };
    respirationRate: number;
    spO2: number;
    temperature: number;
    hrv: number;
  };
  currentBiomarkers: {
    hemoglobin: number;
    hematocrit: number;
    bloodGlucose: number;
    totalCholesterol: number;
    hbA1c?: number;
    bilirubin?: number;
    hydration?: number;
  };
  currentRiskScores: {
    cardiac: number;
    cardiovascular: number;
    diabetes: number;
    metabolic: number;
    overall: number;
  };
  scanDuration: number;
  confidenceScore: number;
  isScanning: boolean;
  liveOds: { R: number[]; G: number[]; B: number[]; Y: number[] } | null;
}

const getRiskColor = (score: number) => {
  if (score <= 25) return 'text-green-600 bg-green-50';
  if (score <= 50) return 'text-yellow-600 bg-yellow-50';
  if (score <= 75) return 'text-orange-600 bg-orange-50';
  return 'text-red-600 bg-red-50';
};

const getRiskLevel = (score: number) => {
  if (score <= 25) return 'Low';
  if (score <= 50) return 'Moderate';
  if (score <= 75) return 'High';
  return 'Critical';
};

export const LiveScanResults: React.FC<LiveScanResultsProps> = ({
  currentVitals,
  currentBiomarkers,
  currentRiskScores,
  scanDuration,
  confidenceScore,
  isScanning,
  liveOds
}) => {
  return (
    <div className="space-y-6 w-full">
      {/* Status Header */}
      <div className="bg-gradient-to-r from-blue-50 to-indigo-50 rounded-lg p-4 border border-blue-200">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Activity className="h-6 w-6 text-blue-600" />
            <div>
              <h3 className="text-lg font-semibold text-blue-900">
                {isScanning ? 'Live Scan in Progress' : 'Scan Complete'}
              </h3>
              <p className="text-sm text-blue-700">
                Duration: {scanDuration}s | Confidence: {confidenceScore}%
              </p>
            </div>
          </div>
          <Badge variant={isScanning ? "default" : "secondary"} className="text-sm px-3 py-1">
            {isScanning ? 'SCANNING' : 'COMPLETE'}
          </Badge>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Vitals Section */}
        <Card className="border-red-200 bg-red-50/30">
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2 text-red-800">
              <Heart className="h-5 w-5" />
              Vitals
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              <div className="grid grid-cols-2 gap-4 text-sm">
                <div className="bg-white p-2 rounded border">
                  <div className="font-medium text-gray-600">Heart Rate</div>
                  <div className="text-lg font-bold text-red-600">{currentVitals.heartRate} bpm</div>
                </div>
                <div className="bg-white p-2 rounded border">
                  <div className="font-medium text-gray-600">SpO₂</div>
                  <div className="text-lg font-bold text-red-600">{currentVitals.spO2}%</div>
                </div>
                <div className="bg-white p-2 rounded border">
                  <div className="font-medium text-gray-600">Blood Pressure</div>
                  <div className="text-lg font-bold text-red-600">
                    {currentVitals.bloodPressure.systolic}/{currentVitals.bloodPressure.diastolic}
                  </div>
                </div>
                <div className="bg-white p-2 rounded border">
                  <div className="font-medium text-gray-600">Respiration</div>
                  <div className="text-lg font-bold text-red-600">{currentVitals.respirationRate} rpm</div>
                </div>
                <div className="bg-white p-2 rounded border">
                  <div className="font-medium text-gray-600">Temperature</div>
                  <div className="text-lg font-bold text-red-600">{currentVitals.temperature}°F</div>
                </div>
                <div className="bg-white p-2 rounded border">
                  <div className="font-medium text-gray-600">HRV</div>
                  <div className="text-lg font-bold text-red-600">{currentVitals.hrv} ms</div>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Biomarkers Section */}
        <Card className="border-green-200 bg-green-50/30">
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2 text-green-800">
              <Droplets className="h-5 w-5" />
              Biomarkers
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              <div className="grid grid-cols-2 gap-4 text-sm">
                <div className="bg-white p-2 rounded border">
                  <div className="font-medium text-gray-600">Hemoglobin</div>
                  <div className="text-lg font-bold text-green-600">{currentBiomarkers.hemoglobin} g/dL</div>
                </div>
                <div className="bg-white p-2 rounded border">
                  <div className="font-medium text-gray-600">Hematocrit (HCT)</div>
                  <div className="text-lg font-bold text-green-600">{currentBiomarkers.hematocrit.toFixed(1)}%</div>
                  <div className="text-xs text-orange-600 mt-1">Under Research</div>
                </div>
                <div className="bg-white p-2 rounded border">
                  <div className="font-medium text-gray-600">Blood Glucose</div>
                  <div className="text-lg font-bold text-green-600">{currentBiomarkers.bloodGlucose} mg/dL</div>
                </div>
                <div className="bg-white p-2 rounded border">
                  <div className="font-medium text-gray-600">Total Cholesterol</div>
                  <div className="text-lg font-bold text-green-600">{currentBiomarkers.totalCholesterol} mg/dL</div>
                </div>
                {currentBiomarkers.hbA1c && (
                  <div className="bg-white p-2 rounded border">
                    <div className="font-medium text-gray-600">HbA1c</div>
                    <div className="text-lg font-bold text-green-600">{currentBiomarkers.hbA1c}%</div>
                  </div>
                )}
                {currentBiomarkers.bilirubin && (
                  <div className="bg-white p-2 rounded border">
                    <div className="font-medium text-gray-600">Bilirubin</div>
                    <div className="text-lg font-bold text-green-600">{currentBiomarkers.bilirubin} mg/dL</div>
                  </div>
                )}
                {currentBiomarkers.hydration && (
                  <div className="bg-white p-2 rounded border">
                    <div className="font-medium text-gray-600">Hydration</div>
                    <div className="text-lg font-bold text-green-600">{currentBiomarkers.hydration}%</div>
                  </div>
                )}
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Risk Scores Section */}
        <Card className="border-orange-200 bg-orange-50/30">
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2 text-orange-800">
              <AlertTriangle className="h-5 w-5" />
              Risk Scores
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              <div className="grid grid-cols-1 gap-3 text-sm">
                {Object.entries(currentRiskScores).map(([key, value]) => (
                  <div key={key} className="bg-white p-2 rounded border flex justify-between items-center">
                    <div className="font-medium text-gray-600 capitalize">
                      {key.replace(/([A-Z])/g, ' $1').replace(/^./, str => str.toUpperCase())}
                    </div>
                    <div className="flex items-center gap-2">
                      <div className="text-lg font-bold text-orange-600">{value}%</div>
                      <Badge 
                        variant="outline" 
                        className={`text-xs px-2 py-1 ${getRiskColor(value)}`}
                      >
                        {getRiskLevel(value)}
                      </Badge>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* OD Signals Waveforms */}
      <Card className="border-blue-200 bg-blue-50/30">
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center gap-2 text-blue-800">
            <TrendingUp className="h-5 w-5" />
            OD Signal Waveforms
          </CardTitle>
        </CardHeader>
        <CardContent>
          <LiveODWaveform liveOds={liveOds} />
        </CardContent>
      </Card>
    </div>
  );
};
