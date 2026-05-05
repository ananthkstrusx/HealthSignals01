
import React from 'react';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { CreateThresholdFormData } from './types';
import { PARAMETER_OPTIONS, BLOOD_WORK_CATEGORIES } from '../constants/parameterOptions';

interface ParameterSelectorProps {
  formData: CreateThresholdFormData;
  setFormData: React.Dispatch<React.SetStateAction<CreateThresholdFormData>>;
}

const ParameterSelector: React.FC<ParameterSelectorProps> = ({
  formData,
  setFormData
}) => {
  const getAvailableGroups = () => {
    if (formData.parameter_type === 'blood_work' && formData.parameter_category) {
      const category = BLOOD_WORK_CATEGORIES.find(cat => cat.key === formData.parameter_category);
      return category?.groups || [];
    }
    return [];
  };

  const getAvailableTests = () => {
    if (formData.parameter_type === 'blood_work' && formData.parameter_group) {
      const category = BLOOD_WORK_CATEGORIES.find(cat => cat.key === formData.parameter_category);
      const group = category?.groups.find(grp => grp.name === formData.parameter_group);
      return group?.tests || [];
    } else if (formData.parameter_type && formData.parameter_type !== 'blood_work') {
      return PARAMETER_OPTIONS[formData.parameter_type as keyof typeof PARAMETER_OPTIONS] || [];
    }
    return [];
  };

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-2">
          <Label htmlFor="parameter_type">Parameter Category</Label>
          <Select 
            value={formData.parameter_type} 
            onValueChange={(value) => setFormData(prev => ({ 
              ...prev, 
              parameter_type: value, 
              parameter_category: '',
              parameter_group: '',
              parameter_name: '' 
            }))}
          >
            <SelectTrigger>
              <SelectValue placeholder="Select parameter category" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="blood_work">Blood Work & Laboratory</SelectItem>
              <SelectItem value="vital_signs">Vital Signs</SelectItem>
              <SelectItem value="measurements">Body Measurements</SelectItem>
              <SelectItem value="cardiac">Cardiac Parameters</SelectItem>
              <SelectItem value="metabolic">Metabolic Parameters</SelectItem>
              <SelectItem value="neurological">Neurological Parameters</SelectItem>
            </SelectContent>
          </Select>
        </div>

        {formData.parameter_type === 'blood_work' && (
          <div className="space-y-2">
            <Label htmlFor="parameter_category">Laboratory Category</Label>
            <Select 
              value={formData.parameter_category} 
              onValueChange={(value) => setFormData(prev => ({ 
                ...prev, 
                parameter_category: value,
                parameter_group: '',
                parameter_name: '' 
              }))}
            >
              <SelectTrigger>
                <SelectValue placeholder="Select lab category" />
              </SelectTrigger>
              <SelectContent>
                {BLOOD_WORK_CATEGORIES.map(category => (
                  <SelectItem key={category.key} value={category.key}>
                    {category.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        )}
      </div>

      {formData.parameter_type === 'blood_work' && formData.parameter_category && (
        <div className="space-y-2">
          <Label htmlFor="parameter_group">Laboratory Group</Label>
          <Select 
            value={formData.parameter_group} 
            onValueChange={(value) => setFormData(prev => ({ 
              ...prev, 
              parameter_group: value,
              parameter_name: '' 
            }))}
          >
            <SelectTrigger>
              <SelectValue placeholder="Select lab group" />
            </SelectTrigger>
            <SelectContent>
              {getAvailableGroups().map(group => (
                <SelectItem key={group.name} value={group.name}>
                  {group.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      )}

      <div className="space-y-2">
        <Label htmlFor="parameter_name">Specific Parameter</Label>
        <Select 
          value={formData.parameter_name} 
          onValueChange={(value) => setFormData(prev => ({ ...prev, parameter_name: value }))}
          disabled={!formData.parameter_type || (formData.parameter_type === 'blood_work' && !formData.parameter_group)}
        >
          <SelectTrigger>
            <SelectValue placeholder="Select specific parameter to monitor" />
          </SelectTrigger>
          <SelectContent>
            {getAvailableTests().map(test => (
              <SelectItem key={test} value={typeof test === 'string' ? test.toLowerCase().replace(/\s+/g, '_').replace(/[()]/g, '') : test}>
                {typeof test === 'string' ? test : test}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
    </div>
  );
};

export default ParameterSelector;
