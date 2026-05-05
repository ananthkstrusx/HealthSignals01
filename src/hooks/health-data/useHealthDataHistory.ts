
import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { BloodWorkEntry, VitalSignEntry, MeasurementEntry } from '@/types/healthData';
import { useToast } from '@/components/ui/use-toast';

export const useHealthDataHistory = () => {
  const [bloodWork, setBloodWork] = useState<BloodWorkEntry[]>([]);
  const [vitalSigns, setVitalSigns] = useState<VitalSignEntry[]>([]);
  const [measurements, setMeasurements] = useState<MeasurementEntry[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const { user } = useAuth();
  const { toast } = useToast();

  const availableBloodWorkFields = ['glucose_level', 'hdl', 'ldl', 'a1c', 'total_cholesterol', 'triglycerides'];
  const availableVitalSignsFields = [
    'heart_rate', 'blood_pressure_systolic', 'blood_pressure_diastolic',
    'respiratory_rate', 'oxygen_saturation', 'temperature'
  ];
  const availableMeasurementFields = ['weight', 'height', 'bmi', 'body_fat_percentage', 'waist_circumference'];

  const fetchData = async () => {
    if (!user) return;
    
    setLoading(true);
    
    try {
      // Fetch blood work data
      const { data: bloodWorkData, error: bloodWorkError } = await supabase
        .from('blood_work')
        .select('*')
        .eq('user_id', user.id)
        .order('date', { ascending: false });
      
      if (bloodWorkError) throw bloodWorkError;
      setBloodWork(bloodWorkData || []);
      
      // Fetch vital signs data
      const { data: vitalSignsData, error: vitalSignsError } = await supabase
        .from('vital_signs')
        .select('*')
        .eq('user_id', user.id)
        .order('date', { ascending: false });
      
      if (vitalSignsError) throw vitalSignsError;
      setVitalSigns(vitalSignsData || []);
      
      // Fetch measurements data
      const { data: measurementsData, error: measurementsError } = await supabase
        .from('body_measurements')
        .select('*')
        .eq('user_id', user.id)
        .order('date', { ascending: false });
      
      if (measurementsError) throw measurementsError;
      
      // Type cast the measurements data to ensure proper types
      const typedMeasurements = (measurementsData || []).map(item => ({
        ...item,
        weight_change_unit: item.weight_change_unit as 'kg' | 'lb' | undefined
      }));
      
      setMeasurements(typedMeasurements);
      
    } catch (error: any) {
      console.error('Error fetching health data history:', error);
      toast({
        title: 'Error',
        description: `Failed to load health data: ${error.message}`,
        variant: 'destructive'
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (user) {
      fetchData();
    }
  }, [user]);

  return {
    bloodWork,
    vitalSigns,
    measurements,
    loading,
    refreshData: fetchData,
    availableBloodWorkFields,
    availableVitalSignsFields,
    availableMeasurementFields
  };
};
