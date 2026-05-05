
import React from 'react';
import { UseFormRegister, UseFormSetValue, UseFormWatch, FieldErrors } from 'react-hook-form';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { PhysicalActivityFormData } from '../schemas/physicalActivitySchema';

interface PhysicalActivityFormFieldsProps {
  register: UseFormRegister<PhysicalActivityFormData>;
  setValue: UseFormSetValue<PhysicalActivityFormData>;
  watch: UseFormWatch<PhysicalActivityFormData>;
  errors: FieldErrors<PhysicalActivityFormData>;
}

const PhysicalActivityFormFields: React.FC<PhysicalActivityFormFieldsProps> = ({
  register,
  setValue,
  watch,
  errors
}) => {
  return (
    <>
      <div className="space-y-2">
        <Label htmlFor="activity_date">Activity Date</Label>
        <Input
          id="activity_date"
          type="date"
          {...register('activity_date')}
        />
        {errors.activity_date && (
          <p className="text-sm text-destructive">{errors.activity_date.message}</p>
        )}
      </div>

      <div className="space-y-2">
        <Label htmlFor="activity_type">Activity Type</Label>
        <Select
          value={watch('activity_type')}
          onValueChange={(value) => setValue('activity_type', value)}
        >
          <SelectTrigger>
            <SelectValue placeholder="Select activity type" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="running">Running</SelectItem>
            <SelectItem value="walking">Walking</SelectItem>
            <SelectItem value="cycling">Cycling</SelectItem>
            <SelectItem value="swimming">Swimming</SelectItem>
            <SelectItem value="weightlifting">Weight Lifting</SelectItem>
            <SelectItem value="yoga">Yoga</SelectItem>
            <SelectItem value="other">Other</SelectItem>
          </SelectContent>
        </Select>
        {errors.activity_type && (
          <p className="text-sm text-destructive">{errors.activity_type.message}</p>
        )}
      </div>

      <div className="space-y-2">
        <Label htmlFor="duration_minutes">Duration (minutes)</Label>
        <Input
          id="duration_minutes"
          type="number"
          {...register('duration_minutes', { valueAsNumber: true })}
        />
        {errors.duration_minutes && (
          <p className="text-sm text-destructive">{errors.duration_minutes.message}</p>
        )}
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-2">
          <Label htmlFor="steps">Steps</Label>
          <Input
            id="steps"
            type="number"
            placeholder="Optional"
            {...register('steps', { valueAsNumber: true })}
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="calories_burned">Calories</Label>
          <Input
            id="calories_burned"
            type="number"
            placeholder="Optional"
            {...register('calories_burned', { valueAsNumber: true })}
          />
        </div>
      </div>

      <div className="space-y-2">
        <Label htmlFor="intensity_level">Intensity Level</Label>
        <Select
          value={watch('intensity_level') || ''}
          onValueChange={(value) => setValue('intensity_level', value)}
        >
          <SelectTrigger>
            <SelectValue placeholder="Select intensity" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="low">Low</SelectItem>
            <SelectItem value="moderate">Moderate</SelectItem>
            <SelectItem value="high">High</SelectItem>
            <SelectItem value="vigorous">Vigorous</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <div className="space-y-2">
        <Label htmlFor="notes">Notes</Label>
        <Textarea
          id="notes"
          placeholder="Optional notes about this activity..."
          {...register('notes')}
        />
      </div>
    </>
  );
};

export default PhysicalActivityFormFields;
