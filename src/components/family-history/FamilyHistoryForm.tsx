
import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { FamilyHistoryEntry, familyRelationshipOptions, statusOptions } from './data-models';

interface FamilyHistoryFormProps {
  initialValues?: Partial<FamilyHistoryEntry>;
  onSubmit: (values: Omit<FamilyHistoryEntry, 'id' | 'created_at' | 'updated_at' | 'user_id'>) => Promise<void>;
  onCancel: () => void;
  isSubmitting: boolean;
}

const FamilyHistoryForm: React.FC<FamilyHistoryFormProps> = ({
  initialValues = {},
  onSubmit,
  onCancel,
  isSubmitting
}) => {
  const [formData, setFormData] = useState<Partial<FamilyHistoryEntry>>({
    condition: '',
    relationship: '',
    status: 'active',
    age_of_onset: undefined,
    age_of_end: undefined,
    notes: '',
    ...initialValues
  });

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleNumberChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value ? parseInt(value, 10) : undefined }));
  };

  const handleSelectChange = (name: string, value: string) => {
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const submissionData = {
      condition: formData.condition || '',
      relationship: formData.relationship || '',
      status: formData.status,
      age_of_onset: formData.age_of_onset,
      age_of_end: formData.age_of_end,
      notes: formData.notes
    };
    
    await onSubmit(submissionData as Omit<FamilyHistoryEntry, 'id' | 'created_at' | 'updated_at' | 'user_id'>);
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="space-y-2">
        <label htmlFor="condition" className="block text-sm font-medium">
          Condition/Disease
        </label>
        <Input
          id="condition"
          name="condition"
          value={formData.condition || ''}
          onChange={handleInputChange}
          required
        />
      </div>

      <div className="space-y-2">
        <label htmlFor="relationship" className="block text-sm font-medium">
          Family Relationship
        </label>
        <Select
          value={formData.relationship || ''}
          onValueChange={(value) => handleSelectChange('relationship', value)}
        >
          <SelectTrigger>
            <SelectValue placeholder="Select relationship" />
          </SelectTrigger>
          <SelectContent>
            {familyRelationshipOptions.map((option) => (
              <SelectItem key={option.value} value={option.value}>
                {option.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="space-y-2">
        <label htmlFor="status" className="block text-sm font-medium">
          Status
        </label>
        <Select
          value={formData.status || ''}
          onValueChange={(value) => handleSelectChange('status', value)}
        >
          <SelectTrigger>
            <SelectValue placeholder="Select status" />
          </SelectTrigger>
          <SelectContent>
            {statusOptions.map((option) => (
              <SelectItem key={option.value} value={option.value}>
                {option.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="space-y-2">
        <label htmlFor="age_of_onset" className="block text-sm font-medium">
          Age of Onset
        </label>
        <Input
          id="age_of_onset"
          name="age_of_onset"
          type="number"
          value={formData.age_of_onset || ''}
          onChange={handleNumberChange}
        />
      </div>

      <div className="space-y-2">
        <label htmlFor="age_of_end" className="block text-sm font-medium">
          Age at End (if applicable)
        </label>
        <Input
          id="age_of_end"
          name="age_of_end"
          type="number"
          value={formData.age_of_end || ''}
          onChange={handleNumberChange}
        />
      </div>

      <div className="space-y-2">
        <label htmlFor="notes" className="block text-sm font-medium">
          Notes
        </label>
        <Textarea
          id="notes"
          name="notes"
          value={formData.notes || ''}
          onChange={handleInputChange}
          rows={3}
        />
      </div>

      <div className="flex justify-end space-x-2 pt-2">
        <Button type="button" variant="outline" onClick={onCancel} disabled={isSubmitting}>
          Cancel
        </Button>
        <Button type="submit" disabled={isSubmitting}>
          {isSubmitting ? 'Saving...' : 'Save'}
        </Button>
      </div>
    </form>
  );
};

export default FamilyHistoryForm;
