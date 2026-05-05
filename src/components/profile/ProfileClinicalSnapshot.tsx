
import React, { useState, useEffect } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { useToast } from '@/components/ui/use-toast';
import SaveButton from './components/SaveButton';
import ClinicalSection from './clinical/ClinicalSection';
import PrimaryCareProvider from './clinical/PrimaryCareProvider';

interface ProfileClinicalSnapshotProps {
  profileData: any;
  updateProfile: (data: any) => Promise<void>;
  isLoading: boolean;
}

const ProfileClinicalSnapshot: React.FC<ProfileClinicalSnapshotProps> = ({
  profileData,
  updateProfile,
  isLoading
}) => {
  const { toast } = useToast();
  const [submitting, setSubmitting] = useState(false);
  const [formData, setFormData] = useState({
    blood_glucose: '',
    blood_pressure: '',
    cholesterol: '',
    bmi: '',
    allergies: '',
    conditions: '',
    medications: '',
    smoker: 'no',
    alcohol: 'no',
    diet: '',
    exercise: '',
    primary_care_provider: {
      name: '',
      facility: '',
      contact: ''
    }
  });

  // Update form when profileData changes
  useEffect(() => {
    if (profileData?.clinical) {
      setFormData({
        blood_glucose: profileData.clinical.blood_glucose || '',
        blood_pressure: profileData.clinical.blood_pressure || '',
        cholesterol: profileData.clinical.cholesterol || '',
        bmi: profileData.bmi?.toString() || '',
        allergies: profileData.clinical.allergies || '',
        conditions: profileData.clinical.conditions || '',
        medications: profileData.clinical.medications || '',
        smoker: profileData.clinical.smoker || 'no',
        alcohol: profileData.clinical.alcohol || 'no',
        diet: profileData.clinical.diet || '',
        exercise: profileData.clinical.exercise || '',
        primary_care_provider: {
          name: profileData.clinical.primaryCareProvider?.name || '',
          facility: profileData.clinical.primaryCareProvider?.facility || '',
          contact: profileData.clinical.primaryCareProvider?.contact || ''
        }
      });
    }
  }, [profileData]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleProviderChange = (field: string, value: string) => {
    setFormData(prev => ({
      ...prev,
      primary_care_provider: {
        ...prev.primary_care_provider,
        [field]: value
      }
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    
    try {
      await updateProfile({
        ...formData
      });
      
      toast({
        title: "Success",
        description: "Clinical snapshot updated successfully",
      });
    } catch (error) {
      console.error("Error updating clinical snapshot:", error);
      toast({
        title: "Error",
        description: "Failed to update clinical snapshot",
        variant: "destructive"
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Card>
      <CardContent className="p-6">
        <form onSubmit={handleSubmit} className="space-y-6">
          <ClinicalSection
            title="Primary Care Provider"
            subtitle="Your main healthcare contact"
            formData={formData}
            handleChange={handleChange}
            isLoading={isLoading}
            submitting={submitting}
          >
            <PrimaryCareProvider
              provider={formData.primary_care_provider}
              onChange={handleProviderChange}
              isLoading={isLoading}
              submitting={submitting}
            />
          </ClinicalSection>
          
          <ClinicalSection
            title="Vital Stats"
            subtitle="Key health indicators"
            formData={formData}
            handleChange={handleChange}
            isLoading={isLoading}
            submitting={submitting}
          >
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Blood Glucose</label>
                <input
                  type="text"
                  name="blood_glucose"
                  value={formData.blood_glucose}
                  onChange={handleChange}
                  disabled={isLoading || submitting}
                  className="w-full p-2 border rounded"
                  placeholder="e.g., 90 mg/dL"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Blood Pressure</label>
                <input
                  type="text"
                  name="blood_pressure"
                  value={formData.blood_pressure}
                  onChange={handleChange}
                  disabled={isLoading || submitting}
                  className="w-full p-2 border rounded"
                  placeholder="e.g., 120/80"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Cholesterol</label>
                <input
                  type="text"
                  name="cholesterol"
                  value={formData.cholesterol}
                  onChange={handleChange}
                  disabled={isLoading || submitting}
                  className="w-full p-2 border rounded"
                  placeholder="e.g., 180 mg/dL"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">BMI</label>
                <input
                  type="text"
                  name="bmi"
                  value={formData.bmi}
                  onChange={handleChange}
                  disabled={isLoading || submitting}
                  className="w-full p-2 border rounded"
                  placeholder="e.g., 22.5"
                />
              </div>
            </div>
          </ClinicalSection>
          
          <ClinicalSection
            title="Medical"
            subtitle="Health conditions and treatments"
            formData={formData}
            handleChange={handleChange}
            isLoading={isLoading}
            submitting={submitting}
          >
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Allergies</label>
                <textarea
                  name="allergies"
                  value={formData.allergies}
                  onChange={handleChange}
                  disabled={isLoading || submitting}
                  className="w-full p-2 border rounded"
                  rows={2}
                  placeholder="List any allergies you have"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Conditions</label>
                <textarea
                  name="conditions"
                  value={formData.conditions}
                  onChange={handleChange}
                  disabled={isLoading || submitting}
                  className="w-full p-2 border rounded"
                  rows={2}
                  placeholder="List any medical conditions"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Medications</label>
                <textarea
                  name="medications"
                  value={formData.medications}
                  onChange={handleChange}
                  disabled={isLoading || submitting}
                  className="w-full p-2 border rounded"
                  rows={2}
                  placeholder="List any medications you're taking"
                />
              </div>
            </div>
          </ClinicalSection>
          
          <ClinicalSection
            title="Lifestyle"
            subtitle="Health behaviors"
            formData={formData}
            handleChange={handleChange}
            isLoading={isLoading}
            submitting={submitting}
          >
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Smoker</label>
                <select
                  name="smoker"
                  value={formData.smoker}
                  onChange={handleChange}
                  disabled={isLoading || submitting}
                  className="w-full p-2 border rounded"
                >
                  <option value="no">No</option>
                  <option value="yes">Yes</option>
                  <option value="former">Former</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Alcohol Use</label>
                <select
                  name="alcohol"
                  value={formData.alcohol}
                  onChange={handleChange}
                  disabled={isLoading || submitting}
                  className="w-full p-2 border rounded"
                >
                  <option value="no">None</option>
                  <option value="occasional">Occasional</option>
                  <option value="moderate">Moderate</option>
                  <option value="heavy">Heavy</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Diet</label>
                <input
                  type="text"
                  name="diet"
                  value={formData.diet}
                  onChange={handleChange}
                  disabled={isLoading || submitting}
                  className="w-full p-2 border rounded"
                  placeholder="e.g., Balanced, Vegetarian"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Exercise</label>
                <input
                  type="text"
                  name="exercise"
                  value={formData.exercise}
                  onChange={handleChange}
                  disabled={isLoading || submitting}
                  className="w-full p-2 border rounded"
                  placeholder="e.g., 30 min walk, 3 times per week"
                />
              </div>
            </div>
          </ClinicalSection>
          
          <SaveButton 
            isSubmitting={submitting}
            isUploading={false}
            disabled={isLoading}
          />
        </form>
      </CardContent>
    </Card>
  );
};

export default ProfileClinicalSnapshot;
