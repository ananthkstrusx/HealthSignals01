
import { useState, useEffect } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { fetchUserHealthData } from '@/services/userHealthDataService';
import { FieldAvailability } from './types';

export interface LiverRiskData {
  user_id?: string;
  age?: number;
  gender?: string;
  height?: number;
  weight?: number;
  bmi?: number;
  diabetes_mellitus?: boolean;
  dyslipidemia?: boolean;
  hypertension?: boolean;
  fatty_liver_disease?: boolean;
  liver_disease_history?: boolean;
  alcohol_consumption?: string;
  alt?: number;
  ast?: number;
  alkaline_phosphatase?: number;
  total_bilirubin?: number;
  albumin?: number;
  total_protein?: number;
  total_cholesterol?: number;
  ldl_cholesterol?: number;
  platelet_count?: number;
  [key: string]: any;
}

async function persistLiverData(userId: string, data: LiverRiskData): Promise<{success: boolean, message?: string}> {
  // Implementation would go here - for now return success
  console.log('Persisting liver data for user:', userId, data);
  return { success: true };
}

export function useLiverDataAvailability() {
  const { user } = useAuth();
  const [mandatoryFields, setMandatoryFields] = useState<FieldAvailability[]>([]);
  const [optionalFields, setOptionalFields] = useState<FieldAvailability[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const fetchData = async () => {
    if (!user?.id) return;

    setIsLoading(true);
    try {
      console.log('Fetching Liver data availability for user:', user.id);
      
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
          id: 'alt', 
          name: 'ALT', 
          required: true, 
          available: !!healthData.alt,
          value: healthData.alt,
          unit: 'U/L',
          source: 'Diagnostic Data - Laboratory Results'
        },
        { 
          id: 'ast', 
          name: 'AST', 
          required: true, 
          available: !!healthData.ast,
          value: healthData.ast,
          unit: 'U/L',
          source: 'Diagnostic Data - Laboratory Results'
        }
      ];
      
      // Build optional fields with actual user data
      const optional: FieldAvailability[] = [
        { 
          id: 'diabetes_mellitus', 
          name: 'Diabetes Mellitus', 
          required: false, 
          available: healthData.diabetes_mellitus !== undefined,
          value: healthData.diabetes_mellitus ? 'Yes' : 'No'
        },
        { 
          id: 'dyslipidemia', 
          name: 'Dyslipidemia', 
          required: false, 
          available: healthData.dyslipidemia !== undefined,
          value: healthData.dyslipidemia ? 'Yes' : 'No'
        },
        { 
          id: 'hypertension', 
          name: 'Hypertension', 
          required: false, 
          available: healthData.hypertension !== undefined,
          value: healthData.hypertension ? 'Yes' : 'No'
        },
        { 
          id: 'alcohol_consumption', 
          name: 'Alcohol Consumption', 
          required: false, 
          available: !!healthData.alcohol,
          value: healthData.alcohol
        },
        { 
          id: 'alkaline_phosphatase', 
          name: 'Alkaline Phosphatase', 
          required: false, 
          available: !!healthData.alkaline_phosphatase,
          value: healthData.alkaline_phosphatase,
          unit: 'U/L',
          source: 'Diagnostic Data - Laboratory Results'
        },
        { 
          id: 'total_bilirubin', 
          name: 'Total Bilirubin', 
          required: false, 
          available: !!healthData.total_bilirubin,
          value: healthData.total_bilirubin,
          unit: 'mg/dL',
          source: 'Diagnostic Data - Laboratory Results'
        },
        { 
          id: 'albumin', 
          name: 'Albumin', 
          required: false, 
          available: !!healthData.albumin,
          value: healthData.albumin,
          unit: 'g/dL',
          source: 'Diagnostic Data - Laboratory Results'
        },
        { 
          id: 'total_protein', 
          name: 'Total Protein', 
          required: false, 
          available: !!healthData.total_protein,
          value: healthData.total_protein,
          unit: 'g/dL',
          source: 'Diagnostic Data - Laboratory Results'
        },
        { 
          id: 'total_cholesterol', 
          name: 'Total Cholesterol', 
          required: false, 
          available: !!healthData.total_cholesterol,
          value: healthData.total_cholesterol,
          unit: 'mg/dL',
          source: 'Diagnostic Data - Laboratory Results'
        },
        { 
          id: 'ldl_cholesterol', 
          name: 'LDL Cholesterol', 
          required: false, 
          available: !!healthData.ldl_cholesterol,
          value: healthData.ldl_cholesterol,
          unit: 'mg/dL',
          source: 'Diagnostic Data - Laboratory Results'
        },
        { 
          id: 'platelet_count', 
          name: 'Platelet Count', 
          required: false, 
          available: !!healthData.platelet_count,
          value: healthData.platelet_count,
          unit: '×10³/μL',
          source: 'Diagnostic Data - Laboratory Results'
        }
      ];
      
      console.log('Liver Mandatory fields:', mandatory);
      console.log('Liver Optional fields:', optional);
      
      setMandatoryFields(mandatory);
      setOptionalFields(optional);
    } catch (error) {
      console.error('Error fetching Liver data availability:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const persistLiverDataWrapper = async (data: LiverRiskData) => {
    if (!user?.id) {
      return { success: false, message: 'User not authenticated' };
    }
    
    return await persistLiverData(user.id, data);
  };

  useEffect(() => {
    fetchData();
  }, [user?.id]);

  return {
    mandatoryFields,
    optionalFields,
    isLoading,
    refreshData: fetchData,
    persistLiverData: persistLiverDataWrapper
  };
}
