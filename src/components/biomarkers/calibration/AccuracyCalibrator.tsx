import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Settings, Save, RotateCcw, Target, Plus, Calendar, Lock } from 'lucide-react';
import { toast } from 'sonner';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useAuth } from '@/contexts/AuthContext';
import { useProprietaryAccess } from '@/hooks/useProprietaryAccess';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';

interface CalibrationOffsets {
  // Vitals
  systolic_offset: number;
  diastolic_offset: number;
  pulse_offset: number;
  spO2_offset: number;
  respiration_rate_offset: number;
  temperature_offset: number;
  
  // Core Biomarkers
  hemoglobin_offset: number;
  hba1c_offset: number;
  glucose_offset: number;
  total_cholesterol_offset: number;
  ldl_cholesterol_offset: number;
  hdl_cholesterol_offset: number;
  triglycerides_offset: number;
  
  // Advanced Biomarkers
  creatinine_offset: number;
  bun_offset: number;
  albumin_offset: number;
  bilirubin_offset: number;
  
  // Research Biomarkers
  hrv_offset: number;
  stress_level_offset: number;
  hydration_offset: number;
  fatigue_offset: number;
}

interface CalibrationDay {
  date: string;
  offsets: CalibrationOffsets;
  notes?: string;
}

interface AccuracyCalibratorProps {
  currentReadings: {
    systolic_bp: number;
    diastolic_bp: number;
    pulse: number;
    hemoglobin?: number;
    spO2?: number;
    respiration_rate?: number;
    temperature?: number;
    hba1c?: number;
    glucose?: number;
    total_cholesterol?: number;
    ldl_cholesterol?: number;
    hdl_cholesterol?: number;
    triglycerides?: number;
    creatinine?: number;
    bun?: number;
    albumin?: number;
    bilirubin?: number;
    hrv?: number;
    stress_level?: number;
    hydration?: number;
    fatigue?: number;
  };
  onCalibrationUpdate: (offsets: CalibrationOffsets) => void;
}

const initialOffsets: CalibrationOffsets = {
  systolic_offset: 0,
  diastolic_offset: 0,
  pulse_offset: 0,
  spO2_offset: 0,
  respiration_rate_offset: 0,
  temperature_offset: 0,
  hemoglobin_offset: 0,
  hba1c_offset: 0,
  glucose_offset: 0,
  total_cholesterol_offset: 0,
  ldl_cholesterol_offset: 0,
  hdl_cholesterol_offset: 0,
  triglycerides_offset: 0,
  creatinine_offset: 0,
  bun_offset: 0,
  albumin_offset: 0,
  bilirubin_offset: 0,
  hrv_offset: 0,
  stress_level_offset: 0,
  hydration_offset: 0,
  fatigue_offset: 0,
};

export const AccuracyCalibrator: React.FC<AccuracyCalibratorProps> = ({
  currentReadings,
  onCalibrationUpdate
}) => {
  const { user } = useAuth();
  const [referenceValues, setReferenceValues] = useState<Record<string, string>>({});
  const [offsets, setOffsets] = useState<CalibrationOffsets>(initialOffsets);
  const [calibrationHistory, setCalibrationHistory] = useState<CalibrationDay[]>([]);
  const [notes, setNotes] = useState('');

  // SECURITY FIX: Use server-validated access control
  const { hasFullAccess: hasAccess } = useProprietaryAccess();

  // Show access denied for unauthorized users
  if (!hasAccess) {
    return (
      <Card className="border-red-200 bg-red-50">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-red-800">
            <Lock className="h-5 w-5" />
            Access Restricted
          </CardTitle>
        </CardHeader>
        <CardContent>
          <Alert variant="destructive">
            <Lock className="h-4 w-4" />
            <AlertTitle>Unauthorized Access</AlertTitle>
            <AlertDescription>
              This ML Fine-Tuning feature is restricted to authorized Forecura personnel only.
              Please contact your administrator if you believe you should have access.
            </AlertDescription>
          </Alert>
        </CardContent>
      </Card>
    );
  }

  const biomarkerFields = [
    { category: 'Vitals', fields: [
      { key: 'systolic', label: 'Systolic BP', unit: 'mmHg', current: currentReadings.systolic_bp },
      { key: 'diastolic', label: 'Diastolic BP', unit: 'mmHg', current: currentReadings.diastolic_bp },
      { key: 'pulse', label: 'Heart Rate', unit: 'bpm', current: currentReadings.pulse },
      { key: 'spO2', label: 'SpO2', unit: '%', current: currentReadings.spO2 },
      { key: 'respiration_rate', label: 'Respiration Rate', unit: '/min', current: currentReadings.respiration_rate },
      { key: 'temperature', label: 'Temperature', unit: '°F', current: currentReadings.temperature },
    ]},
    { category: 'Core Biomarkers', fields: [
      { key: 'hemoglobin', label: 'Hemoglobin', unit: 'g/dL', current: currentReadings.hemoglobin },
      { key: 'hba1c', label: 'HbA1C', unit: '%', current: currentReadings.hba1c },
      { key: 'glucose', label: 'Blood Glucose', unit: 'mg/dL', current: currentReadings.glucose },
      { key: 'total_cholesterol', label: 'Total Cholesterol', unit: 'mg/dL', current: currentReadings.total_cholesterol },
      { key: 'ldl_cholesterol', label: 'LDL Cholesterol', unit: 'mg/dL', current: currentReadings.ldl_cholesterol },
      { key: 'hdl_cholesterol', label: 'HDL Cholesterol', unit: 'mg/dL', current: currentReadings.hdl_cholesterol },
      { key: 'triglycerides', label: 'Triglycerides', unit: 'mg/dL', current: currentReadings.triglycerides },
    ]},
    { category: 'Advanced Biomarkers', fields: [
      { key: 'creatinine', label: 'Creatinine', unit: 'mg/dL', current: currentReadings.creatinine },
      { key: 'bun', label: 'BUN', unit: 'mg/dL', current: currentReadings.bun },
      { key: 'albumin', label: 'Albumin', unit: 'g/dL', current: currentReadings.albumin },
      { key: 'bilirubin', label: 'Bilirubin', unit: 'mg/dL', current: currentReadings.bilirubin },
    ]},
    { category: 'Research Biomarkers', fields: [
      { key: 'hrv', label: 'HRV', unit: 'ms', current: currentReadings.hrv },
      { key: 'stress_level', label: 'Stress Level', unit: '/10', current: currentReadings.stress_level },
      { key: 'hydration', label: 'Hydration', unit: '%', current: currentReadings.hydration },
      { key: 'fatigue', label: 'Fatigue', unit: '/10', current: currentReadings.fatigue },
    ]},
  ];

  const calculateOffsets = () => {
    const newOffsets: CalibrationOffsets = { ...initialOffsets };
    let changedCount = 0;

    biomarkerFields.forEach(category => {
      category.fields.forEach(field => {
        const refValue = referenceValues[field.key];
        if (refValue && field.current !== undefined) {
          const offsetKey = `${field.key}_offset` as keyof CalibrationOffsets;
          newOffsets[offsetKey] = parseFloat(refValue) - field.current;
          changedCount++;
        }
      });
    });

    if (changedCount === 0) {
      toast.error('Please enter at least one reference value');
      return;
    }

    setOffsets(newOffsets);
    onCalibrationUpdate(newOffsets);
    
    // Add to history
    const newDay: CalibrationDay = {
      date: new Date().toISOString(),
      offsets: newOffsets,
      notes: notes
    };
    setCalibrationHistory(prev => [newDay, ...prev]);
    
    toast.success('Calibration calculated successfully!', {
      description: `${changedCount} parameter${changedCount > 1 ? 's' : ''} calibrated`
    });
  };

  const resetCalibration = () => {
    setOffsets(initialOffsets);
    setReferenceValues({});
    setNotes('');
    onCalibrationUpdate(initialOffsets);
    toast.info('Calibration reset to default');
  };

  const getCalibratedValue = (current: number | undefined, offset: number) => 
    current !== undefined ? current + offset : undefined;

  return (
    <Card className="border-orange-200 bg-orange-50">
      <CardHeader>
        <CardTitle className="flex items-center justify-between text-orange-800">
          <div className="flex items-center gap-2">
            <Target className="h-5 w-5" />
            Forecura Data Integrity Framework - ML Fine-Tuning
          </div>
          <div className="flex items-center gap-2">
            <Badge variant="destructive" className="text-xs">
              <Lock className="h-3 w-3 mr-1" />
              Restricted Access
            </Badge>
            <Badge variant="outline">{calibrationHistory.length} Days</Badge>
          </div>
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <Tabs defaultValue="calibrate" className="w-full">
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="calibrate">
              <Plus className="h-4 w-4 mr-2" />
              New Calibration
            </TabsTrigger>
            <TabsTrigger value="history">
              <Calendar className="h-4 w-4 mr-2" />
              History
            </TabsTrigger>
          </TabsList>

          <TabsContent value="calibrate" className="space-y-4">
            {biomarkerFields.map((category) => (
              <div key={category.category} className="space-y-3">
                <h3 className="font-semibold text-sm text-orange-800 border-b border-orange-300 pb-1">
                  {category.category}
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                  {category.fields.map((field) => {
                    const offsetKey = `${field.key}_offset` as keyof CalibrationOffsets;
                    const hasOffset = offsets[offsetKey] !== 0;
                    const calibratedValue = getCalibratedValue(field.current, offsets[offsetKey]);
                    
                    return (
                      <div key={field.key} className="space-y-1">
                        <Label htmlFor={`${field.key}_ref`} className="text-xs font-medium">
                          {field.label} ({field.unit})
                        </Label>
                        <div className="flex gap-1">
                          <Badge variant="outline" className="flex-1 justify-center text-xs">
                            AI: {field.current !== undefined ? field.current.toFixed(1) : 'N/A'}
                          </Badge>
                          <Input
                            id={`${field.key}_ref`}
                            placeholder="Clinical"
                            value={referenceValues[field.key] || ''}
                            onChange={(e) => setReferenceValues(prev => ({ ...prev, [field.key]: e.target.value }))}
                            className="h-7 text-xs flex-1"
                            type="number"
                            step="0.1"
                          />
                        </div>
                        {hasOffset && calibratedValue !== undefined && (
                          <Badge 
                            variant={offsets[offsetKey] > 0 ? "destructive" : "default"} 
                            className="w-full justify-center text-xs"
                          >
                            Δ {offsets[offsetKey] > 0 ? '+' : ''}{offsets[offsetKey].toFixed(1)} → {calibratedValue.toFixed(1)}
                          </Badge>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            ))}

            {/* Notes Section */}
            <div className="space-y-2">
              <Label htmlFor="notes" className="text-sm">Calibration Notes (Optional)</Label>
              <Input
                id="notes"
                placeholder="e.g., Post-meal, morning reading, after exercise..."
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                className="h-9"
              />
            </div>

            {/* Action Buttons */}
            <div className="flex gap-2">
              <Button 
                onClick={calculateOffsets}
                className="flex-1"
                size="sm"
              >
                <Settings className="h-4 w-4 mr-2" />
                Apply Calibration to AI Formulae
              </Button>
              <Button 
                onClick={resetCalibration}
                variant="outline"
                size="sm"
              >
                <RotateCcw className="h-4 w-4" />
              </Button>
            </div>

            <div className="text-xs text-orange-600 bg-orange-50 p-2 rounded border border-orange-200">
              <strong>Instructions:</strong> Enter clinical/lab reference values for any parameters you want to calibrate. 
              The AI will calculate offsets and apply them to improve accuracy across all future scans.
            </div>
          </TabsContent>

          <TabsContent value="history" className="space-y-3">
            {calibrationHistory.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground">
                <Calendar className="h-12 w-12 mx-auto mb-3 opacity-50" />
                <p className="text-sm">No calibration history yet</p>
                <p className="text-xs">Start by adding your first calibration day</p>
              </div>
            ) : (
              <div className="space-y-3 max-h-[500px] overflow-y-auto">
                {calibrationHistory.map((day, idx) => {
                  const activeOffsets = Object.entries(day.offsets).filter(([_, v]) => v !== 0);
                  return (
                    <Card key={idx} className="bg-white">
                      <CardContent className="p-3">
                        <div className="flex items-center justify-between mb-2">
                          <Badge variant="outline" className="text-xs">
                            {new Date(day.date).toLocaleDateString()} {new Date(day.date).toLocaleTimeString()}
                          </Badge>
                          <Badge className="text-xs">{activeOffsets.length} Parameters</Badge>
                        </div>
                        {day.notes && (
                          <p className="text-xs text-muted-foreground mb-2 italic">{day.notes}</p>
                        )}
                        <div className="grid grid-cols-2 md:grid-cols-3 gap-1 text-xs">
                          {activeOffsets.slice(0, 6).map(([key, value]) => (
                            <Badge key={key} variant="secondary" className="justify-between text-xs">
                              <span className="truncate">{key.replace('_offset', '')}</span>
                              <span>{value > 0 ? '+' : ''}{value.toFixed(1)}</span>
                            </Badge>
                          ))}
                          {activeOffsets.length > 6 && (
                            <Badge variant="outline" className="text-xs">
                              +{activeOffsets.length - 6} more
                            </Badge>
                          )}
                        </div>
                      </CardContent>
                    </Card>
                  );
                })}
              </div>
            )}
          </TabsContent>
        </Tabs>
      </CardContent>
    </Card>
  );
};

export default AccuracyCalibrator;