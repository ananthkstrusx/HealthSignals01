
import React from 'react';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { AlertCircle } from 'lucide-react';
import { CreateThresholdFormData } from './types';

interface ThresholdInputsProps {
  formData: CreateThresholdFormData;
  setFormData: React.Dispatch<React.SetStateAction<CreateThresholdFormData>>;
}

const ThresholdInputs: React.FC<ThresholdInputsProps> = ({
  formData,
  setFormData
}) => {
  return (
    <div className="space-y-4">
      <div className="bg-amber-50 p-4 rounded-lg border border-amber-200">
        <div className="flex items-start gap-2">
          <AlertCircle className="h-5 w-5 text-amber-600 mt-0.5 flex-shrink-0" />
          <div>
            <h4 className="font-medium text-amber-900 mb-1">Setting Medical Thresholds</h4>
            <p className="text-sm text-amber-700">
              Set clinically appropriate ranges based on evidence-based guidelines, patient's age, gender, 
              and medical conditions. These ranges will trigger alerts for abnormal values.
            </p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-3 gap-4">
        <div className="space-y-2">
          <Label htmlFor="min_value">Minimum Threshold</Label>
          <Input
            id="min_value"
            type="number"
            step="0.01"
            value={formData.min_value}
            onChange={(e) => setFormData(prev => ({ ...prev, min_value: e.target.value }))}
            placeholder="e.g., 70"
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="max_value">Maximum Threshold</Label>
          <Input
            id="max_value"
            type="number"
            step="0.01"
            value={formData.max_value}
            onChange={(e) => setFormData(prev => ({ ...prev, max_value: e.target.value }))}
            placeholder="e.g., 120"
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="unit">Unit</Label>
          <Input
            id="unit"
            value={formData.unit}
            onChange={(e) => setFormData(prev => ({ ...prev, unit: e.target.value }))}
            placeholder="e.g., mg/dL, mmHg"
          />
        </div>
      </div>
    </div>
  );
};

export default ThresholdInputs;
