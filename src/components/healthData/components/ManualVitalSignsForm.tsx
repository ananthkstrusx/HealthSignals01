import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Calendar } from '@/components/ui/calendar';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { CalendarIcon, X, Stethoscope, User, Activity, Heart, Droplets } from 'lucide-react';
import { format } from 'date-fns';
import { cn } from '@/lib/utils';
import type { ManualVitalSignsInput, VitalSignSourceType } from '@/hooks/health-data/types';

interface ManualVitalSignsFormProps {
  onSubmit: (data: ManualVitalSignsInput) => Promise<boolean>;
  onCancel: () => void;
  isSubmitting?: boolean;
  recorderName?: string;
}

export const ManualVitalSignsForm: React.FC<ManualVitalSignsFormProps> = ({
  onSubmit,
  onCancel,
  isSubmitting = false,
  recorderName = ''
}) => {
  const [formData, setFormData] = useState<ManualVitalSignsInput>({
    bloodPressureSystolic: '',
    bloodPressureDiastolic: '',
    heartRate: '',
    oxygenSaturation: '',
    sourceType: 'self_test',
    readingDate: new Date(),
    readingTime: format(new Date(), 'HH:mm'),
    deviceType: '',
    notes: ''
  });

  const [errors, setErrors] = useState<Record<string, string>>({});

  const validateForm = (): boolean => {
    const newErrors: Record<string, string> = {};

    // At least one vital sign must be entered
    const hasVitalSign = formData.bloodPressureSystolic || formData.bloodPressureDiastolic || 
                         formData.heartRate || formData.oxygenSaturation;
    
    if (!hasVitalSign) {
      newErrors.general = 'Please enter at least one vital sign reading';
    }

    // Validate BP if either is entered
    if (formData.bloodPressureSystolic || formData.bloodPressureDiastolic) {
      if (!formData.bloodPressureSystolic) {
        newErrors.bloodPressureSystolic = 'Systolic BP is required when entering BP';
      }
      if (!formData.bloodPressureDiastolic) {
        newErrors.bloodPressureDiastolic = 'Diastolic BP is required when entering BP';
      }
      
      const systolic = parseFloat(formData.bloodPressureSystolic);
      const diastolic = parseFloat(formData.bloodPressureDiastolic);
      
      if (systolic && (systolic < 60 || systolic > 250)) {
        newErrors.bloodPressureSystolic = 'Systolic BP must be between 60-250 mmHg';
      }
      if (diastolic && (diastolic < 40 || diastolic > 150)) {
        newErrors.bloodPressureDiastolic = 'Diastolic BP must be between 40-150 mmHg';
      }
      if (systolic && diastolic && diastolic >= systolic) {
        newErrors.bloodPressureDiastolic = 'Diastolic must be less than Systolic';
      }
    }

    // Validate heart rate
    if (formData.heartRate) {
      const hr = parseFloat(formData.heartRate);
      if (hr < 30 || hr > 220) {
        newErrors.heartRate = 'Heart rate must be between 30-220 bpm';
      }
    }

    // Validate SpO2
    if (formData.oxygenSaturation) {
      const spo2 = parseFloat(formData.oxygenSaturation);
      if (spo2 < 70 || spo2 > 100) {
        newErrors.oxygenSaturation = 'SpO2 must be between 70-100%';
      }
    }

    // Validate date is not in the future
    const readingDateTime = new Date(formData.readingDate);
    const [hours, minutes] = formData.readingTime.split(':').map(Number);
    readingDateTime.setHours(hours, minutes);
    
    if (readingDateTime > new Date()) {
      newErrors.readingDate = 'Reading date/time cannot be in the future';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!validateForm()) return;

    const success = await onSubmit(formData);
    if (success) {
      onCancel();
    }
  };

  const handleInputChange = (field: keyof ManualVitalSignsInput, value: string | Date) => {
    setFormData(prev => ({ ...prev, [field]: value }));
    // Clear error for this field
    if (errors[field]) {
      setErrors(prev => {
        const newErrors = { ...prev };
        delete newErrors[field];
        return newErrors;
      });
    }
  };

  return (
    <Card className="border-united-navy/20">
      <CardHeader className="pb-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Activity className="h-5 w-5 text-united-navy dark:text-united-gold" />
            <CardTitle className="text-lg">Add Manual Vital Signs</CardTitle>
          </div>
          <Button variant="ghost" size="icon" onClick={onCancel}>
            <X className="h-4 w-4" />
          </Button>
        </div>
        <CardDescription>
          Enter vital signs readings from your BP monitor, pulse oximeter, or other devices
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-6">
          {errors.general && (
            <div className="text-sm text-destructive bg-destructive/10 p-3 rounded-lg">
              {errors.general}
            </div>
          )}

          {/* Source Type Selection */}
          <div className="space-y-2">
            <Label>Recorded By *</Label>
            <div className="grid grid-cols-2 gap-3">
              <Button
                type="button"
                variant={formData.sourceType === 'self_test' ? 'default' : 'outline'}
                className="flex items-center gap-2 h-auto py-3"
                onClick={() => handleInputChange('sourceType', 'self_test')}
              >
                <User className="h-4 w-4" />
                <div className="text-left">
                  <div className="font-medium">Self-Test</div>
                  <div className="text-xs opacity-70">Patient recording</div>
                </div>
              </Button>
              <Button
                type="button"
                variant={formData.sourceType === 'nurse_provider' ? 'default' : 'outline'}
                className="flex items-center gap-2 h-auto py-3"
                onClick={() => handleInputChange('sourceType', 'nurse_provider')}
              >
                <Stethoscope className="h-4 w-4" />
                <div className="text-left">
                  <div className="font-medium">Nurse/Provider</div>
                  <div className="text-xs opacity-70">Clinical recording</div>
                </div>
              </Button>
            </div>
          </div>

          {/* Date and Time */}
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>Reading Date *</Label>
              <Popover>
                <PopoverTrigger asChild>
                  <Button
                    variant="outline"
                    className={cn(
                      "w-full justify-start text-left font-normal",
                      !formData.readingDate && "text-muted-foreground",
                      errors.readingDate && "border-destructive"
                    )}
                  >
                    <CalendarIcon className="mr-2 h-4 w-4" />
                    {formData.readingDate ? format(formData.readingDate, "PPP") : "Pick date"}
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-auto p-0" align="start">
                  <Calendar
                    mode="single"
                    selected={formData.readingDate}
                    onSelect={(date) => date && handleInputChange('readingDate', date)}
                    disabled={(date) => date > new Date()}
                    initialFocus
                  />
                </PopoverContent>
              </Popover>
              {errors.readingDate && (
                <p className="text-xs text-destructive">{errors.readingDate}</p>
              )}
            </div>
            <div className="space-y-2">
              <Label>Reading Time *</Label>
              <Input
                type="time"
                value={formData.readingTime}
                onChange={(e) => handleInputChange('readingTime', e.target.value)}
                className="w-full"
              />
            </div>
          </div>

          {/* Blood Pressure */}
          <div className="space-y-2">
            <div className="flex items-center gap-2">
              <Activity className="h-4 w-4 text-blue-500" />
              <Label>Blood Pressure (mmHg)</Label>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Input
                  type="number"
                  placeholder="Systolic (e.g., 120)"
                  value={formData.bloodPressureSystolic}
                  onChange={(e) => handleInputChange('bloodPressureSystolic', e.target.value)}
                  min={60}
                  max={250}
                  className={errors.bloodPressureSystolic ? 'border-destructive' : ''}
                />
                {errors.bloodPressureSystolic && (
                  <p className="text-xs text-destructive mt-1">{errors.bloodPressureSystolic}</p>
                )}
              </div>
              <div>
                <Input
                  type="number"
                  placeholder="Diastolic (e.g., 80)"
                  value={formData.bloodPressureDiastolic}
                  onChange={(e) => handleInputChange('bloodPressureDiastolic', e.target.value)}
                  min={40}
                  max={150}
                  className={errors.bloodPressureDiastolic ? 'border-destructive' : ''}
                />
                {errors.bloodPressureDiastolic && (
                  <p className="text-xs text-destructive mt-1">{errors.bloodPressureDiastolic}</p>
                )}
              </div>
            </div>
          </div>

          {/* Heart Rate */}
          <div className="space-y-2">
            <div className="flex items-center gap-2">
              <Heart className="h-4 w-4 text-red-500" />
              <Label>Heart Rate (bpm)</Label>
            </div>
            <Input
              type="number"
              placeholder="e.g., 72"
              value={formData.heartRate}
              onChange={(e) => handleInputChange('heartRate', e.target.value)}
              min={30}
              max={220}
              className={errors.heartRate ? 'border-destructive' : ''}
            />
            {errors.heartRate && (
              <p className="text-xs text-destructive mt-1">{errors.heartRate}</p>
            )}
          </div>

          {/* SpO2 */}
          <div className="space-y-2">
            <div className="flex items-center gap-2">
              <Droplets className="h-4 w-4 text-green-500" />
              <Label>SpO₂ (%)</Label>
            </div>
            <Input
              type="number"
              placeholder="e.g., 98"
              value={formData.oxygenSaturation}
              onChange={(e) => handleInputChange('oxygenSaturation', e.target.value)}
              min={70}
              max={100}
              className={errors.oxygenSaturation ? 'border-destructive' : ''}
            />
            {errors.oxygenSaturation && (
              <p className="text-xs text-destructive mt-1">{errors.oxygenSaturation}</p>
            )}
          </div>

          {/* Device Type */}
          <div className="space-y-2">
            <Label>Device Used (Optional)</Label>
            <Select
              value={formData.deviceType}
              onValueChange={(value) => handleInputChange('deviceType', value)}
            >
              <SelectTrigger>
                <SelectValue placeholder="Select device type" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="bp_monitor">BP Monitor</SelectItem>
                <SelectItem value="pulse_oximeter">Pulse Oximeter</SelectItem>
                <SelectItem value="smartwatch">Smartwatch</SelectItem>
                <SelectItem value="fitness_tracker">Fitness Tracker</SelectItem>
                <SelectItem value="other">Other</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* Notes */}
          <div className="space-y-2">
            <Label>Notes (Optional)</Label>
            <Textarea
              placeholder="Any additional notes about this reading..."
              value={formData.notes}
              onChange={(e) => handleInputChange('notes', e.target.value)}
              rows={2}
            />
          </div>

          {/* Actions */}
          <div className="flex gap-3 pt-2">
            <Button type="button" variant="outline" onClick={onCancel} className="flex-1">
              Cancel
            </Button>
            <Button type="submit" disabled={isSubmitting} className="flex-1">
              {isSubmitting ? 'Saving...' : 'Save Reading'}
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
};
