import { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { FlaskConical, AlertTriangle, CheckCircle, Clock } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { processLabUpload } from '@/services/vitalfusion/calibration/types';

interface CalibrationStepProps {
  onComplete: (isCalibrated: boolean) => void;
  isCalibrated: boolean;
  calibrationAgeDays?: number | null;
}

interface LabEntry {
  parameter: string;
  label: string;
  unit: string;
  value: string;
}

const LAB_FIELDS: Omit<LabEntry, 'value'>[] = [
  { parameter: 'hemoglobin', label: 'Hemoglobin (Hb)', unit: 'g/dL' },
  { parameter: 'bloodGlucose', label: 'Fasting Glucose', unit: 'mg/dL' },
  { parameter: 'hba1c', label: 'HbA1c', unit: '%' },
  { parameter: 'totalCholesterol', label: 'Total Cholesterol', unit: 'mg/dL' },
  { parameter: 'creatinine', label: 'Creatinine', unit: 'mg/dL' },
  { parameter: 'systolicBP', label: 'Baseline Systolic BP', unit: 'mmHg' },
];

export function CalibrationStep({ onComplete, isCalibrated, calibrationAgeDays }: CalibrationStepProps) {
  const { user } = useAuth();
  const [entries, setEntries] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);
  const [showUpdateForm, setShowUpdateForm] = useState(false);

  const filledCount = Object.values(entries).filter(v => v && !isNaN(Number(v))).length;
  const isStale = isCalibrated && calibrationAgeDays != null && calibrationAgeDays > 90;

  // Stale calibration prompt
  if (isStale && !showUpdateForm) {
    return (
      <Card className="border-[hsl(var(--united-navy))]/20 shadow-lg">
        <CardHeader className="bg-[hsl(var(--united-navy))] text-white rounded-t-lg">
          <div className="flex items-center gap-3">
            <FlaskConical className="h-6 w-6 text-[hsl(var(--united-gold))]" />
            <div>
              <CardTitle className="text-lg">Clinical Calibration</CardTitle>
              <CardDescription className="text-white/70">Update recommended</CardDescription>
            </div>
          </div>
        </CardHeader>
        <CardContent className="p-6 space-y-4">
          <div className="flex items-start gap-3 p-4 bg-yellow-50 dark:bg-yellow-900/20 rounded-lg border border-yellow-200 dark:border-yellow-800">
            <Clock className="h-5 w-5 text-yellow-600 shrink-0 mt-0.5" />
            <div className="space-y-1">
              <p className="text-sm font-medium text-yellow-800 dark:text-yellow-300">
                Your calibration data is {calibrationAgeDays} days old
              </p>
              <p className="text-xs text-yellow-700 dark:text-yellow-400">
                We recommend updating your lab values every 90 days for the most accurate AI estimates. You can update now or continue with your existing anchors.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <CheckCircle className="h-5 w-5 text-green-500" />
            <span className="text-sm">Current calibration anchors are active</span>
            <Badge variant="outline" className="ml-auto border-yellow-500 text-yellow-600">Stale</Badge>
          </div>

          <div className="flex gap-3">
            <Button
              variant="outline"
              onClick={() => onComplete(true)}
              className="flex-1 min-h-[44px]"
            >
              Skip — Use Existing
            </Button>
            <Button
              onClick={() => setShowUpdateForm(true)}
              className="flex-1 bg-[hsl(var(--united-navy))] hover:bg-[hsl(var(--united-navy))]/90 text-white min-h-[44px]"
            >
              Update Lab Values
            </Button>
          </div>
        </CardContent>
      </Card>
    );
  }

  // Calibrated and fresh (≤90 days)
  if (isCalibrated && !isStale && !showUpdateForm) {
    return (
      <Card className="border-[hsl(var(--united-navy))]/20 shadow-lg">
        <CardHeader className="bg-[hsl(var(--united-navy))] text-white rounded-t-lg">
          <div className="flex items-center gap-3">
            <FlaskConical className="h-6 w-6 text-[hsl(var(--united-gold))]" />
            <div>
              <CardTitle className="text-lg">Clinical Calibration</CardTitle>
              <CardDescription className="text-white/70">Your calibration data is active</CardDescription>
            </div>
          </div>
        </CardHeader>
        <CardContent className="p-6 space-y-4">
          <div className="flex items-center gap-2">
            <CheckCircle className="h-5 w-5 text-green-500" />
            <span className="text-sm">Calibrated — personal lab anchors active</span>
            <Badge variant="outline" className="ml-auto border-green-500 text-green-600">Calibrated</Badge>
          </div>
          {calibrationAgeDays != null && (
            <p className="text-xs text-muted-foreground">Last updated {calibrationAgeDays} days ago</p>
          )}
          <Button
            onClick={() => onComplete(true)}
            className="w-full bg-[hsl(var(--united-navy))] hover:bg-[hsl(var(--united-navy))]/90 text-white min-h-[44px]"
          >
            Continue to Scan
          </Button>
        </CardContent>
      </Card>
    );
  }

  const handleSave = async () => {
    if (!user?.id) return;
    setSaving(true);
    try {
      for (const [param, val] of Object.entries(entries)) {
        if (val && !isNaN(Number(val))) {
          const field = LAB_FIELDS.find(f => f.parameter === param);
          processLabUpload(user.id, param, Number(val), {
            parameter: param,
            value: Number(val),
            unit: field?.unit,
            source: 'manual',
          });
        }
      }
      onComplete(filledCount >= 3);
    } catch {
      onComplete(false);
    } finally {
      setSaving(false);
    }
  };

  return (
    <Card className="border-[hsl(var(--united-navy))]/20 shadow-lg">
      <CardHeader className="bg-[hsl(var(--united-navy))] text-white rounded-t-lg">
        <div className="flex items-center gap-3">
          <FlaskConical className="h-6 w-6 text-[hsl(var(--united-gold))]" />
          <div>
            <CardTitle className="text-lg">Clinical Calibration</CardTitle>
            <CardDescription className="text-white/70">
              {showUpdateForm ? 'Update your lab values' : 'Enter recent lab values to personalize your AI estimates'}
            </CardDescription>
          </div>
        </div>
      </CardHeader>
      <CardContent className="p-6 space-y-5">
        <div className="flex items-center gap-2 p-3 bg-[hsl(var(--united-gold))]/10 rounded-lg">
          <AlertTriangle className="h-4 w-4 text-[hsl(var(--united-gold))] shrink-0" />
          <span className="text-xs text-muted-foreground">
            Lab values serve as personal calibration anchors. Without them, population-baseline estimates will be used. You can skip and add later.
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {LAB_FIELDS.map((field) => (
            <div key={field.parameter} className="space-y-1.5">
              <Label htmlFor={`hl-cal-${field.parameter}`} className="text-xs">
                {field.label} <span className="text-muted-foreground">({field.unit})</span>
              </Label>
              <Input
                id={`hl-cal-${field.parameter}`}
                type="number"
                step="any"
                placeholder={`e.g. ${field.parameter === 'hba1c' ? '5.6' : '120'}`}
                value={entries[field.parameter] || ''}
                onChange={(e) => setEntries(prev => ({ ...prev, [field.parameter]: e.target.value }))}
                className="min-h-[44px]"
              />
            </div>
          ))}
        </div>

        <div className="flex items-center gap-2">
          <Badge variant="outline" className={filledCount >= 3 ? 'border-green-500 text-green-600' : 'border-[hsl(var(--united-gold))] text-[hsl(var(--united-gold))]'}>
            {filledCount >= 3 ? 'Early Calibration' : filledCount > 0 ? 'Partial' : 'Population Baseline'}
          </Badge>
          <span className="text-xs text-muted-foreground">{filledCount}/{LAB_FIELDS.length} values entered</span>
        </div>

        <div className="flex gap-3">
          <Button
            variant="outline"
            onClick={() => onComplete(showUpdateForm ? true : false)}
            className="flex-1 min-h-[44px]"
          >
            {showUpdateForm ? 'Cancel Update' : 'Skip for Now'}
          </Button>
          <Button
            onClick={handleSave}
            disabled={saving || filledCount === 0}
            className="flex-1 bg-[hsl(var(--united-navy))] hover:bg-[hsl(var(--united-navy))]/90 text-white min-h-[44px]"
          >
            {saving ? 'Saving...' : 'Save & Continue'}
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
