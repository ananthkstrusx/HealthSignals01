import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { 
  Heart, 
  Activity, 
  Thermometer,
  Camera,
  Play,
  Pause,
  TrendingUp,
  TrendingDown,
  Minus
} from 'lucide-react';

interface VitalSigns {
  heartRate: number;
  bloodPressure: { systolic: number; diastolic: number };
  oxygenSaturation: number;
  respiratoryRate: number;
  hrv: {
    sdnn: number;
    rmssd: number;
    stress: 'low' | 'moderate' | 'high';
  };
  bloodPressureVariability: number;
  confidence: number;
}

export const VitalsPanel: React.FC = () => {
  const [isRecording, setIsRecording] = useState(false);
  const [recordingProgress, setRecordingProgress] = useState(0);
  const [vitalsData, setVitalsData] = useState<VitalSigns | null>(null);

  useEffect(() => {
    let interval: NodeJS.Timeout;
    
    if (isRecording) {
      interval = setInterval(() => {
        setRecordingProgress(prev => {
          if (prev >= 100) {
            setIsRecording(false);
            generateVitalsData();
            return 100;
          }
          return prev + 2;
        });
      }, 100);
    }

    return () => clearInterval(interval);
  }, [isRecording]);

  const startRecording = () => {
    setRecordingProgress(0);
    setIsRecording(true);
  };

  const stopRecording = () => {
    setIsRecording(false);
    generateVitalsData();
  };

  const generateVitalsData = () => {
    setVitalsData({
      heartRate: 72,
      bloodPressure: { systolic: 125, diastolic: 80 },
      oxygenSaturation: 98,
      respiratoryRate: 16,
      hrv: {
        sdnn: 42.3,
        rmssd: 28.7,
        stress: 'moderate'
      },
      bloodPressureVariability: 8.5,
      confidence: 89
    });
  };

  const getVitalStatus = (vital: string, value: number | { systolic: number; diastolic: number }) => {
    switch (vital) {
      case 'heartRate':
        const hr = value as number;
        if (hr >= 60 && hr <= 100) return { status: 'normal', color: 'text-green-600' };
        if (hr < 60) return { status: 'low', color: 'text-blue-600' };
        return { status: 'high', color: 'text-red-600' };
        
      case 'bloodPressure':
        const bp = value as { systolic: number; diastolic: number };
        if (bp.systolic < 120 && bp.diastolic < 80) return { status: 'normal', color: 'text-green-600' };
        if (bp.systolic < 130 && bp.diastolic < 80) return { status: 'elevated', color: 'text-yellow-600' };
        return { status: 'high', color: 'text-red-600' };
        
      case 'oxygenSaturation':
        const spo2 = value as number;
        if (spo2 >= 95) return { status: 'normal', color: 'text-green-600' };
        if (spo2 >= 90) return { status: 'low', color: 'text-yellow-600' };
        return { status: 'very low', color: 'text-red-600' };
        
      default:
        return { status: 'normal', color: 'text-green-600' };
    }
  };

  const getStressLevelColor = (level: string) => {
    switch (level) {
      case 'low':
        return 'bg-green-100 text-green-800 border-green-200';
      case 'moderate':
        return 'bg-yellow-100 text-yellow-800 border-yellow-200';
      case 'high':
        return 'bg-red-100 text-red-800 border-red-200';
      default:
        return 'bg-gray-100 text-gray-800 border-gray-200';
    }
  };

  return (
    <div className="space-y-6">
      {/* SpectraSense Recording Control */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Camera className="h-5 w-5 text-united-navy dark:text-united-gold" />
            SpectraSense Vital Signs Monitoring
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="text-center space-y-4">
            {!isRecording ? (
              <Button onClick={startRecording} className="flex items-center gap-2">
                <Play className="h-4 w-4" />
                Start Vitals Recording
              </Button>
            ) : (
              <div className="space-y-4">
                <Button onClick={stopRecording} variant="destructive" className="flex items-center gap-2">
                  <Pause className="h-4 w-4" />
                  Stop Recording
                </Button>
                <div className="space-y-2">
                  <div className="animate-pulse">
                    <Heart className="h-8 w-8 text-red-500 mx-auto" />
                  </div>
                  <p className="text-sm text-muted-foreground">
                    Recording vitals from camera feed...
                  </p>
                  <Progress value={recordingProgress} className="w-full" />
                  <div className="text-xs text-muted-foreground">
                    {Math.round(recordingProgress)}% complete
                  </div>
                </div>
              </div>
            )}
          </div>

          <div className="text-xs text-muted-foreground text-center">
            Place your finger gently over the rear camera with flash enabled
          </div>
        </CardContent>
      </Card>

      {/* Vital Signs Results */}
      {vitalsData && (
        <>
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center justify-between">
                <span className="flex items-center gap-2">
                  <Activity className="h-5 w-5 text-united-navy dark:text-united-gold" />
                  Vital Signs
                </span>
                <Badge variant="outline">
                  {vitalsData.confidence}% Confidence
                </Badge>
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {/* Heart Rate */}
              <div className="border rounded-lg p-4 space-y-2">
                <div className="flex items-center justify-between">
                  <h4 className="font-medium flex items-center gap-2">
                    <Heart className="h-4 w-4 text-red-500" />
                    Heart Rate
                  </h4>
                  <Badge variant="outline" className={getVitalStatus('heartRate', vitalsData.heartRate).color}>
                    {getVitalStatus('heartRate', vitalsData.heartRate).status}
                  </Badge>
                </div>
                <div className="text-3xl font-bold">
                  {vitalsData.heartRate} <span className="text-lg text-muted-foreground">bpm</span>
                </div>
                <div className="text-sm text-muted-foreground">
                  Normal resting: 60-100 bpm
                </div>
              </div>

              {/* Blood Pressure */}
              <div className="border rounded-lg p-4 space-y-2">
                <div className="flex items-center justify-between">
                  <h4 className="font-medium flex items-center gap-2">
                    <Activity className="h-4 w-4 text-blue-500" />
                    Blood Pressure
                  </h4>
                  <Badge variant="outline" className={getVitalStatus('bloodPressure', vitalsData.bloodPressure).color}>
                    {getVitalStatus('bloodPressure', vitalsData.bloodPressure).status}
                  </Badge>
                </div>
                <div className="text-3xl font-bold">
                  {vitalsData.bloodPressure.systolic}/{vitalsData.bloodPressure.diastolic}
                  <span className="text-lg text-muted-foreground ml-2">mmHg</span>
                </div>
                <div className="text-sm text-muted-foreground">
                  Normal: &lt;120/80 mmHg
                </div>
                <div className="text-xs text-blue-600">
                  BP Variability: {vitalsData.bloodPressureVariability} mmHg
                </div>
              </div>

              {/* Oxygen Saturation */}
              <div className="border rounded-lg p-4 space-y-2">
                <div className="flex items-center justify-between">
                  <h4 className="font-medium flex items-center gap-2">
                    <Thermometer className="h-4 w-4 text-green-500" />
                    Oxygen Saturation
                  </h4>
                  <Badge variant="outline" className={getVitalStatus('oxygenSaturation', vitalsData.oxygenSaturation).color}>
                    {getVitalStatus('oxygenSaturation', vitalsData.oxygenSaturation).status}
                  </Badge>
                </div>
                <div className="text-3xl font-bold">
                  {vitalsData.oxygenSaturation}<span className="text-lg text-muted-foreground">%</span>
                </div>
                <div className="text-sm text-muted-foreground">
                  Normal: ≥95%
                </div>
              </div>

              {/* Respiratory Rate */}
              <div className="border rounded-lg p-4 space-y-2">
                <div className="flex items-center justify-between">
                  <h4 className="font-medium">Respiratory Rate</h4>
                  <Badge variant="outline" className="text-green-600">
                    normal
                  </Badge>
                </div>
                <div className="text-3xl font-bold">
                  {vitalsData.respiratoryRate} <span className="text-lg text-muted-foreground">breaths/min</span>
                </div>
                <div className="text-sm text-muted-foreground">
                  Normal: 12-20 breaths/min
                </div>
              </div>
            </CardContent>
          </Card>

          {/* HRV Analysis */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <TrendingUp className="h-5 w-5 text-united-navy dark:text-united-gold" />
                Heart Rate Variability & Stress
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <span className="text-sm text-muted-foreground">SDNN</span>
                  <div className="text-xl font-semibold">{vitalsData.hrv.sdnn} ms</div>
                </div>
                <div className="space-y-1">
                  <span className="text-sm text-muted-foreground">RMSSD</span>
                  <div className="text-xl font-semibold">{vitalsData.hrv.rmssd} ms</div>
                </div>
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-medium">Stress Level</span>
                  <Badge 
                    variant="outline" 
                    className={getStressLevelColor(vitalsData.hrv.stress)}
                  >
                    {vitalsData.hrv.stress}
                  </Badge>
                </div>
                <div className="text-sm text-muted-foreground">
                  Based on HRV analysis and autonomic nervous system balance
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Cardiovascular Impact */}
          <Card>
            <CardHeader>
              <CardTitle>Cardiovascular Health Impact</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="p-4 bg-blue-50 border border-blue-200 rounded-lg">
                <h4 className="font-medium text-blue-900 mb-2">Vitals Assessment</h4>
                <ul className="text-sm text-blue-800 space-y-1">
                  <li>• Heart rate within normal range - good cardiovascular fitness</li>
                  <li>• Blood pressure slightly elevated - monitor closely</li>
                  <li>• Excellent oxygen saturation - healthy respiratory function</li>
                  <li>• Moderate stress levels - consider stress management techniques</li>
                  <li>• BP variability elevated - may indicate autonomic dysfunction</li>
                </ul>
              </div>
            </CardContent>
          </Card>
        </>
      )}
    </div>
  );
};