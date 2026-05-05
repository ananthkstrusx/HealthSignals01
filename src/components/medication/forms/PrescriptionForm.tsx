
import React from 'react';
import { useForm } from 'react-hook-form';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Prescription } from '@/models/medicationTypes';

interface PrescriptionFormProps {
  onSubmit: (data: any) => Promise<void>;
  onCancel: () => void;
  initialData?: Partial<Prescription>;
  isSubmitting?: boolean;
}

const PrescriptionForm: React.FC<PrescriptionFormProps> = ({
  onSubmit,
  onCancel,
  initialData,
  isSubmitting = false
}) => {
  const { register, handleSubmit, setValue, watch, formState: { errors } } = useForm({
    defaultValues: {
      medication_name: initialData?.medication_name || '',
      prescribed_by_name: initialData?.prescribed_by_name || '',
      dosage: initialData?.dosage || '',
      frequency: initialData?.frequency || '',
      duration: initialData?.duration || '',
      instructions: initialData?.instructions || '',
      refills_remaining: initialData?.refills_remaining || 0,
      total_refills: initialData?.total_refills || 0,
      prescription_date: initialData?.prescription_date || new Date().toISOString().split('T')[0],
      start_date: initialData?.start_date || '',
      end_date: initialData?.end_date || '',
      status: initialData?.status || 'active',
      prescription_number: initialData?.prescription_number || '',
      pharmacy_name: initialData?.pharmacy_name || '',
      pharmacy_phone: initialData?.pharmacy_phone || '',
      notes: initialData?.notes || ''
    }
  });

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
      <div className="grid grid-cols-2 gap-4">
        <div>
          <Label htmlFor="medication_name">Medication Name *</Label>
          <Input
            id="medication_name"
            {...register('medication_name', { required: 'Medication name is required' })}
            disabled={isSubmitting}
          />
          {errors.medication_name && (
            <p className="text-sm text-red-600">{errors.medication_name.message}</p>
          )}
        </div>
        
        <div>
          <Label htmlFor="prescribed_by_name">Prescribed By *</Label>
          <Input
            id="prescribed_by_name"
            {...register('prescribed_by_name', { required: 'Prescriber name is required' })}
            disabled={isSubmitting}
          />
          {errors.prescribed_by_name && (
            <p className="text-sm text-red-600">{errors.prescribed_by_name.message}</p>
          )}
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div>
          <Label htmlFor="dosage">Dosage *</Label>
          <Input
            id="dosage"
            placeholder="e.g., 10mg"
            {...register('dosage', { required: 'Dosage is required' })}
            disabled={isSubmitting}
          />
          {errors.dosage && (
            <p className="text-sm text-red-600">{errors.dosage.message}</p>
          )}
        </div>
        
        <div>
          <Label htmlFor="frequency">Frequency *</Label>
          <Input
            id="frequency"
            placeholder="e.g., Twice daily"
            {...register('frequency', { required: 'Frequency is required' })}
            disabled={isSubmitting}
          />
          {errors.frequency && (
            <p className="text-sm text-red-600">{errors.frequency.message}</p>
          )}
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div>
          <Label htmlFor="duration">Duration</Label>
          <Input
            id="duration"
            placeholder="e.g., 30 days"
            {...register('duration')}
            disabled={isSubmitting}
          />
        </div>
        
        <div>
          <Label htmlFor="status">Status</Label>
          <Select
            value={watch('status')}
            onValueChange={(value) => setValue('status', value as any)}
            disabled={isSubmitting}
          >
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="active">Active</SelectItem>
              <SelectItem value="completed">Completed</SelectItem>
              <SelectItem value="cancelled">Cancelled</SelectItem>
              <SelectItem value="expired">Expired</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div>
          <Label htmlFor="refills_remaining">Refills Remaining</Label>
          <Input
            id="refills_remaining"
            type="number"
            min="0"
            {...register('refills_remaining', { valueAsNumber: true })}
            disabled={isSubmitting}
          />
        </div>
        
        <div>
          <Label htmlFor="total_refills">Total Refills</Label>
          <Input
            id="total_refills"
            type="number"
            min="0"
            {...register('total_refills', { valueAsNumber: true })}
            disabled={isSubmitting}
          />
        </div>
      </div>

      <div className="grid grid-cols-3 gap-4">
        <div>
          <Label htmlFor="prescription_date">Prescription Date</Label>
          <Input
            id="prescription_date"
            type="date"
            {...register('prescription_date')}
            disabled={isSubmitting}
          />
        </div>
        
        <div>
          <Label htmlFor="start_date">Start Date</Label>
          <Input
            id="start_date"
            type="date"
            {...register('start_date')}
            disabled={isSubmitting}
          />
        </div>
        
        <div>
          <Label htmlFor="end_date">End Date</Label>
          <Input
            id="end_date"
            type="date"
            {...register('end_date')}
            disabled={isSubmitting}
          />
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div>
          <Label htmlFor="pharmacy_name">Pharmacy Name</Label>
          <Input
            id="pharmacy_name"
            {...register('pharmacy_name')}
            disabled={isSubmitting}
          />
        </div>
        
        <div>
          <Label htmlFor="pharmacy_phone">Pharmacy Phone</Label>
          <Input
            id="pharmacy_phone"
            type="tel"
            {...register('pharmacy_phone')}
            disabled={isSubmitting}
          />
        </div>
      </div>

      <div>
        <Label htmlFor="prescription_number">Prescription Number</Label>
        <Input
          id="prescription_number"
          {...register('prescription_number')}
          disabled={isSubmitting}
        />
      </div>

      <div>
        <Label htmlFor="instructions">Instructions</Label>
        <Textarea
          id="instructions"
          placeholder="Special instructions for taking this medication"
          {...register('instructions')}
          disabled={isSubmitting}
        />
      </div>

      <div>
        <Label htmlFor="notes">Notes</Label>
        <Textarea
          id="notes"
          placeholder="Additional notes"
          {...register('notes')}
          disabled={isSubmitting}
        />
      </div>

      <div className="flex justify-end space-x-2 pt-4">
        <Button type="button" variant="outline" onClick={onCancel} disabled={isSubmitting}>
          Cancel
        </Button>
        <Button type="submit" disabled={isSubmitting}>
          {isSubmitting ? 'Saving...' : 'Save Prescription'}
        </Button>
      </div>
    </form>
  );
};

export default PrescriptionForm;
