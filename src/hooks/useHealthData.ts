
import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';

// Define type for health data entries
interface HealthDataEntry {
  id: string;
  user_id: string;
  height?: number;
  weight?: number;
  waist_circumference?: number;
  body_fat_percentage?: number;
  bmi?: number;
  weight_changed?: boolean;
  weight_change_amount?: number;
  weight_change_unit?: 'kg' | 'lb';
  date: string;
  created_at?: string;
  updated_at?: string;
}

export function useHealthData(targetUserId?: string) {
  const { user } = useAuth();
  const effectiveUserId = targetUserId || user?.id;
  const [measurements, setMeasurements] = useState<HealthDataEntry[]>([]);
  const [loading, setLoading] = useState<boolean>(true);

  // Fetch measurements
  useEffect(() => {
    if (effectiveUserId) {
      fetchMeasurements();
    }
  }, [effectiveUserId]);

  const fetchMeasurements = async () => {
    if (!effectiveUserId) return;
    
    try {
      setLoading(true);
      const { data, error } = await supabase
        .from('body_measurements')
        .select('*')
        .eq('user_id', effectiveUserId)
        .order('date', { ascending: false });
        
      if (error) throw error;
      
      // Type cast the data to ensure proper types
      const typedData = (data || []).map(item => ({
        ...item,
        weight_change_unit: item.weight_change_unit as 'kg' | 'lb' | undefined
      }));
      
      setMeasurements(typedData);
    } catch (error) {
      console.error('Error fetching measurements:', error);
    } finally {
      setLoading(false);
    }
  };

  // Add a measurement
  const addMeasurement = async (measurement: Omit<HealthDataEntry, 'id' | 'user_id'>) => {
    if (!effectiveUserId) return;
    
    try {
      // Calculate BMI if height and weight are provided
      let bmi = undefined;
      if (measurement.height && measurement.weight) {
        bmi = calculateBMI(measurement.weight, measurement.height);
      }
      
      // Add user_id and bmi to the measurement
      const newMeasurement = {
        ...measurement,
        bmi,
        user_id: effectiveUserId,
        // Ensure weight change fields are properly handled
        weight_changed: measurement.weight_changed || false,
        weight_change_amount: measurement.weight_changed ? measurement.weight_change_amount : null,
        weight_change_unit: measurement.weight_changed ? (measurement.weight_change_unit || 'kg') : null
      };
      
      const { data, error } = await supabase
        .from('body_measurements')
        .insert([newMeasurement])
        .select();
        
      if (error) throw error;
      
      // Type cast the returned data
      const typedData = data[0] ? {
        ...data[0],
        weight_change_unit: data[0].weight_change_unit as 'kg' | 'lb' | undefined
      } : null;
      
      if (typedData) {
        setMeasurements(prev => [typedData, ...prev]);
      }
      return true;
    } catch (error) {
      console.error('Error adding measurement:', error);
      return false;
    }
  };

  // Calculate BMI
  const calculateBMI = (weight: number, height: number): number => {
    // Height in meters (converting from cm)
    const heightInMeters = height / 100;
    // BMI = weight (kg) / height² (m)
    return parseFloat((weight / (heightInMeters * heightInMeters)).toFixed(1));
  };

  return {
    measurements,
    loading,
    addMeasurement,
    fetchMeasurements
  };
}
