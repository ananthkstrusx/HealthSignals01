import React, { useState } from 'react';
import { useForm } from 'react-hook-form';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Checkbox } from '@/components/ui/checkbox';
import { OccupationEnvironmentEntry } from '@/hooks/useOccupationEnvironment';

interface OccupationEnvironmentFormProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSubmit: (entry: Omit<OccupationEnvironmentEntry, 'id' | 'user_id' | 'created_at' | 'updated_at'>) => Promise<boolean>;
  initialData?: OccupationEnvironmentEntry;
  mode?: 'add' | 'edit';
}

const industries = [
  'Healthcare', 'Technology', 'Education', 'Manufacturing', 'Construction',
  'Finance', 'Retail', 'Hospitality', 'Transportation', 'Agriculture',
  'Government', 'Non-profit', 'Other'
];

const shiftTypes = [
  'Day shift', 'Night shift', 'Rotating shift', 'Weekend shift', 'On-call', 'Flexible'
];

const stressLevels = [
  { value: 'Low', label: 'Low' },
  { value: 'Moderate', label: 'Moderate' },
  { value: 'High', label: 'High' },
  { value: 'Psychological Stress', label: 'Psychological Stress' }
];

const environmentalConditions = [
  'Chemical Exposure', 'Noise Pollution', 'Poor Air Quality', 'Good Air Quality',
  'Temperature Extremes', 'Radiation Exposure', 'Dust/Particles', 'Ergonomic Issues',
  'Safety Hazards', 'Biological Hazards', 'Confined Spaces', 'Heights/Falls Risk',
  'Heavy Machinery', 'Electrical Hazards', 'Vibration', 'Poor Lighting',
  'Repetitive Motion', 'Physical Strain'
];

const riskFactors = [
  'Manual Lifting', 'Prolonged Standing', 'Prolonged Sitting', 'Computer Work',
  'Driving', 'Shift Work', 'High Stress', 'Public Contact', 'Travel Required'
];

const exposureTypes = [
  'Chemicals', 'Dust', 'Fumes', 'Gases', 'Radiation', 'Noise', 'Extreme Temperatures',
  'Biological Agents', 'Vibration', 'UV Light'
];

const OccupationEnvironmentForm: React.FC<OccupationEnvironmentFormProps> = ({
  open,
  onOpenChange,
  onSubmit,
  initialData,
  mode = 'add'
}) => {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [selectedStressLevel, setSelectedStressLevel] = useState(initialData?.stress_level || '');
  const [selectedWorkHours, setSelectedWorkHours] = useState(initialData?.work_hours || '');
  const [selectedIndustry, setSelectedIndustry] = useState(initialData?.industry || '');
  const [selectedShiftType, setSelectedShiftType] = useState(initialData?.shift_type || '');
  const [selectedEnvironmentalConditions, setSelectedEnvironmentalConditions] = useState<string[]>(
    initialData?.environmental_conditions || []
  );
  const [selectedRiskFactors, setSelectedRiskFactors] = useState<string[]>(
    initialData?.occupational_risk_factors || []
  );
  const [selectedExposureTypes, setSelectedExposureTypes] = useState<string[]>(
    initialData?.exposure_types || []
  );

  const {
    register,
    handleSubmit,
    reset,
    setValue,
    watch,
    formState: { errors },
  } = useForm({
    defaultValues: {
      occupation_title: initialData?.occupation_title || '',
      work_environment_description: initialData?.work_environment_description || '',
      air_quality_index: initialData?.air_quality_index?.toString() || '',
      entry_date: initialData?.entry_date || new Date().toISOString().split('T')[0],
      start_date: initialData?.start_date || '',
      end_date: initialData?.end_date || '',
      is_current: initialData?.is_current ?? true,
      notes: initialData?.notes || ''
    }
  });

  const handleEnvironmentalConditionChange = (condition: string, checked: boolean) => {
    if (checked) {
      setSelectedEnvironmentalConditions(prev => [...prev, condition]);
    } else {
      setSelectedEnvironmentalConditions(prev => prev.filter(c => c !== condition));
    }
  };

  const handleRiskFactorChange = (factor: string, checked: boolean) => {
    if (checked) {
      setSelectedRiskFactors(prev => [...prev, factor]);
    } else {
      setSelectedRiskFactors(prev => prev.filter(f => f !== factor));
    }
  };

  const handleExposureTypeChange = (exposure: string, checked: boolean) => {
    if (checked) {
      setSelectedExposureTypes(prev => [...prev, exposure]);
    } else {
      setSelectedExposureTypes(prev => prev.filter(e => e !== exposure));
    }
  };

  const handleFormSubmit = async (data: any) => {
    setIsSubmitting(true);
    try {
      const entry = {
        occupation_title: data.occupation_title,
        industry: selectedIndustry,
        work_hours: selectedWorkHours as 'Full-time' | 'Part-time',
        shift_type: selectedShiftType,
        stress_level: selectedStressLevel as 'High' | 'Moderate' | 'Low' | 'Psychological Stress',
        environmental_conditions: selectedEnvironmentalConditions,
        occupational_risk_factors: selectedRiskFactors,
        exposure_types: selectedExposureTypes,
        work_environment_description: data.work_environment_description,
        air_quality_index: data.air_quality_index ? parseInt(data.air_quality_index.toString()) : undefined,
        entry_date: data.entry_date,
        start_date: data.start_date || undefined,
        end_date: data.end_date || undefined,
        is_current: data.is_current,
        notes: data.notes
      };

      const success = await onSubmit(entry);
      if (success) {
        reset();
        setSelectedStressLevel('');
        setSelectedWorkHours('');
        setSelectedIndustry('');
        setSelectedShiftType('');
        setSelectedEnvironmentalConditions([]);
        setSelectedRiskFactors([]);
        setSelectedExposureTypes([]);
        onOpenChange(false);
      }
    } catch (error) {
      console.error('Error submitting occupation environment entry:', error);
    } finally {
      setIsSubmitting(false);
    }
  };

  const getAQIStatus = (aqi: number | undefined) => {
    if (!aqi) return { color: 'text-gray-500', label: 'Not set' };
    if (aqi <= 50) return { color: 'text-green-600', label: 'Good' };
    if (aqi <= 100) return { color: 'text-yellow-600', label: 'Moderate' };
    if (aqi <= 150) return { color: 'text-orange-600', label: 'Unhealthy for Sensitive Groups' };
    if (aqi <= 200) return { color: 'text-red-600', label: 'Unhealthy' };
    if (aqi <= 300) return { color: 'text-purple-600', label: 'Very Unhealthy' };
    return { color: 'text-red-800', label: 'Hazardous' };
  };

  const aqiValue = watch('air_quality_index');
  const aqiStatus = getAQIStatus(aqiValue ? parseInt(aqiValue.toString()) : undefined);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[700px] max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>
            {mode === 'edit' ? 'Edit' : 'Add'} Occupation & Environment Entry
          </DialogTitle>
          <DialogDescription>
            Record your occupation and work environment details including air quality.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit(handleFormSubmit)} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label htmlFor="occupation_title">Job Title *</Label>
              <Input
                id="occupation_title"
                {...register('occupation_title', { required: 'Job title is required' })}
                placeholder="e.g., Software Engineer"
              />
              {errors.occupation_title && (
                <p className="text-sm text-red-600">{errors.occupation_title.message}</p>
              )}
            </div>

            <div>
              <Label htmlFor="industry">Industry</Label>
              <Select value={selectedIndustry} onValueChange={setSelectedIndustry}>
                <SelectTrigger>
                  <SelectValue placeholder="Select industry" />
                </SelectTrigger>
                <SelectContent>
                  {industries.map((industry) => (
                    <SelectItem key={industry} value={industry}>
                      {industry}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label htmlFor="work_hours">Work Hours</Label>
              <Select value={selectedWorkHours} onValueChange={setSelectedWorkHours}>
                <SelectTrigger>
                  <SelectValue placeholder="Select work hours" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Full-time">Full-time</SelectItem>
                  <SelectItem value="Part-time">Part-time</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label htmlFor="shift_type">Shift Type</Label>
              <Select value={selectedShiftType} onValueChange={setSelectedShiftType}>
                <SelectTrigger>
                  <SelectValue placeholder="Select shift type" />
                </SelectTrigger>
                <SelectContent>
                  {shiftTypes.map((shift) => (
                    <SelectItem key={shift} value={shift}>
                      {shift}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div>
            <Label htmlFor="stress_level">Stress Level</Label>
            <Select value={selectedStressLevel} onValueChange={setSelectedStressLevel}>
              <SelectTrigger>
                <SelectValue placeholder="Select stress level" />
              </SelectTrigger>
              <SelectContent>
                {stressLevels.map((level) => (
                  <SelectItem key={level.value} value={level.value}>
                    {level.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div>
            <Label htmlFor="work_environment_description">Work Environment Description</Label>
            <Textarea
              id="work_environment_description"
              {...register('work_environment_description')}
              placeholder="Describe your work environment..."
              rows={3}
            />
          </div>

          <div>
            <Label htmlFor="air_quality_index">Air Quality Index (AQI)</Label>
            <Input
              id="air_quality_index"
              type="number"
              min="0"
              max="500"
              {...register('air_quality_index', { 
                min: { value: 0, message: 'AQI must be between 0 and 500' },
                max: { value: 500, message: 'AQI must be between 0 and 500' }
              })}
              placeholder="0-500 (lower is better)"
            />
            {aqiValue && (
              <p className={`text-sm mt-1 ${aqiStatus.color}`}>
                Status: {aqiStatus.label}
              </p>
            )}
            {errors.air_quality_index && (
              <p className="text-sm text-red-600">{errors.air_quality_index.message}</p>
            )}
            <p className="text-xs text-gray-500 mt-1">
              0-50: Good, 51-100: Moderate, 101-150: Unhealthy for Sensitive Groups, 151-200: Unhealthy, 201-300: Very Unhealthy, 301-500: Hazardous
            </p>
          </div>

          <div>
            <Label>Environmental Conditions</Label>
            <div className="grid grid-cols-3 gap-2 max-h-32 overflow-y-auto border rounded-md p-3">
              {environmentalConditions.map((condition) => (
                <div key={condition} className="flex items-center space-x-2">
                  <Checkbox
                    id={condition}
                    checked={selectedEnvironmentalConditions.includes(condition)}
                    onCheckedChange={(checked) => 
                      handleEnvironmentalConditionChange(condition, checked as boolean)
                    }
                  />
                  <Label htmlFor={condition} className="text-sm">
                    {condition}
                  </Label>
                </div>
              ))}
            </div>
          </div>

          <div>
            <Label>Occupational Risk Factors</Label>
            <div className="grid grid-cols-3 gap-2 max-h-24 overflow-y-auto border rounded-md p-3">
              {riskFactors.map((factor) => (
                <div key={factor} className="flex items-center space-x-2">
                  <Checkbox
                    id={factor}
                    checked={selectedRiskFactors.includes(factor)}
                    onCheckedChange={(checked) => 
                      handleRiskFactorChange(factor, checked as boolean)
                    }
                  />
                  <Label htmlFor={factor} className="text-sm">
                    {factor}
                  </Label>
                </div>
              ))}
            </div>
          </div>

          <div>
            <Label>Exposure Types</Label>
            <div className="grid grid-cols-3 gap-2 max-h-24 overflow-y-auto border rounded-md p-3">
              {exposureTypes.map((exposure) => (
                <div key={exposure} className="flex items-center space-x-2">
                  <Checkbox
                    id={exposure}
                    checked={selectedExposureTypes.includes(exposure)}
                    onCheckedChange={(checked) => 
                      handleExposureTypeChange(exposure, checked as boolean)
                    }
                  />
                  <Label htmlFor={exposure} className="text-sm">
                    {exposure}
                  </Label>
                </div>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-3 gap-4">
            <div>
              <Label htmlFor="entry_date">Entry Date</Label>
              <Input
                id="entry_date"
                type="date"
                {...register('entry_date')}
              />
            </div>

            <div>
              <Label htmlFor="start_date">Start Date</Label>
              <Input
                id="start_date"
                type="date"
                {...register('start_date')}
              />
            </div>

            <div>
              <Label htmlFor="end_date">End Date</Label>
              <Input
                id="end_date"
                type="date"
                {...register('end_date')}
              />
            </div>
          </div>

          <div className="flex items-center space-x-2">
            <Checkbox
              id="is_current"
              {...register('is_current')}
              defaultChecked={watch('is_current')}
            />
            <Label htmlFor="is_current">Current Position</Label>
          </div>

          <div>
            <Label htmlFor="notes">Notes</Label>
            <Textarea
              id="notes"
              {...register('notes')}
              placeholder="Additional notes..."
              rows={3}
            />
          </div>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              disabled={isSubmitting}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting ? (mode === 'edit' ? 'Updating...' : 'Adding...') : (mode === 'edit' ? 'Update Entry' : 'Add Entry')}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
};

export default OccupationEnvironmentForm;
