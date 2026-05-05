/**
 * Clinical Calibration Form Component
 * 
 * Allows users to enter clinical reference values from lab tests.
 * Saves to acuvital_calibrations table and triggers anchor reconciliation.
 */

import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { 
  Select, 
  SelectContent, 
  SelectItem, 
  SelectTrigger, 
  SelectValue 
} from '@/components/ui/select';
import { 
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '@/components/ui/accordion';
import { 
  Activity, 
  Beaker, 
  Save, 
  CheckCircle2,
  AlertCircle,
  Heart,
  Droplets,
  Wind,
  Thermometer,
  Zap,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { toast } from 'sonner';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import { METRIC_CONFIG } from '@/services/acuvital/unifiedAnchorReconciler';

// Calibration field definitions grouped by category
const CALIBRATION_FIELDS = {
  vitals: {
    label: 'Core Vitals',
    icon: Heart,
    fields: [
      { key: 'heart_rate', label: 'Heart Rate', unit: 'bpm', placeholder: '68' },
      { key: 'blood_pressure_systolic', label: 'Systolic BP', unit: 'mmHg', placeholder: '120' },
      { key: 'blood_pressure_diastolic', label: 'Diastolic BP', unit: 'mmHg', placeholder: '80' },
      { key: 'spo2', label: 'SpO₂', unit: '%', placeholder: '97' },
      { key: 'respiratory_rate', label: 'Respiratory Rate', unit: 'breaths/min', placeholder: '14' },
      { key: 'temperature', label: 'Temperature', unit: '°C', placeholder: '36.8' },
    ],
  },
  metabolic: {
    label: 'Metabolic Panel',
    icon: Droplets,
    fields: [
      { key: 'hemoglobin', label: 'Hemoglobin', unit: 'g/dL', placeholder: '14.0' },
      { key: 'hba1c', label: 'HbA1c', unit: '%', placeholder: '5.4' },
      { key: 'glucose', label: 'Fasting Glucose', unit: 'mg/dL', placeholder: '95' },
      { key: 'cholesterol_total', label: 'Total Cholesterol', unit: 'mg/dL', placeholder: '180' },
      { key: 'ldl', label: 'LDL Cholesterol', unit: 'mg/dL', placeholder: '100' },
      { key: 'hdl', label: 'HDL Cholesterol', unit: 'mg/dL', placeholder: '55' },
      { key: 'triglycerides', label: 'Triglycerides', unit: 'mg/dL', placeholder: '120' },
    ],
  },
  electrolytes: {
    label: 'Electrolytes',
    icon: Zap,
    fields: [
      { key: 'sodium', label: 'Sodium', unit: 'mEq/L', placeholder: '140' },
      { key: 'potassium', label: 'Potassium', unit: 'mEq/L', placeholder: '4.2' },
      { key: 'chloride', label: 'Chloride', unit: 'mEq/L', placeholder: '102' },
      { key: 'calcium', label: 'Calcium', unit: 'mg/dL', placeholder: '9.5' },
      { key: 'magnesium', label: 'Magnesium', unit: 'mg/dL', placeholder: '2.0' },
    ],
  },
  renal: {
    label: 'Renal Function',
    icon: Activity,
    fields: [
      { key: 'creatinine', label: 'Creatinine', unit: 'mg/dL', placeholder: '0.9' },
      { key: 'bun', label: 'BUN', unit: 'mg/dL', placeholder: '15' },
      { key: 'egfr', label: 'eGFR', unit: 'mL/min/1.73m²', placeholder: '95' },
    ],
  },
};

interface ClinicalCalibrationFormProps {
  onSaved?: () => void;
  onCancel?: () => void;
}

export function ClinicalCalibrationForm({ onSaved, onCancel }: ClinicalCalibrationFormProps) {
  const { user } = useAuth();
  const [values, setValues] = useState<Record<string, string>>({});
  const [isSaving, setIsSaving] = useState(false);
  const [savedMetrics, setSavedMetrics] = useState<string[]>([]);
  const [source, setSource] = useState<string>('lab_result');

  const handleValueChange = (key: string, value: string) => {
    setValues(prev => ({ ...prev, [key]: value }));
  };

  const validateValue = (key: string, value: string): boolean => {
    if (!value.trim()) return true; // Empty is valid (optional)
    
    const numValue = parseFloat(value);
    if (isNaN(numValue)) return false;
    
    const config = METRIC_CONFIG[key];
    if (!config) return true;
    
    return numValue >= config.minValid && numValue <= config.maxValid;
  };

  const getValidationMessage = (key: string): string | null => {
    const config = METRIC_CONFIG[key];
    if (!config) return null;
    return `Valid range: ${config.minValid} - ${config.maxValid} ${config.unit}`;
  };

  const handleSaveAll = async () => {
    if (!user?.id) {
      toast.error('Please sign in to save calibration data');
      return;
    }

    // Filter to only non-empty, valid values
    const validEntries = Object.entries(values).filter(([key, val]) => {
      if (!val.trim()) return false;
      return validateValue(key, val);
    });

    if (validEntries.length === 0) {
      toast.error('Please enter at least one valid calibration value');
      return;
    }

    setIsSaving(true);
    const saved: string[] = [];

    try {
      // Save each calibration value
      for (const [metricType, value] of validEntries) {
        const numValue = parseFloat(value);
        
        const { error } = await supabase.from('acuvital_calibrations').upsert({
          user_id: user.id,
          metric_type: metricType,
          reference_value: numValue,
          calibration_type: 'lab_confirmed',
          source: source,
          created_at: new Date().toISOString(),
        }, {
          onConflict: 'user_id,metric_type',
        });

        if (error) {
          console.error(`[ClinicalCalibration] Error saving ${metricType}:`, error);
        } else {
          saved.push(metricType);
        }
      }

      if (saved.length > 0) {
        setSavedMetrics(saved);
        
        // Dispatch event to trigger anchor reconciliation
        window.dispatchEvent(new CustomEvent('acuvital-calibration-updated', {
          detail: { metrics: saved, source: 'clinical_calibration_form' }
        }));

        toast.success(`Saved ${saved.length} calibration value${saved.length !== 1 ? 's' : ''}`);
        
        // Clear saved values from form
        const newValues = { ...values };
        saved.forEach(key => delete newValues[key]);
        setValues(newValues);
        
        onSaved?.();
      }
    } catch (err) {
      console.error('[ClinicalCalibration] Save error:', err);
      toast.error('Failed to save calibration data');
    } finally {
      setIsSaving(false);
    }
  };

  const filledCount = Object.values(values).filter(v => v.trim()).length;

  return (
    <Card className="border-united-gold/30">
      <CardHeader className="pb-3">
        <div className="flex items-center gap-3">
          <Beaker className="h-5 w-5 text-united-gold" />
          <div>
            <CardTitle className="text-lg text-united-navy">
              Clinical Reference Values
            </CardTitle>
            <CardDescription className="text-xs mt-0.5">
              Enter lab test results to calibrate your personalized ML baseline
            </CardDescription>
          </div>
        </div>
      </CardHeader>
      
      <CardContent className="space-y-4">
        {/* Source selection */}
        <div className="flex items-center gap-4 p-3 bg-muted/30 rounded-lg">
          <Label htmlFor="source" className="text-sm whitespace-nowrap">
            Data Source:
          </Label>
          <Select value={source} onValueChange={setSource}>
            <SelectTrigger id="source" className="w-[200px]">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="lab_result">Lab Test Result</SelectItem>
              <SelectItem value="clinical_visit">Clinical Visit</SelectItem>
              <SelectItem value="home_device">Home Device</SelectItem>
              <SelectItem value="pharmacy_screening">Pharmacy Screening</SelectItem>
            </SelectContent>
          </Select>
        </div>

        {/* Calibration fields by category */}
        <Accordion type="multiple" defaultValue={['vitals', 'metabolic']} className="space-y-2">
          {Object.entries(CALIBRATION_FIELDS).map(([categoryKey, category]) => {
            const Icon = category.icon;
            const categoryFilledCount = category.fields.filter(f => values[f.key]?.trim()).length;
            
            return (
              <AccordionItem 
                key={categoryKey} 
                value={categoryKey}
                className="border rounded-lg px-4 data-[state=open]:border-united-gold/50"
              >
                <AccordionTrigger className="hover:no-underline py-3">
                  <div className="flex items-center gap-2">
                    <Icon className="h-4 w-4 text-united-gold" />
                    <span className="text-sm font-medium text-united-navy">
                      {category.label}
                    </span>
                    {categoryFilledCount > 0 && (
                      <Badge 
                        variant="outline" 
                        className="text-[10px] bg-united-gold/20 text-united-navy border-united-gold"
                      >
                        {categoryFilledCount}/{category.fields.length}
                      </Badge>
                    )}
                  </div>
                </AccordionTrigger>
                <AccordionContent className="pb-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                    {category.fields.map((field) => {
                      const value = values[field.key] || '';
                      const isValid = validateValue(field.key, value);
                      const isSaved = savedMetrics.includes(field.key);
                      
                      return (
                        <div key={field.key} className="space-y-1">
                          <Label 
                            htmlFor={field.key} 
                            className="text-xs flex items-center gap-1"
                          >
                            {field.label}
                            {isSaved && (
                              <CheckCircle2 className="h-3 w-3 text-green-500" />
                            )}
                          </Label>
                          <div className="relative">
                            <Input
                              id={field.key}
                              type="number"
                              step="any"
                              placeholder={field.placeholder}
                              value={value}
                              onChange={(e) => handleValueChange(field.key, e.target.value)}
                              className={cn(
                                "pr-16 text-sm",
                                !isValid && value && "border-destructive focus-visible:ring-destructive"
                              )}
                            />
                            <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-muted-foreground">
                              {field.unit}
                            </span>
                          </div>
                          {!isValid && value && (
                            <p className="text-[10px] text-destructive flex items-center gap-1">
                              <AlertCircle className="h-3 w-3" />
                              {getValidationMessage(field.key)}
                            </p>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </AccordionContent>
              </AccordionItem>
            );
          })}
        </Accordion>

        {/* Actions */}
        <div className="flex items-center justify-between pt-2 border-t">
          <span className="text-xs text-muted-foreground">
            {filledCount} value{filledCount !== 1 ? 's' : ''} entered
          </span>
          <div className="flex gap-2">
            {onCancel && (
              <Button variant="outline" size="sm" onClick={onCancel}>
                Cancel
              </Button>
            )}
            <Button
              size="sm"
              onClick={handleSaveAll}
              disabled={isSaving || filledCount === 0}
              className="gap-1 bg-united-gold text-united-navy hover:bg-united-gold/90"
            >
              <Save className="h-3 w-3" />
              {isSaving ? 'Saving...' : 'Save Calibration'}
            </Button>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

export default ClinicalCalibrationForm;
