
import React, { useState, useEffect } from 'react';
import { Dialog, DialogContent } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { AlertCircle } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import DialogHeader from './components/DialogHeader';
import CreateThresholdForm from './components/CreateThresholdForm';
import { useCreateThreshold } from './hooks/useCreateThreshold';
import { CreateThresholdFormData } from './components/types';

interface CreateThresholdDialogProps {
  open: boolean;
  onClose: () => void;
  onSuccess: () => void;
  patientId?: string;
}

const CreateThresholdDialog: React.FC<CreateThresholdDialogProps> = ({
  open,
  onClose,
  onSuccess,
  patientId
}) => {
  const { user } = useAuth();
  const [formData, setFormData] = useState<CreateThresholdFormData>({
    patient_id: patientId || '',
    parameter_type: '',
    parameter_category: '',
    parameter_group: '',
    parameter_name: '',
    min_value: '',
    max_value: '',
    unit: '',
    notes: ''
  });

  const {
    patients,
    selectedPatient,
    setSelectedPatient,
    loading,
    isHealthProvider,
    fetchPatients,
    submitThreshold
  } = useCreateThreshold(onSuccess);

  useEffect(() => {
    if (open && isHealthProvider) {
      console.log('Dialog opened, fetching patients');
      fetchPatients();
    }
  }, [open, isHealthProvider]);

  useEffect(() => {
    if (formData.patient_id && patients.length > 0) {
      console.log('Setting selected patient from patients array', formData.patient_id);
      const patient = patients.find(p => p.id === formData.patient_id);
      setSelectedPatient(patient);
    }
  }, [formData.patient_id, patients]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const success = await submitThreshold(formData);
    if (success) {
      setFormData({
        patient_id: patientId || '',
        parameter_type: '',
        parameter_category: '',
        parameter_group: '',
        parameter_name: '',
        min_value: '',
        max_value: '',
        unit: '',
        notes: ''
      });
    }
  };

  if (!isHealthProvider) {
    return (
      <Dialog open={open} onOpenChange={onClose}>
        <DialogContent>
          <DialogHeader onClose={onClose} />
          <div className="text-center py-8">
            <AlertCircle className="h-12 w-12 text-red-500 mx-auto mb-4" />
            <p className="text-muted-foreground">
              Only healthcare providers (physicians and nurses) can create medical thresholds.
            </p>
            <Button onClick={onClose} className="mt-4">Close</Button>
          </div>
        </DialogContent>
      </Dialog>
    );
  }

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader onClose={onClose} />
        
        <CreateThresholdForm
          formData={formData}
          setFormData={setFormData}
          onSubmit={handleSubmit}
          loading={loading}
          onClose={onClose}
          selectedPatient={selectedPatient}
          patients={patients}
        />
      </DialogContent>
    </Dialog>
  );
};

export default CreateThresholdDialog;
