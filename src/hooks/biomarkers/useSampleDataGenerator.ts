
import { useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { convertSupabaseDataToBiomarkerReading } from './utils';
import { generateLightweightResearchBiomarkers } from '@/utils/lightweightBiomarkers';
import type { BiomarkerReading } from './types';

export const useSampleDataGenerator = (userId?: string) => {
  const generateSampleData = useCallback(async (): Promise<BiomarkerReading | null> => {
    if (!userId) return null;

    try {
      // Generate sample with Fitzpatrick scale consideration
      const fitzpatrickTypes = ['I', 'II', 'III', 'IV', 'V', 'VI'];
      const selectedFitzpatrick = fitzpatrickTypes[Math.floor(Math.random() * fitzpatrickTypes.length)];
      
      // Fitzpatrick-adjusted biomarker generation
      const fitzpatrickAdjustments = {
        'I': { hemoglobin: 0.95, temperature: 1.02, inflammation: 0.8, hydration: 0.95, bilirubin: 0.9 },
        'II': { hemoglobin: 0.97, temperature: 1.01, inflammation: 0.85, hydration: 0.97, bilirubin: 0.95 },
        'III': { hemoglobin: 1.0, temperature: 1.0, inflammation: 1.0, hydration: 1.0, bilirubin: 1.0 },
        'IV': { hemoglobin: 1.03, temperature: 0.99, inflammation: 1.1, hydration: 1.02, bilirubin: 1.05 },
        'V': { hemoglobin: 1.05, temperature: 0.98, inflammation: 1.15, hydration: 1.03, bilirubin: 1.1 },
        'VI': { hemoglobin: 1.08, temperature: 0.97, inflammation: 1.2, hydration: 1.05, bilirubin: 1.15 }
      };
      
      const fitzAdj = fitzpatrickAdjustments[selectedFitzpatrick as keyof typeof fitzpatrickAdjustments];

      // Generate ECG data
      const generateECGData = () => {
        const baseHeartRate = 60 + Math.random() * 40;
        const rhythmTypes = ['Normal Sinus Rhythm', 'Sinus Bradycardia', 'Sinus Tachycardia', 'Occasional PVC'];
        
        return {
          heart_rate: Math.round(baseHeartRate),
          rhythm_classification: rhythmTypes[Math.floor(Math.random() * rhythmTypes.length)],
          pr_interval: Math.round(120 + Math.random() * 80), // Normal: 120-200ms
          qrs_duration: Math.round(80 + Math.random() * 40), // Normal: 80-120ms
          qt_interval: Math.round(350 + Math.random() * 100), // Normal: 350-450ms
          anomalies: Math.random() > 0.8 ? ['Minor T-wave inversion'] : [],
          signal_quality: 85 + Math.random() * 15 // 85-100%
        };
      };

      const ecgData = generateECGData();
      const baseHydration = 55 + Math.random() * 20; // 55-75% range
      const baseBilirubin = 0.2 + Math.random() * 1.0; // 0.2-1.2 mg/dL range

      const sampleBiomarkers = {
        heart_rate: ecgData.heart_rate,
        respiration_rate: Math.floor(12 + Math.random() * 8),
        spO2: Math.floor(95 + Math.random() * 4),
        systolic_bp: Math.floor(110 + Math.random() * 30),
        diastolic_bp: Math.floor(70 + Math.random() * 20),
        hrv: Math.floor(30 + Math.random() * 40),
        stress_level: Math.floor(1 + Math.random() * 8),
        hemoglobin: ((12 + Math.random() * 4) * fitzAdj.hemoglobin).toFixed(2),
        hbA1c: (4.5 + Math.random() * 2.5).toFixed(2),
        total_cholesterol: Math.floor(160 + Math.random() * 80),
        blood_glucose: Math.floor(80 + Math.random() * 60),
        temperature: ((97 + Math.random() * 2) * fitzAdj.temperature).toFixed(2),
        inflammation: ((2.5 + Math.random() * 1.5) * fitzAdj.inflammation).toFixed(2),
        bilirubin: ((baseBilirubin * fitzAdj.bilirubin).toFixed(2))
      };

      const sampleVitals = {
        heart_rate: sampleBiomarkers.heart_rate,
        systolic_bp: sampleBiomarkers.systolic_bp,
        diastolic_bp: sampleBiomarkers.diastolic_bp,
        temperature: parseFloat(sampleBiomarkers.temperature),
        oxygen_saturation: sampleBiomarkers.spO2,
        respiration_rate: sampleBiomarkers.respiration_rate,
        hrv: sampleBiomarkers.hrv,
        hydration_percentage: Math.round((baseHydration * fitzAdj.hydration) * 100) / 100
      };

      const sampleRiskScores = {
        cardiovascular: Math.floor(Math.random() * 30),
        diabetes: Math.floor(Math.random() * 25),
        overall: Math.floor(Math.random() * 20)
      };

      const syntheticProfile = {
        age: 35,
        gender: 'other' as const,
        ethnicity: 'Mixed',
        fitness_level: 'moderate' as const,
        health_conditions: ['None'],
        fitzpatrick_scale: selectedFitzpatrick,
        ecg_enabled: true,
        hydration_tracking: true
      };

      // Generate lightweight research biomarkers
      const researchBiomarkers = generateLightweightResearchBiomarkers(sampleVitals);

      // Insert with proper error handling
      const insertData = {
        user_id: userId,
        biomarkers: {
          ...sampleBiomarkers,
          hemoglobin: parseFloat(sampleBiomarkers.hemoglobin),
          hbA1c: parseFloat(sampleBiomarkers.hbA1c),
          temperature: parseFloat(sampleBiomarkers.temperature),
          inflammation: parseFloat(sampleBiomarkers.inflammation),
          bilirubin: parseFloat(sampleBiomarkers.bilirubin),
          ecg_data: ecgData
        },
        vitals: sampleVitals,
        risk_scores: sampleRiskScores,
        research_biomarkers: researchBiomarkers,
        confidence_score: Math.floor(85 + Math.random() * 10),
        synthetic_profile: syntheticProfile as any,
        scan_type: 'comprehensive_rppg_ecg',
        notes: `Enhanced biomarker reading with ECG, Hydration (${sampleVitals.hydration_percentage}%), Research Biomarkers, Bilirubin (${sampleBiomarkers.bilirubin} mg/dL), and Fitzpatrick ${selectedFitzpatrick} for comprehensive health analysis`
      };

      const { data, error } = await supabase
        .from('ai_biomarker_readings')
        .insert([insertData])
        .select()
        .single();

      if (error) {
        console.error('Error generating sample data:', error);
        // Don't throw error for schema cache issues, just return null
        if (error.message?.includes('schema cache')) {
          console.log('Schema cache error detected, retrying later...');
          return null;
        }
        throw error;
      }

      // Insert risk score history with proper validation
      if (sampleRiskScores.overall >= 0 && sampleRiskScores.overall <= 100) {
        const riskEntries = [
          {
            user_id: userId,
            disease_type: 'cvd',
            risk_score: sampleRiskScores.cardiovascular || 0,
            risk_level: 'low',
            confidence_score: 92
          },
          {
            user_id: userId,
            disease_type: 'prediabetes',
            risk_score: sampleRiskScores.diabetes || 0,
            risk_level: 'low',
            confidence_score: 92
          },
          {
            user_id: userId,
            disease_type: 'overall',
            risk_score: sampleRiskScores.overall || 0,
            risk_level: 'low',
            confidence_score: 92
          }
        ];

        try {
          const { error: riskError } = await supabase
            .from('ai_risk_score_history')
            .insert(riskEntries);

          if (riskError && !riskError.message?.includes('schema cache')) {
            console.error('Error inserting risk score history:', riskError);
          }
        } catch (riskErr) {
          console.error('Risk score insertion failed:', riskErr);
          // Don't fail the entire operation for risk score errors
        }
      }

      return data ? convertSupabaseDataToBiomarkerReading(data) : null;
    } catch (error) {
      console.error('Error generating sample data:', error);
      // Return null instead of throwing for non-critical errors
      return null;
    }
  }, [userId]);

  return { generateSampleData };
};
