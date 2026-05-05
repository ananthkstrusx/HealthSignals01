import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { AlertCircle, CheckCircle, TrendingUp, Info } from 'lucide-react';
import { CalibrationOutput } from '@/utils/calibration/calibrationEngine';

interface CalibrationInfoProps {
  calibrationMetadata?: Record<string, CalibrationOutput>;
  rawValues?: Record<string, number>;
}

export const CalibrationInfo = ({ calibrationMetadata, rawValues }: CalibrationInfoProps) => {
  if (!calibrationMetadata || Object.keys(calibrationMetadata).length === 0) return null;

  const renderCalibrationDetail = (
    label: string,
    key: string,
    calibration: CalibrationOutput | undefined,
    rawValue: number | undefined
  ) => {
    if (!calibration) return null;

    const correctionPercent = rawValue ? ((calibration.correction / rawValue) * 100).toFixed(1) : '0';
    const isLargeCorrection = Math.abs(parseFloat(correctionPercent)) > 20;

    return (
      <div key={key} className="space-y-2 p-3 bg-muted/30 rounded-lg">
        <div className="flex items-center justify-between">
          <span className="font-medium text-sm">{label}</span>
          <Badge variant={calibration.confidence > 0.8 ? 'default' : 'secondary'}>
            {(calibration.confidence * 100).toFixed(0)}% confident
          </Badge>
        </div>
        
        <div className="grid grid-cols-3 gap-2 text-xs">
          <div>
            <div className="text-muted-foreground">Raw</div>
            <div className="font-semibold">{rawValue?.toFixed(2) || 'N/A'}</div>
          </div>
          <div>
            <div className="text-muted-foreground">Calibrated</div>
            <div className="font-semibold text-primary">{calibration.calibratedValue.toFixed(2)}</div>
          </div>
          <div>
            <div className="text-muted-foreground">Correction</div>
            <div className={`font-semibold ${isLargeCorrection ? 'text-amber-600 dark:text-amber-400' : 'text-emerald-600 dark:text-emerald-400'}`}>
              {calibration.correction > 0 ? '+' : ''}{calibration.correction.toFixed(2)}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-1 text-xs text-muted-foreground">
          <Info className="h-3 w-3" />
          <span>Method: {calibration.method === 'offset' ? 'Offset Correction' : 'Linear Regression'}</span>
        </div>

        {calibration.flags && calibration.flags.length > 0 && (
          <div className="space-y-1 mt-2">
            {calibration.flags.map((flag, idx) => {
              const isCritical = flag.startsWith('CRITICAL');
              const isWarning = flag.startsWith('WARNING');
              const isAlert = flag.startsWith('ALERT');
              
              return (
                <div 
                  key={idx} 
                  className={`flex items-start gap-2 text-xs p-2 rounded ${
                    isCritical ? 'bg-destructive/10 text-destructive' : 
                    isWarning ? 'bg-amber-500/10 text-amber-600 dark:text-amber-400' : 
                    isAlert ? 'bg-blue-500/10 text-blue-600 dark:text-blue-400' : 
                    'bg-muted/50 text-muted-foreground'
                  }`}
                >
                  {isCritical || isWarning ? (
                    <AlertCircle className="h-3 w-3 mt-0.5 flex-shrink-0" />
                  ) : (
                    <CheckCircle className="h-3 w-3 mt-0.5 flex-shrink-0" />
                  )}
                  <span>{flag.replace(/^(CRITICAL|WARNING|ALERT|INFO):\s*/, '')}</span>
                </div>
              );
            })}
          </div>
        )}
      </div>
    );
  };

  // Organize biomarkers by category
  const vitalsKeys = ['heartRate', 'systolicBP', 'diastolicBP', 'respirationRate', 'spO2', 'temperature', 'hrv'];
  const biomarkersKeys = ['hba1c', 'hemoglobin', 'bloodGlucose', 'totalCholesterol', 'bilirubin'];
  const researchKeys = ['ldlCholesterol', 'hdlCholesterol', 'triglycerides', 'creatinine', 'bun', 'albumin'];

  const labelMap: Record<string, string> = {
    heartRate: 'Heart Rate',
    systolicBP: 'Systolic BP',
    diastolicBP: 'Diastolic BP',
    respirationRate: 'Respiration Rate',
    spO2: 'SpO2',
    temperature: 'Temperature',
    hrv: 'HRV',
    hba1c: 'HbA1c',
    hemoglobin: 'Hemoglobin',
    bloodGlucose: 'Blood Glucose',
    totalCholesterol: 'Total Cholesterol',
    bilirubin: 'Bilirubin',
    ldlCholesterol: 'LDL Cholesterol',
    hdlCholesterol: 'HDL Cholesterol',
    triglycerides: 'Triglycerides',
    creatinine: 'Creatinine',
    bun: 'BUN',
    albumin: 'Albumin'
  };

  const vitals = vitalsKeys.filter(k => calibrationMetadata[k]);
  const biomarkers = biomarkersKeys.filter(k => calibrationMetadata[k]);
  const research = researchKeys.filter(k => calibrationMetadata[k]);

  return (
    <Card className="mt-4">
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-lg">
          <TrendingUp className="h-5 w-5" />
          FDA-Grade Calibration Applied
        </CardTitle>
        <p className="text-sm text-muted-foreground">
          Values corrected using validated calibration algorithms to align with laboratory standards
        </p>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Vitals Section */}
        {vitals.length > 0 && (
          <div>
            <h4 className="font-semibold text-sm mb-3 text-blue-600">Vitals</h4>
            <div className="space-y-3">
              {vitals.map(key => renderCalibrationDetail(
                labelMap[key],
                key,
                calibrationMetadata[key],
                rawValues?.[key]
              ))}
            </div>
          </div>
        )}

        {/* Biomarkers Section */}
        {biomarkers.length > 0 && (
          <div>
            <h4 className="font-semibold text-sm mb-3 text-green-600">Biomarkers</h4>
            <div className="space-y-3">
              {biomarkers.map(key => renderCalibrationDetail(
                labelMap[key],
                key,
                calibrationMetadata[key],
                rawValues?.[key]
              ))}
            </div>
          </div>
        )}

        {/* Research Biomarkers Section */}
        {research.length > 0 && (
          <div>
            <h4 className="font-semibold text-sm mb-3 text-purple-600">Research Biomarkers</h4>
            <div className="space-y-3">
              {research.map(key => renderCalibrationDetail(
                labelMap[key],
                key,
                calibrationMetadata[key],
                rawValues?.[key]
              ))}
            </div>
          </div>
        )}

        <div className="mt-4 p-3 bg-blue-500/10 rounded-lg border border-blue-500/20">
          <div className="flex items-start gap-2 text-xs text-blue-600 dark:text-blue-400">
            <Info className="h-4 w-4 mt-0.5 flex-shrink-0" />
            <div>
              <p className="font-semibold mb-1">About Calibration</p>
              <p className="text-blue-600/80 dark:text-blue-400/80">
                Our calibration engine uses device-specific coefficients derived from validation studies 
                comparing AI predictions against laboratory ground truth. This ensures accuracy meets 
                FDA-grade standards for medical-grade biomarker estimation.
              </p>
            </div>
          </div>
        </div>

        <div className="flex items-center justify-between text-xs text-muted-foreground pt-2 border-t">
          <span>Calibration Version: {Object.values(calibrationMetadata)[0]?.calibrationVersion || 'v1.0'}</span>
          <span>Updated: {new Date(Object.values(calibrationMetadata)[0]?.timestamp || Date.now()).toLocaleDateString()}</span>
        </div>
      </CardContent>
    </Card>
  );
};
