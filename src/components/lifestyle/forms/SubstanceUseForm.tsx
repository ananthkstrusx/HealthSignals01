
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
import { SubstanceUseEntry } from '../data-models';

interface SubstanceUseFormProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSubmit: (entry: Omit<SubstanceUseEntry, 'id' | 'user_id' | 'created_at' | 'updated_at'>) => Promise<boolean>;
}

const substanceTypes = [
  { value: 'tobacco', label: 'Tobacco (General)' },
  { value: 'tobacco_smoking', label: 'Tobacco (Smoking)' },
  { value: 'tobacco_chewing', label: 'Tobacco (Chewing)' },
  { value: 'alcohol', label: 'Alcohol' },
  { value: 'recreational_drugs', label: 'Recreational Drugs' },
  { value: 'prescription_misuse', label: 'Prescription Misuse' },
  { value: 'caffeine', label: 'Caffeine' },
];

const statusOptions = [
  { value: 'current', label: 'Current' },
  { value: 'past', label: 'Past' },
  { value: 'trying_to_quit', label: 'Trying to Quit' },
  { value: 'none', label: 'None' },
];

const SubstanceUseForm: React.FC<SubstanceUseFormProps> = ({
  open,
  onOpenChange,
  onSubmit,
}) => {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [selectedType, setSelectedType] = useState('');
  const [selectedStatus, setSelectedStatus] = useState('');

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm();

  const handleFormSubmit = async (data: any) => {
    if (!selectedType || !selectedStatus) return;

    setIsSubmitting(true);
    try {
      const entry: Omit<SubstanceUseEntry, 'id' | 'user_id' | 'created_at' | 'updated_at'> = {
        entry_date: data.entry_date || new Date().toISOString().split('T')[0],
        substance_type: selectedType,
        quantity: data.quantity || '',
        frequency: data.frequency || '',
        context: data.context || '',
        started_on: data.started_on || null,
        quit_on: data.quit_on || null,
        status: selectedStatus,
        notes: data.notes || '',
      };

      const success = await onSubmit(entry);
      if (success) {
        reset();
        setSelectedType('');
        setSelectedStatus('');
        onOpenChange(false);
      }
    } catch (error) {
      console.error('Error submitting substance use entry:', error);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle>Add Substance Use Entry</DialogTitle>
          <DialogDescription>
            Record your substance use history with detailed subcategories.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit(handleFormSubmit)} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label htmlFor="substance_type">Substance Type *</Label>
              <Select value={selectedType} onValueChange={setSelectedType} required>
                <SelectTrigger>
                  <SelectValue placeholder="Select substance type" />
                </SelectTrigger>
                <SelectContent>
                  {substanceTypes.map((type) => (
                    <SelectItem key={type.value} value={type.value}>
                      {type.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label htmlFor="status">Status *</Label>
              <Select value={selectedStatus} onValueChange={setSelectedStatus} required>
                <SelectTrigger>
                  <SelectValue placeholder="Select status" />
                </SelectTrigger>
                <SelectContent>
                  {statusOptions.map((status) => (
                    <SelectItem key={status.value} value={status.value}>
                      {status.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label htmlFor="quantity">Quantity</Label>
              <Input
                id="quantity"
                {...register('quantity')}
                placeholder="e.g., 1 pack/day"
              />
            </div>

            <div>
              <Label htmlFor="frequency">Frequency</Label>
              <Input
                id="frequency"
                {...register('frequency')}
                placeholder="e.g., Daily, Weekly"
              />
            </div>
          </div>

          <div>
            <Label htmlFor="entry_date">Entry Date</Label>
            <Input
              id="entry_date"
              type="date"
              {...register('entry_date')}
              defaultValue={new Date().toISOString().split('T')[0]}
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label htmlFor="started_on">Started Date</Label>
              <Input
                id="started_on"
                type="date"
                {...register('started_on')}
              />
            </div>

            <div>
              <Label htmlFor="quit_on">Quit Date</Label>
              <Input
                id="quit_on"
                type="date"
                {...register('quit_on')}
              />
            </div>
          </div>

          <div>
            <Label htmlFor="context">Context</Label>
            <Input
              id="context"
              {...register('context')}
              placeholder="e.g., Social, Stress-related"
            />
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
              {isSubmitting ? 'Adding...' : 'Add Entry'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
};

export default SubstanceUseForm;
