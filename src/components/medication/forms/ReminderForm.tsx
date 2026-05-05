
import React from 'react';
import { useForm } from 'react-hook-form';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Checkbox } from '@/components/ui/checkbox';
import { MedicationReminder } from '@/models/medicationTypes';

interface ReminderFormProps {
  onSubmit: (data: any) => Promise<void>;
  onCancel: () => void;
  initialData?: Partial<MedicationReminder>;
  isSubmitting?: boolean;
}

const daysOfWeek = [
  { value: 1, label: 'Monday' },
  { value: 2, label: 'Tuesday' },
  { value: 3, label: 'Wednesday' },
  { value: 4, label: 'Thursday' },
  { value: 5, label: 'Friday' },
  { value: 6, label: 'Saturday' },
  { value: 7, label: 'Sunday' }
];

const ReminderForm: React.FC<ReminderFormProps> = ({
  onSubmit,
  onCancel,
  initialData,
  isSubmitting = false
}) => {
  const { register, handleSubmit, setValue, watch, formState: { errors } } = useForm({
    defaultValues: {
      reminder_time: initialData?.reminder_time || '09:00',
      days_of_week: initialData?.days_of_week || [1, 2, 3, 4, 5, 6, 7],
      is_active: initialData?.is_active !== false,
      reminder_type: initialData?.reminder_type || 'daily',
      dosage_amount: initialData?.dosage_amount || '',
      notes: initialData?.notes || ''
    }
  });

  const watchedDaysOfWeek = watch('days_of_week');

  const handleDayChange = (dayValue: number, checked: boolean) => {
    const currentDays = watchedDaysOfWeek || [];
    if (checked) {
      setValue('days_of_week', [...currentDays, dayValue]);
    } else {
      setValue('days_of_week', currentDays.filter(day => day !== dayValue));
    }
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
      <div className="grid grid-cols-2 gap-4">
        <div>
          <Label htmlFor="reminder_time">Reminder Time *</Label>
          <Input
            id="reminder_time"
            type="time"
            {...register('reminder_time', { required: 'Reminder time is required' })}
            disabled={isSubmitting}
          />
          {errors.reminder_time && (
            <p className="text-sm text-red-600">{errors.reminder_time.message}</p>
          )}
        </div>
        
        <div>
          <Label htmlFor="reminder_type">Reminder Type</Label>
          <Select
            value={watch('reminder_type')}
            onValueChange={(value) => setValue('reminder_type', value as any)}
            disabled={isSubmitting}
          >
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="daily">Daily</SelectItem>
              <SelectItem value="weekly">Weekly</SelectItem>
              <SelectItem value="monthly">Monthly</SelectItem>
              <SelectItem value="as_needed">As Needed</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      <div>
        <Label>Days of Week</Label>
        <div className="grid grid-cols-4 gap-2 mt-2">
          {daysOfWeek.map(day => (
            <div key={day.value} className="flex items-center space-x-2">
              <Checkbox
                id={`day-${day.value}`}
                checked={watchedDaysOfWeek?.includes(day.value) || false}
                onCheckedChange={(checked) => handleDayChange(day.value, checked as boolean)}
                disabled={isSubmitting}
              />
              <Label htmlFor={`day-${day.value}`} className="text-sm">
                {day.label.slice(0, 3)}
              </Label>
            </div>
          ))}
        </div>
      </div>

      <div>
        <Label htmlFor="dosage_amount">Dosage Amount</Label>
        <Input
          id="dosage_amount"
          placeholder="e.g., 1 tablet, 5ml"
          {...register('dosage_amount')}
          disabled={isSubmitting}
        />
      </div>

      <div className="flex items-center space-x-2">
        <Checkbox
          id="is_active"
          checked={watch('is_active')}
          onCheckedChange={(checked) => setValue('is_active', checked as boolean)}
          disabled={isSubmitting}
        />
        <Label htmlFor="is_active">Active Reminder</Label>
      </div>

      <div>
        <Label htmlFor="notes">Notes</Label>
        <Textarea
          id="notes"
          placeholder="Additional notes for this reminder"
          {...register('notes')}
          disabled={isSubmitting}
        />
      </div>

      <div className="flex justify-end space-x-2 pt-4">
        <Button type="button" variant="outline" onClick={onCancel} disabled={isSubmitting}>
          Cancel
        </Button>
        <Button type="submit" disabled={isSubmitting}>
          {isSubmitting ? 'Saving...' : 'Save Reminder'}
        </Button>
      </div>
    </form>
  );
};

export default ReminderForm;
