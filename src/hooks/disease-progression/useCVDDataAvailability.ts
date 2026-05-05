
import { useState, useEffect } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { fetchUserHealthData } from '@/services/userHealthDataService';
import { persistCVDData } from '@/services/cvdDataService';
import { FieldAvailability } from './types';

export interface CVDRiskData {
  user_id?: string;
  age?: number;
  gender?: string;
  height?: number;
  weight?: number;
  bmi?: number;
  systolic_bp?: number;
  diastolic_bp?: number;
  heart_rate?: number;
  physical_activity?: string;
  smoking?: boolean;
  chewing_tobacco?: boolean;
  diet?: string;
  alcohol?: string;
  diabetes_mellitus?: boolean;
  hypertension?: boolean;
  dyslipidemia?: boolean;
  previous_heart_disease?: boolean;
  family_history_heart_disease?: boolean;
  [key: string]: any;
}

export function useCVDDataAvailability() {
  const { user } = useAuth();
  const [mandatoryFields, setMandatoryFields] = useState<FieldAvailability[]>([]);
  const [optionalFields, setOptionalFields] = useState<FieldAvailability[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [cvdData, setCvdData] = useState<any[]>([]);

  const fetchData = async () => {
    if (!user?.id) return;

    setIsLoading(true);
    try {
      console.log('Fetching CVD data availability for user:', user.id);
      
      // Get centralized health data
      const healthData = await fetchUserHealthData(user.id);
      
      // Build mandatory fields with actual user data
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
          id: 'systolic_bp', 
          name: 'Systolic BP', 
          required: true, 
          available: !!healthData.systolic_bp,
          value: healthData.systolic_bp,
          unit: 'mmHg'
        },
        { 
          id: 'diastolic_bp', 
          name: 'Diastolic BP', 
          required: true, 
          available: !!healthData.diastolic_bp,
          value: healthData.diastolic_bp,
          unit: 'mmHg'
        },
        { 
          id: 'heart_rate', 
          name: 'Heart Rate', 
          required: true, 
          available: !!healthData.heart_rate,
          value: healthData.heart_rate,
          unit: 'bpm'
        }
      ];
      
      // Build optional fields with actual user data
      const optional: FieldAvailability[] = [
        { 
          id: 'physical_activity', 
          name: 'Physical Activity', 
          required: false, 
          available: !!healthData.physical_activity,
          value: healthData.physical_activity
        },
        { 
          id: 'smoking', 
          name: 'Smoking Status', 
          required: false, 
          available: healthData.smoking !== undefined,
          value: healthData.smoking ? 'Yes' : 'No'
        },
        { 
          id: 'diet', 
          name: 'Diet', 
          required: false, 
          available: !!healthData.diet,
          value: healthData.diet
        },
        { 
          id: 'alcohol', 
          name: 'Alcohol Consumption', 
          required: false, 
          available: !!healthData.alcohol,
          value: healthData.alcohol
        },
        { 
          id: 'diabetes_mellitus', 
          name: 'Diabetes Mellitus', 
          required: false, 
          available: healthData.diabetes_mellitus !== undefined,
          value: healthData.diabetes_mellitus ? 'Yes' : 'No'
        },
        { 
          id: 'hypertension', 
          name: 'Hypertension', 
          required: false, 
          available: healthData.hypertension !== undefined,
          value: healthData.hypertension ? 'Yes' : 'No'
        },
        { 
          id: 'dyslipidemia', 
          name: 'Dyslipidemia', 
          required: false, 
          available: healthData.dyslipidemia !== undefined,
          value: healthData.dyslipidemia ? 'Yes' : 'No'
        },
        { 
          id: 'family_history_heart_disease', 
          name: 'Family History of Heart Disease', 
          required: false, 
          available: healthData.family_history_heart_disease !== undefined,
          value: healthData.family_history_heart_disease ? 'Yes' : 'No'
        }
      ];
      
      console.log('CVD Mandatory fields:', mandatory);
      console.log('CVD Optional fields:', optional);
      
      setMandatoryFields(mandatory);
      setOptionalFields(optional);
      setCvdData([healthData]);
    } catch (error) {
      console.error('Error fetching CVD data availability:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const persistCVDDataWrapper = async (data: CVDRiskData) => {
    if (!user?.id) {
      console.error('User not authenticated for CVD data persistence');
      return { success: false, message: 'User not authenticated' };
    }
    
    try {
      console.log('Persisting CVD data for user:', user.id, 'with data:', data);
      
      // Ensure user_id is set
      const dataWithUserId = {
        ...data,
        user_id: user.id
      };
      
      const result = await persistCVDData(user.id, dataWithUserId);
      console.log('CVD data persistence result:', result);
      return result;
    } catch (error) {
      console.error('Error in CVD data persistence wrapper:', error);
      return { success: false, message: 'Failed to persist CVD data' };
    }
  };

  useEffect(() => {
    fetchData();
  }, [user?.id]);

  return {
    mandatoryFields,
    optionalFields,
    isLoading,
    cvdData,
    refreshData: fetchData,
    persistCVDData: persistCVDDataWrapper
  };
}
