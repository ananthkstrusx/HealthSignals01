import { useState, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/hooks/use-toast';

export interface SeniorProfileExtended {
  id: string;
  senior_id: string;
  admission_date?: string;
  room_number?: string;
  emergency_contact_name?: string;
  emergency_contact_phone?: string;
  emergency_contact_relationship?: string;
  primary_physician?: string;
  primary_physician_phone?: string;
  insurance_provider?: string;
  insurance_policy_number?: string;
  allergies?: string[];
  chronic_conditions?: string[];
  mobility_status?: string;
  diet_restrictions?: string[];
  special_care_needs?: string;
  onboarded_by?: string;
  onboarding_completed: boolean;
  onboarding_date?: string;
  created_at: string;
  updated_at: string;
}

export interface MedicationMaster {
  id: string;
  senior_id: string;
  medication_name: string;
  dosage: string;
  frequency: string;
  route: string;
  prescribed_by?: string;
  start_date: string;
  end_date?: string;
  instructions?: string;
  side_effects?: string;
  is_active: boolean;
}

export const useSeniorOnboarding = () => {
  const { user } = useAuth();
  const { toast } = useToast();
  const [loading, setLoading] = useState(false);

  const createSeniorProfile = useCallback(async (data: Partial<SeniorProfileExtended>) => {
    if (!user) return null;

    try {
      setLoading(true);
      const { data: profile, error } = await supabase
        .from('senior_profiles_extended')
        .insert([{
          ...data,
          onboarding_date: new Date().toISOString(),
        }] as any)
        .select()
        .single();

      if (error) throw error;

      toast({
        title: 'Success',
        description: 'Senior profile created successfully',
      });

      return profile;
    } catch (error: any) {
      console.error('Error creating senior profile:', error);
      toast({
        title: 'Error',
        description: 'Failed to create senior profile',
        variant: 'destructive',
      });
      return null;
    } finally {
      setLoading(false);
    }
  }, [user, toast]);

  const updateSeniorProfile = useCallback(async (seniorId: string, data: Partial<SeniorProfileExtended>) => {
    try {
      setLoading(true);
      const { data: profile, error } = await supabase
        .from('senior_profiles_extended')
        .update(data)
        .eq('senior_id', seniorId)
        .select()
        .single();

      if (error) throw error;

      toast({
        title: 'Success',
        description: 'Senior profile updated successfully',
      });

      return profile;
    } catch (error: any) {
      console.error('Error updating senior profile:', error);
      toast({
        title: 'Error',
        description: 'Failed to update senior profile',
        variant: 'destructive',
      });
      return null;
    } finally {
      setLoading(false);
    }
  }, [toast]);

  const addMedication = useCallback(async (medication: Omit<MedicationMaster, 'id' | 'created_at' | 'updated_at'>) => {
    if (!user) return null;

    try {
      const { data, error } = await supabase
        .from('senior_medication_master')
        .insert([medication] as any)
        .select()
        .single();

      if (error) throw error;

      toast({
        title: 'Success',
        description: 'Medication added successfully',
      });

      return data;
    } catch (error: any) {
      console.error('Error adding medication:', error);
      toast({
        title: 'Error',
        description: 'Failed to add medication',
        variant: 'destructive',
      });
      return null;
    }
  }, [user, toast]);

  const uploadHealthDocument = useCallback(async (
    seniorId: string,
    file: File,
    documentType: string,
    notes?: string
  ) => {
    if (!user) return null;

    try {
      setLoading(true);

      // Upload file to storage
      const fileExt = file.name.split('.').pop();
      const fileName = `${seniorId}/${Date.now()}.${fileExt}`;
      const { error: uploadError } = await supabase.storage
        .from('health-documents')
        .upload(fileName, file);

      if (uploadError) throw uploadError;

      // Create document record
      const { data, error } = await supabase
        .from('senior_health_documents')
        .insert({
          senior_id: seniorId,
          document_name: file.name,
          document_type: documentType,
          file_path: fileName,
          file_size: file.size,
          uploaded_by: user.id,
          notes,
        })
        .select()
        .single();

      if (error) throw error;

      toast({
        title: 'Success',
        description: 'Health document uploaded successfully',
      });

      return data;
    } catch (error: any) {
      console.error('Error uploading document:', error);
      toast({
        title: 'Error',
        description: 'Failed to upload health document',
        variant: 'destructive',
      });
      return null;
    } finally {
      setLoading(false);
    }
  }, [user, toast]);

  return {
    loading,
    createSeniorProfile,
    updateSeniorProfile,
    addMedication,
    uploadHealthDocument,
  };
};
