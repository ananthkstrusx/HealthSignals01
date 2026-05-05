
import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import type { ScanData } from './hooks/types';

interface ScanResultsProps {
  scanData: ScanData;
}

export const ScanResults: React.FC<ScanResultsProps> = ({ scanData }) => {
  if (!scanData) return null;

  const formatValue = (value: number): string => {
    return value.toFixed(2);
  };

  return (
    <div className="mt-6 space-y-4">
      {/* Confidence Score */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center justify-between">
            Scan Confidence
            <Badge variant={scanData.confidence >= 90 ? "default" : "secondary"}>
              {formatValue(scanData.confidence)}%
            </Badge>
          </CardTitle>
        </CardHeader>
      </Card>

      {/* OD Values */}
      <Card>
        <CardHeader>
          <CardTitle>Optical Density Values</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="text-center">
              <div className="text-red-500 font-bold text-lg">R</div>
              <div className="text-sm">{scanData.odValues.R.length} samples</div>
              <div className="text-xs text-muted-foreground">
                Avg: {formatValue(scanData.odValues.R.reduce((a, b) => a + b, 0) / scanData.odValues.R.length)}
              </div>
            </div>
            <div className="text-center">
              <div className="text-green-500 font-bold text-lg">G</div>
              <div className="text-sm">{scanData.odValues.G.length} samples</div>
              <div className="text-xs text-muted-foreground">
                Avg: {formatValue(scanData.odValues.G.reduce((a, b) => a + b, 0) / scanData.odValues.G.length)}
              </div>
            </div>
            <div className="text-center">
              <div className="text-blue-500 font-bold text-lg">B</div>
              <div className="text-sm">{scanData.odValues.B.length} samples</div>
              <div className="text-xs text-muted-foreground">
                Avg: {formatValue(scanData.odValues.B.reduce((a, b) => a + b, 0) / scanData.odValues.B.length)}
              </div>
            </div>
            <div className="text-center">
              <div className="text-yellow-500 font-bold text-lg">Y</div>
              <div className="text-sm">{scanData.odValues.Y.length} samples</div>
              <div className="text-xs text-muted-foreground">
                Avg: {formatValue(scanData.odValues.Y.reduce((a, b) => a + b, 0) / scanData.odValues.Y.length)}
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Vital Signs */}
      <Card>
        <CardHeader>
          <CardTitle>Vital Signs</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
            <div>
              <div className="font-medium">Heart Rate</div>
              <div className="text-lg">{formatValue(scanData.vitals.heartRate)} bpm</div>
            </div>
            <div>
              <div className="font-medium">Blood Pressure</div>
              <div className="text-lg">{formatValue(scanData.vitals.bloodPressure.systolic)}/{formatValue(scanData.vitals.bloodPressure.diastolic)}</div>
            </div>
            <div>
              <div className="font-medium">Respiratory Rate</div>
              <div className="text-lg">{formatValue(scanData.vitals.respiratoryRate)} /min</div>
            </div>
            <div>
              <div className="font-medium">O2 Saturation</div>
              <div className="text-lg">{formatValue(scanData.vitals.oxygenSaturation)}%</div>
            </div>
            <div>
              <div className="font-medium">Temperature</div>
              <div className="text-lg">{formatValue(scanData.vitals.temperature)}°F</div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Biomarkers */}
      <Card>
        <CardHeader>
          <CardTitle>Biomarkers</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
            <div>
              <div className="font-medium">Hemoglobin</div>
              <div className="text-lg">{formatValue(scanData.biomarkers.hemoglobin)} g/dL</div>
            </div>
            <div>
              <div className="font-medium">Stress Level</div>
              <div className="text-lg">{formatValue(scanData.biomarkers.stress)}%</div>
            </div>
            <div>
              <div className="font-medium">Hydration</div>
              <div className="text-lg">{formatValue(scanData.biomarkers.hydration)}%</div>
            </div>
            <div>
              <div className="font-medium">Fatigue</div>
              <div className="text-lg">{formatValue(scanData.biomarkers.fatigue)}%</div>
            </div>
            <div>
              <div className="font-medium">Inflammation</div>
              <div className="text-lg">{formatValue(scanData.biomarkers.inflammation)} mg/L</div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Advanced Biomarkers - Advanced Panel */}
      <Card>
        <CardHeader>
          <CardTitle>Advanced Biomarkers</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
            <div>
              <div className="font-medium">HbA1c</div>
              <div className="text-lg">{scanData.biomarkers.hbA1c ? formatValue(scanData.biomarkers.hbA1c) : 'N/A'}%</div>
              <div className="text-xs text-muted-foreground">Diabetes indicator</div>
            </div>
            <div>
              <div className="font-medium">Total Cholesterol</div>
              <div className="text-lg">{scanData.biomarkers.totalCholesterol ? formatValue(scanData.biomarkers.totalCholesterol) : 'N/A'} mg/dL</div>
              <div className="text-xs text-muted-foreground">Cardiovascular risk</div>
            </div>
            <div>
              <div className="font-medium">Blood Glucose</div>
              <div className="text-lg">{scanData.biomarkers.bloodGlucose ? formatValue(scanData.biomarkers.bloodGlucose) : 'N/A'} mg/dL</div>
              <div className="text-xs text-muted-foreground">Metabolic health</div>
            </div>
            <div>
              <div className="font-medium">Bilirubin</div>
              <div className="text-lg">{scanData.biomarkers.bilirubin ? formatValue(scanData.biomarkers.bilirubin) : 'N/A'} mg/dL</div>
              <div className="text-xs text-muted-foreground">Liver function</div>
            </div>
            <div>
              <div className="font-medium">HRV (RMSSD)</div>
              <div className="text-lg">{scanData.biomarkers.hrv ? formatValue(scanData.biomarkers.hrv) : 'N/A'} ms</div>
              <div className="text-xs text-muted-foreground">Heart rate variability</div>
            </div>
            <div>
              <div className="font-medium">Cardiac Risk</div>
              <div className="text-lg">{scanData.biomarkers.cardiacRisk || 'Low'}</div>
              <div className="text-xs text-muted-foreground">Overall assessment</div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Wellness Summary */}
      <Card>
        <CardHeader>
          <CardTitle>Wellness Summary</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            <div className="flex justify-between items-center">
              <span className="font-medium">Overall Wellness Score</span>
              <Badge variant={scanData.biomarkers.stress < 30 ? "default" : scanData.biomarkers.stress < 60 ? "secondary" : "destructive"}>
                {formatValue(Math.max(0, 100 - scanData.biomarkers.stress))}%
              </Badge>
            </div>
            <div className="flex justify-between items-center">
              <span className="font-medium">Cardiovascular Health</span>
              <Badge variant={scanData.vitals.heartRate >= 60 && scanData.vitals.heartRate <= 100 ? "default" : "secondary"}>
                {scanData.vitals.heartRate >= 60 && scanData.vitals.heartRate <= 100 ? "Normal" : "Monitor"}
              </Badge>
            </div>
            <div className="flex justify-between items-center">
              <span className="font-medium">Metabolic Health</span>
              <Badge variant={scanData.biomarkers.inflammation < 5 ? "default" : "secondary"}>
                {scanData.biomarkers.inflammation < 5 ? "Good" : "Elevated"}
              </Badge>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};
