
import React, { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { useToast } from '@/hooks/use-toast';
import { useActivityLogger } from '@/hooks/useActivityLogger';
import { PhysicalActivityEntry } from '../data-models';
import { physicalActivitySchema, PhysicalActivityFormData } from './schemas/physicalActivitySchema';
import PhysicalActivityFormFields from './components/PhysicalActivityFormFields';
import PhysicalActivityFormActions from './components/PhysicalActivityFormActions';

interface PhysicalActivityFormProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSubmit: (data: Omit<PhysicalActivityEntry, 'id' | 'user_id' | 'created_at' | 'updated_at'>) => Promise<boolean>;
  initialData?: PhysicalActivityEntry | null;
}

const PhysicalActivityForm: React.FC<PhysicalActivityFormProps> = ({
  open,
  onOpenChange,
  onSubmit,
  initialData
}) => {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const { toast } = useToast();
  const { log } = useActivityLogger();

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    reset,
    formState: { errors }
  } = useForm<PhysicalActivityFormData>({
    resolver: zodResolver(physicalActivitySchema),
    defaultValues: initialData ? {
      activity_date: initialData.activity_date,
      activity_type: initialData.activity_type,
      duration_minutes: initialData.duration_minutes,
      steps: initialData.steps || undefined,
      heart_rate_avg: initialData.heart_rate_avg || undefined,
      calories_burned: initialData.calories_burned || undefined,
      intensity_level: initialData.intensity_level || undefined,
      notes: initialData.notes || undefined,
    } : {
      activity_date: new Date().toISOString().split('T')[0],
      activity_type: '',
      duration_minutes: 30,
    }
  });

  const handleFormSubmit = async (data: PhysicalActivityFormData) => {
    setIsSubmitting(true);
    try {
      // Ensure all required fields are present
      const submissionData = {
        activity_date: data.activity_date,
        activity_type: data.activity_type,
        duration_minutes: data.duration_minutes,
        steps: data.steps,
        heart_rate_avg: data.heart_rate_avg,
        calories_burned: data.calories_burned,
        intensity_level: data.intensity_level,
        notes: data.notes,
        source: 'manual' as const
      };

      const success = await onSubmit(submissionData);

      if (success) {
        // Log activity
        await log(
          initialData ? 'medical_record_updated' : 'medical_record_updated',
          initialData 
            ? `Updated ${data.activity_type} activity (${data.duration_minutes} minutes)`
            : `Logged ${data.activity_type} activity (${data.duration_minutes} minutes)`,
          {
            activity_type: data.activity_type,
            duration_minutes: data.duration_minutes,
            intensity_level: data.intensity_level,
            source: 'lifestyle_tracker'
          }
        );

        toast({
          title: 'Success',
          description: initialData 
            ? 'Physical activity updated successfully'
            : 'Physical activity logged successfully'
        });
        
        reset();
        onOpenChange(false);
      }
    } catch (error) {
      console.error('Error submitting physical activity:', error);
      toast({
        title: 'Error',
        description: 'Failed to save physical activity',
        variant: 'destructive'
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleCancel = () => {
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle>
            {initialData ? 'Edit Physical Activity' : 'Log Physical Activity'}
          </DialogTitle>
        </DialogHeader>
        
        <form onSubmit={handleSubmit(handleFormSubmit)} className="space-y-4">
          <PhysicalActivityFormFields
            register={register}
            setValue={setValue}
            watch={watch}
            errors={errors}
          />
          
          <PhysicalActivityFormActions
            isSubmitting={isSubmitting}
            initialData={initialData}
            onCancel={handleCancel}
          />
        </form>
      </DialogContent>
    </Dialog>
  );
};

export default PhysicalActivityForm;
