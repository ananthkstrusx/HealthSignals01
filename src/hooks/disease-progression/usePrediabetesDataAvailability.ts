
import { useState, useEffect } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { fetchUserHealthData } from '@/services/userHealthDataService';
import { supabase } from '@/integrations/supabase/client';
import { FieldAvailability } from './types';

export interface PrediabetesRiskData {
  age?: number;
  gender?: string;
  height?: number;
  weight?: number;
  bmi?: number;
  fasting_glucose?: number;
  hba1c?: number;
  family_history_diabetes?: boolean;
  physical_activity?: string;
  diet_quality?: string;
  blood_pressure?: number;
  [key: string]: any;
}

async function persistPrediabetesData(userId: string, data: PrediabetesRiskData): Promise<{success: boolean, message?: string}> {
  try {
    console.log('Persisting prediabetes data for user:', userId, data);
    
    // Map the data to match the database schema exactly, providing required fields with defaults
    const dbData = {
      user_id: userId,
      age: data.age || 0,
      gender: data.gender || '',
      bmi: data.bmi || 0,
      height: data.height || 0,
      weight: data.weight || 0,
      fasting_glucose: data.fasting_glucose || 0,
      hba1c: data.hba1c || 0,
      family_history_diabetes: data.family_history_diabetes || false,
      physical_activity: data.physical_activity || '',
      diet: data.diet_quality || '',
      systolic_bp: data.blood_pressure || 0,
      diastolic_bp: data.blood_pressure || 0,
      created_at: new Date().toISOString()
    };

    const { error } = await supabase
      .from('apollo_prediabetes_risk_data')
      .insert(dbData);

    if (error) {
      console.error('Error persisting prediabetes data:', error);
      return { success: false, message: error.message };
    }

    console.log('Prediabetes data persisted successfully');
    return { success: true };
  } catch (error) {
    console.error('Error in persistPrediabetesData:', error);
    return { success: false, message: 'An unexpected error occurred' };
  }
}

export function usePrediabetesDataAvailability() {
  const { user } = useAuth();
  const [mandatoryFields, setMandatoryFields] = useState<FieldAvailability[]>([]);
  const [optionalFields, setOptionalFields] = useState<FieldAvailability[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const fetchData = async () => {
    if (!user?.id) return;

    setIsLoading(true);
    try {
      console.log('Fetching prediabetes data availability for user:', user.id);
      
      // Get centralized health data
      const healthData = await fetchUserHealthData(user.id);

      // Build availability array for mandatory fields
      const mandatory: FieldAvailability[] = [
        { 
          id: 'age', 
          name: 'Age', 
          required: true, 
          available: !!healthData.age,
          value: healthData.age,
          unit: 'years'
        },
        { 
          id: 'gender', 
          name: 'Gender', 
          required: true, 
          available: !!healthData.gender,
          value: healthData.gender
        },
        { 
          id: 'height', 
          name: 'Height', 
          required: true, 
          available: !!healthData.height,
          value: healthData.height,
          unit: 'cm'
        },
        { 
          id: 'weight', 
          name: 'Weight', 
          required: true, 
          available: !!healthData.weight,
          value: healthData.weight,
          unit: 'kg'
        },
        { 
          id: 'bmi', 
          name: 'BMI', 
          required: true, 
          available: !!healthData.bmi,
          value: healthData.bmi,
          unit: 'kg/m²'
        },
        { 
          id: 'fasting_glucose', 
          name: 'Fasting Glucose', 
          required: true, 
          available: !!healthData.fasting_glucose,
          value: healthData.fasting_glucose,
          unit: 'mg/dL',
          source: 'Diagnostic Data - Laboratory Results'
        },
        { 
          id: 'physical_activity', 
          name: 'Physical Activity', 
          required: true, 
          available: !!healthData.physical_activity,
          value: healthData.physical_activity
        },
        { 
          id: 'diet_quality', 
          name: 'Diet Quality', 
          required: true, 
          available: !!healthData.diet,
          value: healthData.diet
        }
      ];

      // Build availability array for optional fields  
      const optional: FieldAvailability[] = [
        { 
          id: 'name', 
          name: 'Name', 
          required: false, 
          available: !!healthData.name,
          value: healthData.name
        },
        { 
          id: 'hba1c', 
          name: 'HbA1c', 
          required: false, 
          available: !!healthData.hba1c,
          value: healthData.hba1c,
          unit: '%',
          source: 'Diagnostic Data - Laboratory Results'
        },
        { 
          id: 'family_history_diabetes', 
          name: 'Family History of Diabetes', 
          required: false, 
          available: healthData.family_history_diabetes !== undefined,
          value: healthData.family_history_diabetes ? 'Yes' : 'No'
        },
        { 
          id: 'blood_pressure', 
          name: 'Blood Pressure', 
          required: false, 
          available: !!(healthData.systolic_bp && healthData.diastolic_bp),
          value: healthData.systolic_bp && healthData.diastolic_bp ? 
            `${healthData.systolic_bp}/${healthData.diastolic_bp}` : undefined,
          unit: 'mmHg'
        }
      ];
      
      console.log('Prediabetes Mandatory fields:', mandatory);
      console.log('Prediabetes Optional fields:', optional);
      
      setMandatoryFields(mandatory);
      setOptionalFields(optional);
    } catch (error) {
      console.error('Error fetching prediabetes data availability:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const persistPrediabetesDataWrapper = async (data: PrediabetesRiskData) => {
    if (!user?.id) {
      return { success: false, message: 'User not authenticated' };
    }
    
    return await persistPrediabetesData(user.id, data);
  };

  useEffect(() => {
    fetchData();
  }, [user?.id]);

  return {
    mandatoryFields,
    optionalFields,
    isLoading,
    refreshData: fetchData,
    persistPrediabetesData: persistPrediabetesDataWrapper
  };
}
