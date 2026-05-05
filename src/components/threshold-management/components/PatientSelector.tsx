
import React from 'react';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { User } from 'lucide-react';
import { CreateThresholdFormData } from './types';

interface PatientSelectorProps {
  formData: CreateThresholdFormData;
  setFormData: React.Dispatch<React.SetStateAction<CreateThresholdFormData>>;
  patients: any[];
  selectedPatient: any;
}

const PatientSelector: React.FC<PatientSelectorProps> = ({
  formData,
  setFormData,
  patients,
  selectedPatient
}) => {
  console.log('PatientSelector - patients:', patients);
  console.log('PatientSelector - selectedPatient:', selectedPatient);

  return (
    <div className="space-y-4">
      <div className="space-y-2">
        <Label htmlFor="patient_id">Select Patient</Label>
        <Select 
          value={formData.patient_id} 
          onValueChange={(value) => setFormData(prev => ({ ...prev, patient_id: value }))}
        >
          <SelectTrigger>
            <SelectValue placeholder={
              patients.length === 0 
                ? "No patients found" 
                : "Select a patient"
            } />
          </SelectTrigger>
          <SelectContent>
            {patients.length === 0 ? (
              <SelectItem value="no-patients" disabled>
                No patients available
              </SelectItem>
            ) : (
              patients.map(patient => (
                <SelectItem key={patient.id} value={patient.id}>
                  <div className="flex items-center gap-2">
                    <User className="h-4 w-4" />
                    <span>
                      {patient.first_name || 'Unknown'} {patient.last_name || 'Patient'}
                    </span>
                    {patient.date_of_birth && (
                      <span className="text-muted-foreground text-xs">
                        (Age: {new Date().getFullYear() - new Date(patient.date_of_birth).getFullYear()})
                      </span>
                    )}
                  </div>
                </SelectItem>
              ))
            )}
          </SelectContent>
        </Select>
        
        {patients.length === 0 && (
          <p className="text-sm text-muted-foreground">
            No users with 'patient' role found. Please ensure patients are properly registered in the system.
          </p>
        )}
      </div>

      {selectedPatient && (
        <div className="bg-green-50 p-4 rounded-lg border border-green-200">
          <h4 className="font-medium text-green-900 mb-2">Patient Clinical Profile</h4>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
            <div>
              <span className="font-medium">Age:</span>
              <div className="text-green-700">
                {selectedPatient.date_of_birth 
                  ? `${new Date().getFullYear() - new Date(selectedPatient.date_of_birth).getFullYear()} years`
                  : 'Not available'}
              </div>
            </div>
            <div>
              <span className="font-medium">Gender:</span>
              <div className="text-green-700">{selectedPatient.gender || 'Not specified'}</div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default PatientSelector;
