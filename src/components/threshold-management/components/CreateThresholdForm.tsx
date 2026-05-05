
import React from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import PatientSelector from './PatientSelector';
import ParameterSelector from './ParameterSelector';
import ThresholdInputs from './ThresholdInputs';
import { CreateThresholdFormData } from './types';

interface CreateThresholdFormProps {
  formData: CreateThresholdFormData;
  setFormData: React.Dispatch<React.SetStateAction<CreateThresholdFormData>>;
  onSubmit: (e: React.FormEvent) => void;
  loading: boolean;
  onClose: () => void;
  selectedPatient: any;
  patients: any[];
}

const CreateThresholdForm: React.FC<CreateThresholdFormProps> = ({
  formData,
  setFormData,
  onSubmit,
  loading,
  onClose,
  selectedPatient,
  patients
}) => {
  return (
    <form onSubmit={onSubmit} className="space-y-6">
      <PatientSelector
        formData={formData}
        setFormData={setFormData}
        patients={patients}
        selectedPatient={selectedPatient}
      />

      <ParameterSelector
        formData={formData}
        setFormData={setFormData}
      />

      <ThresholdInputs
        formData={formData}
        setFormData={setFormData}
      />

      <div className="space-y-2">
        <Label htmlFor="notes">Clinical Rationale</Label>
        <Textarea
          id="notes"
          value={formData.notes}
          onChange={(e) => setFormData(prev => ({ ...prev, notes: e.target.value }))}
          placeholder="Clinical rationale for this threshold, patient-specific considerations, or monitoring instructions..."
          rows={3}
        />
      </div>

      <div className="flex justify-end gap-4">
        <Button type="button" variant="outline" onClick={onClose}>
          Cancel
        </Button>
        <Button type="submit" disabled={loading}>
          {loading ? 'Creating...' : 'Set Medical Threshold'}
        </Button>
      </div>
    </form>
  );
};

export default CreateThresholdForm;
