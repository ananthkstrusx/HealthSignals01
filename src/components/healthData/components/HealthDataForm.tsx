
import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Checkbox } from '@/components/ui/checkbox';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';

export interface FieldConfig {
  name: string;
  label: string;
  type: string;
  placeholder?: string;
  required?: boolean;
  step?: string;
  options?: Array<{ value: string; label: string }>;
}

export interface HealthDataFormProps {
  onSubmit: (data: any) => Promise<boolean>;
  onCancel: () => void;
  fields: FieldConfig[];
  title?: string; // Added title prop
}

const HealthDataForm: React.FC<HealthDataFormProps> = ({ 
  onSubmit, 
  onCancel, 
  fields,
  title 
}) => {
  const [formData, setFormData] = useState<Record<string, any>>({
    weight_change_unit: 'kg' // Default value
  });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleChange = (name: string, value: any) => {
    setFormData({
      ...formData,
      [name]: value
    });
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value, type } = e.target;
    setFormData({
      ...formData,
      [name]: type === 'number' ? (value ? Number(value) : '') : value
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError(null);

    try {
      const success = await onSubmit(formData);
      if (success) {
        setFormData({ weight_change_unit: 'kg' });
      } else {
        setError('Failed to save data. Please try again.');
      }
    } catch (err) {
      setError('An error occurred. Please try again.');
      console.error('Form submission error:', err);
    } finally {
      setSubmitting(false);
    }
  };

  const renderField = (field: FieldConfig) => {
    switch (field.type) {
      case 'checkbox':
        return (
          <div key={field.name} className="flex items-center space-x-2">
            <Checkbox
              id={field.name}
              checked={formData[field.name] || false}
              onCheckedChange={(checked) => handleChange(field.name, checked)}
            />
            <Label htmlFor={field.name}>{field.label}</Label>
          </div>
        );
      
      case 'select':
        return (
          <div key={field.name} className="space-y-2">
            <Label htmlFor={field.name}>{field.label}</Label>
            <Select
              value={formData[field.name] || ''}
              onValueChange={(value) => handleChange(field.name, value)}
            >
              <SelectTrigger>
                <SelectValue placeholder={field.placeholder} />
              </SelectTrigger>
              <SelectContent>
                {field.options?.map((option) => (
                  <SelectItem key={option.value} value={option.value}>
                    {option.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        );
      
      default:
        return (
          <div key={field.name} className="space-y-2">
            <Label htmlFor={field.name}>{field.label}</Label>
            <Input
              id={field.name}
              name={field.name}
              type={field.type}
              placeholder={field.placeholder}
              value={formData[field.name] || ''}
              onChange={handleInputChange}
              required={field.required}
              step={field.step}
            />
          </div>
        );
    }
  };

  // Show weight change fields only when weight_changed is true
  const filteredFields = fields.filter(field => {
    if ((field.name === 'weight_change_amount' || field.name === 'weight_change_unit') && !formData.weight_changed) {
      return false;
    }
    return true;
  });

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {title && <h3 className="text-lg font-medium">{title}</h3>}
      
      {filteredFields.map(renderField)}

      {error && <p className="text-sm text-red-500">{error}</p>}

      <div className="flex justify-end space-x-2 pt-2">
        <Button type="button" variant="outline" onClick={onCancel} disabled={submitting} className="border-united-navy text-united-navy hover:bg-united-navy/10">
          Cancel
        </Button>
        <Button type="submit" disabled={submitting} className="bg-united-navy hover:bg-united-navy-dark text-white">
          {submitting ? 'Saving...' : 'Save'}
        </Button>
      </div>
    </form>
  );
};

export default HealthDataForm;
