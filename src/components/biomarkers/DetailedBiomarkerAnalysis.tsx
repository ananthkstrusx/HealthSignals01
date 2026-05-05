
import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Progress } from '@/components/ui/progress';
import { Clock, AlertTriangle, CheckCircle, Info, Heart, Activity, Thermometer, Droplets } from 'lucide-react';
import type { BiomarkerReading } from '@/hooks/biomarkers/types';
import { TimeContextBanner } from './TimeContextBanner';
import {
  interpretHeartRate,
  interpretBloodPressure,
  interpretBloodOxygen,
  interpretRespiratoryRate,
  interpretHemoglobin,
  interpretHbA1c,
  interpretTotalCholesterol,
  interpretBloodGlucose
} from '@/utils/vitalInterpretation';

interface DetailedBiomarkerAnalysisProps {
  reading: BiomarkerReading;
}

interface BiomarkerAnalysis {
  name: string;
  value: number | string;
  unit: string;
  normalRange: string;
  status: 'normal' | 'low' | 'high' | 'elevated' | 'critical' | 'unknown';
  interpretation: string;
  recommendation: string;
  icon: React.ReactNode;
  category: 'vital' | 'biomarker';
}

export const DetailedBiomarkerAnalysis: React.FC<DetailedBiomarkerAnalysisProps> = ({ reading }) => {
  const formatTimestamp = (dateString: string): string => {
    try {
      const date = new Date(dateString);
      return date.toLocaleString('en-US', {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
      });
    } catch (error) {
      return 'Invalid date';
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'normal': return 'text-green-600 bg-green-50 border-green-200';
      case 'low': case 'elevated': return 'text-yellow-600 bg-yellow-50 border-yellow-200';
      case 'high': return 'text-orange-600 bg-orange-50 border-orange-200';
      case 'critical': return 'text-red-600 bg-red-50 border-red-200';
      default: return 'text-gray-600 bg-gray-50 border-gray-200';
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'normal': return <CheckCircle className="h-4 w-4 text-green-600" />;
      case 'critical': return <AlertTriangle className="h-4 w-4 text-red-600" />;
      case 'high': case 'low': case 'elevated': return <AlertTriangle className="h-4 w-4 text-yellow-600" />;
      default: return <Info className="h-4 w-4 text-gray-600" />;
    }
  };

  const analyzeVitals = (): BiomarkerAnalysis[] => {
    const analyses: BiomarkerAnalysis[] = [];

    // Heart Rate Analysis
    if (reading.vitals?.heart_rate) {
      const hrInterpretation = interpretHeartRate(reading.vitals.heart_rate);
      analyses.push({
        name: 'Heart Rate',
        value: reading.vitals.heart_rate,
        unit: 'bpm',
        normalRange: '60-100',
        status: hrInterpretation.status as any,
        interpretation: hrInterpretation.message,
        recommendation: reading.vitals.heart_rate < 60 
          ? 'Consider consulting a healthcare provider. Bradycardia may indicate athletic conditioning or underlying cardiac issues.'
          : reading.vitals.heart_rate > 100 
          ? 'Monitor stress levels, caffeine intake, and physical activity. Consult healthcare provider if persistently elevated.'
          : 'Maintain current lifestyle and regular exercise routine.',
        icon: <Heart className="h-4 w-4" />,
        category: 'vital'
      });
    }

    // Blood Pressure Analysis
    if (reading.vitals?.systolic_bp && reading.vitals?.diastolic_bp) {
      const bpInterpretation = interpretBloodPressure(reading.vitals.systolic_bp, reading.vitals.diastolic_bp);
      analyses.push({
        name: 'Blood Pressure',
        value: `${reading.vitals.systolic_bp}/${reading.vitals.diastolic_bp}`,
        unit: 'mmHg',
        normalRange: '<120/80',
        status: bpInterpretation.status as any,
        interpretation: bpInterpretation.message,
        recommendation: bpInterpretation.status === 'high' || bpInterpretation.status === 'critical'
          ? 'Immediate medical attention recommended. Monitor sodium intake, maintain healthy weight, exercise regularly, and manage stress.'
          : bpInterpretation.status === 'elevated'
          ? 'Lifestyle modifications recommended: reduce sodium, increase physical activity, maintain healthy weight.'
          : 'Continue healthy lifestyle habits to maintain optimal blood pressure.',
        icon: <Activity className="h-4 w-4" />,
        category: 'vital'
      });
    }

    // Temperature Analysis
    if (reading.vitals?.temperature) {
      const temp = reading.vitals.temperature;
      const tempStatus = temp < 97 ? 'low' : temp > 99.5 ? 'high' : temp > 100.4 ? 'critical' : 'normal';
      analyses.push({
        name: 'Body Temperature',
        value: temp.toFixed(1),
        unit: '°F',
        normalRange: '97.0-99.5',
        status: tempStatus as any,
        interpretation: tempStatus === 'normal' ? 'Normal' : tempStatus === 'low' ? 'Below Normal' : tempStatus === 'high' ? 'Elevated' : 'Fever',
        recommendation: tempStatus === 'critical' 
          ? 'Seek immediate medical attention for fever management.'
          : tempStatus === 'high'
          ? 'Monitor closely, ensure adequate hydration, rest. Consult healthcare provider if persists.'
          : tempStatus === 'low'
          ? 'Ensure warm environment, monitor for hypothermia symptoms.'
          : 'Temperature within normal range.',
        icon: <Thermometer className="h-4 w-4" />,
        category: 'vital'
      });
    }

    // Oxygen Saturation Analysis
    if (reading.vitals?.oxygen_saturation) {
      const o2Interpretation = interpretBloodOxygen(reading.vitals.oxygen_saturation);
      analyses.push({
        name: 'Oxygen Saturation',
        value: reading.vitals.oxygen_saturation,
        unit: '%',
        normalRange: '95-100',
        status: o2Interpretation.status as any,
        interpretation: o2Interpretation.message,
        recommendation: reading.vitals.oxygen_saturation < 90
          ? 'Seek immediate medical attention. This indicates severe hypoxemia.'
          : reading.vitals.oxygen_saturation < 95
          ? 'Monitor closely, consider supplemental oxygen, consult healthcare provider immediately.'
          : 'Oxygen levels are adequate. Continue normal activities.',
        icon: <Droplets className="h-4 w-4" />,
        category: 'vital'
      });
    }

    // Respiratory Rate Analysis
    if (reading.vitals?.respiration_rate) {
      const rrInterpretation = interpretRespiratoryRate(reading.vitals.respiration_rate);
      analyses.push({
        name: 'Respiratory Rate',
        value: reading.vitals.respiration_rate,
        unit: '/min',
        normalRange: '12-20',
        status: rrInterpretation.status as any,
        interpretation: rrInterpretation.message,
        recommendation: reading.vitals.respiration_rate < 12
          ? 'Monitor for signs of respiratory depression. Consult healthcare provider.'
          : reading.vitals.respiration_rate > 20
          ? 'Monitor for underlying respiratory or cardiac conditions. Check for fever, anxiety, or physical exertion.'
          : 'Respiratory rate is normal. Maintain good respiratory health.',
        icon: <Activity className="h-4 w-4" />,
        category: 'vital'
      });
    }

    return analyses;
  };

  const analyzeBiomarkers = (): BiomarkerAnalysis[] => {
    const analyses: BiomarkerAnalysis[] = [];

    // Hemoglobin Analysis
    if (reading.biomarkers?.hemoglobin) {
      const hbInterpretation = interpretHemoglobin(reading.biomarkers.hemoglobin);
      analyses.push({
        name: 'Hemoglobin',
        value: reading.biomarkers.hemoglobin.toFixed(1),
        unit: 'g/dL',
        normalRange: '12.0-16.5',
        status: hbInterpretation.status as any,
        interpretation: hbInterpretation.message,
        recommendation: reading.biomarkers.hemoglobin < 12
          ? 'Possible anemia. Increase iron-rich foods, consider iron supplementation under medical supervision.'
          : reading.biomarkers.hemoglobin > 16.5
          ? 'Elevated hemoglobin. Ensure adequate hydration, avoid smoking, consult healthcare provider.'
          : 'Hemoglobin levels are optimal. Maintain balanced diet with adequate iron.',
        icon: <Droplets className="h-4 w-4" />,
        category: 'biomarker'
      });
    }

    // HbA1c Analysis
    if (reading.biomarkers?.hbA1c) {
      const hba1cInterpretation = interpretHbA1c(reading.biomarkers.hbA1c);
      analyses.push({
        name: 'HbA1c',
        value: reading.biomarkers.hbA1c.toFixed(1),
        unit: '%',
        normalRange: '<5.7',
        status: hba1cInterpretation.status as any,
        interpretation: hba1cInterpretation.message,
        recommendation: reading.biomarkers.hbA1c >= 6.5
          ? 'Diabetes management required. Follow prescribed treatment plan, monitor blood glucose, maintain healthy diet and exercise.'
          : reading.biomarkers.hbA1c >= 5.7
          ? 'Prediabetes detected. Implement lifestyle changes: reduce refined carbs, increase physical activity, maintain healthy weight.'
          : 'Excellent glucose control. Continue healthy lifestyle habits.',
        icon: <Activity className="h-4 w-4" />,
        category: 'biomarker'
      });
    }

    // Total Cholesterol Analysis
    if (reading.biomarkers?.total_cholesterol) {
      const cholInterpretation = interpretTotalCholesterol(reading.biomarkers.total_cholesterol);
      analyses.push({
        name: 'Total Cholesterol',
        value: reading.biomarkers.total_cholesterol,
        unit: 'mg/dL',
        normalRange: '<200',
        status: cholInterpretation.status as any,
        interpretation: cholInterpretation.message,
        recommendation: reading.biomarkers.total_cholesterol >= 240
          ? 'High cholesterol requires medical management. Follow prescribed medications, adopt heart-healthy diet, increase exercise.'
          : reading.biomarkers.total_cholesterol >= 200
          ? 'Borderline high cholesterol. Reduce saturated fats, increase fiber intake, exercise regularly.'
          : 'Cholesterol levels are optimal. Maintain heart-healthy lifestyle.',
        icon: <Heart className="h-4 w-4" />,
        category: 'biomarker'
      });
    }

    // Blood Glucose Analysis
    if (reading.biomarkers?.blood_glucose) {
      const glucoseInterpretation = interpretBloodGlucose(reading.biomarkers.blood_glucose);
      analyses.push({
        name: 'Blood Glucose',
        value: reading.biomarkers.blood_glucose,
        unit: 'mg/dL',
        normalRange: '70-99 (fasting)',
        status: glucoseInterpretation.status as any,
        interpretation: glucoseInterpretation.message,
        recommendation: reading.biomarkers.blood_glucose >= 126
          ? 'Diabetic range detected. Consult healthcare provider for comprehensive diabetes management plan.'
          : reading.biomarkers.blood_glucose >= 100
          ? 'Prediabetic range. Monitor carbohydrate intake, increase physical activity, maintain healthy weight.'
          : reading.biomarkers.blood_glucose < 70
          ? 'Low blood sugar. Consume quick-acting carbohydrates, monitor closely, consult healthcare provider.'
          : 'Blood glucose is normal. Continue healthy eating patterns.',
        icon: <Activity className="h-4 w-4" />,
        category: 'biomarker'
      });
    }

    return analyses;
  };

  const vitalAnalyses = analyzeVitals();
  const biomarkerAnalyses = analyzeBiomarkers();
  const allAnalyses = [...vitalAnalyses, ...biomarkerAnalyses];
  const outOfRangeCount = allAnalyses.filter(a => a.status !== 'normal').length;

  return (
    <div className="space-y-6">
      {/* Time-Aware Context Banner */}
      {reading.time_context_metadata && (
        <TimeContextBanner timeContext={reading.time_context_metadata} />
      )}

      {/* Header with Timestamp and Summary */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center justify-between">
            <span>Detailed Health Analysis</span>
            <div className="flex items-center gap-2 text-sm text-gray-600">
              <Clock className="h-4 w-4" />
              <span>{formatTimestamp(reading.scan_date)}</span>
            </div>
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
            <div className="text-center p-3 bg-blue-50 rounded-lg">
              <div className="text-2xl font-bold text-blue-600">{allAnalyses.length}</div>
              <div className="text-sm text-blue-700">Total Metrics</div>
            </div>
            <div className="text-center p-3 bg-green-50 rounded-lg">
              <div className="text-2xl font-bold text-green-600">{allAnalyses.length - outOfRangeCount}</div>
              <div className="text-sm text-green-700">Normal Range</div>
            </div>
            <div className="text-center p-3 bg-orange-50 rounded-lg">
              <div className="text-2xl font-bold text-orange-600">{outOfRangeCount}</div>
              <div className="text-sm text-orange-700">Needs Attention</div>
            </div>
          </div>
          
          {outOfRangeCount > 0 && (
            <Alert className="border-orange-200 bg-orange-50">
              <AlertTriangle className="h-4 w-4 text-orange-600" />
              <AlertDescription className="text-orange-800">
                {outOfRangeCount} metric{outOfRangeCount > 1 ? 's' : ''} outside normal range detected. Review individual analyses below.
              </AlertDescription>
            </Alert>
          )}
        </CardContent>
      </Card>

      {/* Vital Signs Analysis */}
      {vitalAnalyses.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Heart className="h-5 w-5 text-red-500" />
              Vital Signs Analysis
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {vitalAnalyses.map((analysis, index) => (
              <div key={index} className={`p-4 rounded-lg border ${getStatusColor(analysis.status)}`}>
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center gap-2">
                    {analysis.icon}
                    <span className="font-semibold">{analysis.name}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    {getStatusIcon(analysis.status)}
                    <Badge variant="outline" className={getStatusColor(analysis.status)}>
                      {analysis.interpretation}
                    </Badge>
                  </div>
                </div>
                
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-3">
                  <div>
                    <div className="text-sm text-gray-600">Current Value</div>
                    <div className="text-lg font-bold">{analysis.value} {analysis.unit}</div>
                  </div>
                  <div>
                    <div className="text-sm text-gray-600">Normal Range</div>
                    <div className="text-lg font-semibold">{analysis.normalRange} {analysis.unit}</div>
                  </div>
                  <div>
                    <div className="text-sm text-gray-600">Status</div>
                    <div className="text-lg font-semibold capitalize">{analysis.status}</div>
                  </div>
                </div>
                
                <div className="bg-white bg-opacity-50 p-3 rounded">
                  <div className="text-sm font-medium mb-1">AI Recommendation:</div>
                  <div className="text-sm">{analysis.recommendation}</div>
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      {/* Biomarkers Analysis */}
      {biomarkerAnalyses.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Activity className="h-5 w-5 text-blue-500" />
              Biomarkers Analysis
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {biomarkerAnalyses.map((analysis, index) => (
              <div key={index} className={`p-4 rounded-lg border ${getStatusColor(analysis.status)}`}>
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center gap-2">
                    {analysis.icon}
                    <span className="font-semibold">{analysis.name}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    {getStatusIcon(analysis.status)}
                    <Badge variant="outline" className={getStatusColor(analysis.status)}>
                      {analysis.interpretation}
                    </Badge>
                  </div>
                </div>
                
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-3">
                  <div>
                    <div className="text-sm text-gray-600">Current Value</div>
                    <div className="text-lg font-bold">{analysis.value} {analysis.unit}</div>
                  </div>
                  <div>
                    <div className="text-sm text-gray-600">Normal Range</div>
                    <div className="text-lg font-semibold">{analysis.normalRange} {analysis.unit}</div>
                  </div>
                  <div>
                    <div className="text-sm text-gray-600">Status</div>
                    <div className="text-lg font-semibold capitalize">{analysis.status}</div>
                  </div>
                </div>
                
                <div className="bg-white bg-opacity-50 p-3 rounded">
                  <div className="text-sm font-medium mb-1">AI Recommendation:</div>
                  <div className="text-sm">{analysis.recommendation}</div>
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      {/* Medical Disclaimer */}
      <Alert className="border-gray-200 bg-gray-50">
        <Info className="h-4 w-4" />
        <AlertDescription>
          <strong>Medical Disclaimer:</strong> This analysis is for informational purposes only and should not replace professional medical advice. 
          The AI recommendations are general suggestions based on standard reference ranges. Individual health conditions, medications, and 
          personal medical history can significantly affect these values. Always consult with a qualified healthcare provider for proper 
          medical evaluation, diagnosis, and treatment recommendations. In case of emergency or severe symptoms, seek immediate medical attention.
        </AlertDescription>
      </Alert>
    </div>
  );
};
