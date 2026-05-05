import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { 
  Droplets, 
  Play, 
  AlertTriangle,
  CheckCircle,
  TrendingUp,
  TrendingDown,
  Camera
} from 'lucide-react';

interface BiomarkerReading {
  hemoglobin: { value: number; unit: string; status: 'normal' | 'low' | 'high'; trend: 'up' | 'down' | 'stable' };
  hba1c: { value: number; unit: string; status: 'normal' | 'elevated' | 'high'; trend: 'up' | 'down' | 'stable' };
  cholesterol: { value: number; unit: string; status: 'normal' | 'borderline' | 'high'; trend: 'up' | 'down' | 'stable' };
  triglycerides: { value: number; unit: string; status: 'normal' | 'borderline' | 'high'; trend: 'up' | 'down' | 'stable' };
  confidence: number;
}

export const BiomarkersPanel: React.FC = () => {
  const [isScanning, setIsScanning] = useState(false);
  const [biomarkerData, setBiomarkerData] = useState<BiomarkerReading | null>(null);

  const startScan = async () => {
    setIsScanning(true);
    
    // Simulate biomarker scanning
    await new Promise(resolve => setTimeout(resolve, 4000));
    
    setBiomarkerData({
      hemoglobin: { value: 13.2, unit: 'g/dL', status: 'normal', trend: 'stable' },
      hba1c: { value: 7.2, unit: '%', status: 'elevated', trend: 'up' },
      cholesterol: { value: 195, unit: 'mg/dL', status: 'borderline', trend: 'down' },
      triglycerides: { value: 150, unit: 'mg/dL', status: 'normal', trend: 'stable' },
      confidence: 92
    });
    
    setIsScanning(false);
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

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'normal':
        return <CheckCircle className="h-3 w-3" />;
      case 'low':
      case 'borderline':
      case 'elevated':
      case 'high':
        return <AlertTriangle className="h-3 w-3" />;
      default:
        return <CheckCircle className="h-3 w-3" />;
    }
  };

  const getTrendIcon = (trend: string) => {
    switch (trend) {
      case 'up':
        return <TrendingUp className="h-3 w-3 text-red-500" />;
      case 'down':
        return <TrendingDown className="h-3 w-3 text-green-500" />;
      default:
        return <div className="h-3 w-3 rounded-full bg-blue-500" />;
    }
  };

  return (
    <div className="space-y-6">
      {/* Scanning Control */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Droplets className="h-5 w-5 text-united-navy dark:text-united-gold" />
            AI Biomarker Analysis
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="text-center space-y-4">
            {!isScanning ? (
              <Button onClick={startScan} className="flex items-center gap-2">
                <Camera className="h-4 w-4" />
                Start Biomarker Scan
              </Button>
            ) : (
              <div className="space-y-4">
                <div className="animate-pulse">
                  <Droplets className="h-12 w-12 text-united-navy dark:text-united-gold mx-auto" />
                </div>
                <p className="text-sm text-muted-foreground">
                  Analyzing biomarkers from camera feed...
                </p>
                <Progress value={75} className="w-full" />
              </div>
            )}
          </div>

          <div className="text-xs text-muted-foreground text-center">
            Position your finger over the camera lens with flash enabled for optimal results
          </div>
        </CardContent>
      </Card>

      {/* Biomarker Results */}
      {biomarkerData && (
        <>
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center justify-between">
                <span className="flex items-center gap-2">
                  <CheckCircle className="h-5 w-5 text-green-500" />
                  Biomarker Results
                </span>
                <Badge variant="outline">
                  {biomarkerData.confidence}% Confidence
                </Badge>
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {/* Hemoglobin */}
              <div className="border rounded-lg p-4 space-y-2">
                <div className="flex items-center justify-between">
                  <h4 className="font-medium">Hemoglobin (Hb)</h4>
                  <div className="flex items-center gap-2">
                    {getTrendIcon(biomarkerData.hemoglobin.trend)}
                    <Badge 
                      variant="outline" 
                      className={`${getStatusColor(biomarkerData.hemoglobin.status)} flex items-center gap-1`}
                    >
                      {getStatusIcon(biomarkerData.hemoglobin.status)}
                      {biomarkerData.hemoglobin.status}
                    </Badge>
                  </div>
                </div>
                <div className="text-2xl font-bold">
                  {biomarkerData.hemoglobin.value} {biomarkerData.hemoglobin.unit}
                </div>
                <div className="text-sm text-muted-foreground">
                  Normal range: 12.0-15.5 g/dL (women), 13.5-17.5 g/dL (men)
                </div>
              </div>

              {/* HbA1c */}
              <div className="border rounded-lg p-4 space-y-2">
                <div className="flex items-center justify-between">
                  <h4 className="font-medium">HbA1c (Diabetes Marker)</h4>
                  <div className="flex items-center gap-2">
                    {getTrendIcon(biomarkerData.hba1c.trend)}
                    <Badge 
                      variant="outline" 
                      className={`${getStatusColor(biomarkerData.hba1c.status)} flex items-center gap-1`}
                    >
                      {getStatusIcon(biomarkerData.hba1c.status)}
                      {biomarkerData.hba1c.status}
                    </Badge>
                  </div>
                </div>
                <div className="text-2xl font-bold">
                  {biomarkerData.hba1c.value}{biomarkerData.hba1c.unit}
                </div>
                <div className="text-sm text-muted-foreground">
                  Normal: &lt;5.7%, Prediabetes: 5.7-6.4%, Diabetes: ≥6.5%
                </div>
                {biomarkerData.hba1c.status === 'elevated' && (
                  <div className="p-2 bg-yellow-50 border border-yellow-200 rounded text-xs text-yellow-800">
                    Slightly elevated - consider lifestyle modifications and follow-up
                  </div>
                )}
              </div>

              {/* Cholesterol */}
              <div className="border rounded-lg p-4 space-y-2">
                <div className="flex items-center justify-between">
                  <h4 className="font-medium">Total Cholesterol</h4>
                  <div className="flex items-center gap-2">
                    {getTrendIcon(biomarkerData.cholesterol.trend)}
                    <Badge 
                      variant="outline" 
                      className={`${getStatusColor(biomarkerData.cholesterol.status)} flex items-center gap-1`}
                    >
                      {getStatusIcon(biomarkerData.cholesterol.status)}
                      {biomarkerData.cholesterol.status}
                    </Badge>
                  </div>
                </div>
                <div className="text-2xl font-bold">
                  {biomarkerData.cholesterol.value} {biomarkerData.cholesterol.unit}
                </div>
                <div className="text-sm text-muted-foreground">
                  Desirable: &lt;200 mg/dL, Borderline: 200-239 mg/dL, High: ≥240 mg/dL
                </div>
              </div>

              {/* Triglycerides */}
              <div className="border rounded-lg p-4 space-y-2">
                <div className="flex items-center justify-between">
                  <h4 className="font-medium">Triglycerides</h4>
                  <div className="flex items-center gap-2">
                    {getTrendIcon(biomarkerData.triglycerides.trend)}
                    <Badge 
                      variant="outline" 
                      className={`${getStatusColor(biomarkerData.triglycerides.status)} flex items-center gap-1`}
                    >
                      {getStatusIcon(biomarkerData.triglycerides.status)}
                      {biomarkerData.triglycerides.status}
                    </Badge>
                  </div>
                </div>
                <div className="text-2xl font-bold">
                  {biomarkerData.triglycerides.value} {biomarkerData.triglycerides.unit}
                </div>
                <div className="text-sm text-muted-foreground">
                  Normal: &lt;150 mg/dL, Borderline: 150-199 mg/dL, High: ≥200 mg/dL
                </div>
              </div>
            </CardContent>
          </Card>

          {/* CV Risk Integration */}
          <Card>
            <CardHeader>
              <CardTitle>Cardiovascular Risk Integration</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="p-4 bg-blue-50 border border-blue-200 rounded-lg">
                <h4 className="font-medium text-blue-900 mb-2">Biomarker Impact on CV Health</h4>
                <ul className="text-sm text-blue-800 space-y-1">
                  <li>• Slightly elevated HbA1c increases cardiovascular risk</li>
                  <li>• Borderline cholesterol warrants lifestyle modifications</li>
                  <li>• Normal hemoglobin supports good cardiovascular health</li>
                  <li>• Normal triglycerides reduce metabolic risk factors</li>
                </ul>
              </div>
            </CardContent>
          </Card>
        </>
      )}
    </div>
  );
};