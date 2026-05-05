
import { supabase } from '@/integrations/supabase/client';

export interface HypertensionSyntheticDataPoint {
  // Input features
  hr: number;
  hrv_sdnn: number;
  hrv_rmssd: number;
  waveform_entropy: number;
  pulse_interval: number;
  rise_time: number;
  skewness: number;
  kurtosis: number;
  ptt_proxy: number;
  
  // Additional demographic/clinical features
  age: number;
  gender: 'male' | 'female';
  bmi: number;
  smoking_status: 'never' | 'former' | 'current';
  exercise_level: 'low' | 'moderate' | 'high';
  
  // Target variables
  sbp: number;
  dbp: number;
  hypertensive_crisis: boolean;
  
  // Metadata
  data_source: 'synthetic' | 'real';
  fitzpatrick_type: string;
  skin_tone_compensation: number;
  light_condition: 'low' | 'medium' | 'high';
}

export class HypertensionSyntheticDataService {
  static generateSyntheticHypertensionData(count: number, hypertensiveRatio: number = 0.3): HypertensionSyntheticDataPoint[] {
    const data: HypertensionSyntheticDataPoint[] = [];
    const hypertensiveCount = Math.floor(count * hypertensiveRatio);
    
    for (let i = 0; i < count; i++) {
      const isHypertensive = i < hypertensiveCount;
      const age = Math.random() * 50 + 30; // 30-80 years
      const gender = Math.random() > 0.5 ? 'male' : 'female';
      const bmi = Math.random() * 15 + 20; // 20-35 BMI
      
      // Generate features with hypertension bias
      const baseHR = isHypertensive ? 
        Math.random() * 30 + 80 : // 80-110 for hypertensive
        Math.random() * 25 + 60;  // 60-85 for normal
      
      const hrvBias = isHypertensive ? 0.7 : 1.0; // Reduced HRV for hypertensive
      const hrvSDNN = (Math.random() * 30 + 25) * hrvBias;
      const hrvRMSSD = (Math.random() * 25 + 20) * hrvBias;
      
      // Generate synthetic BP values
      let sbp: number, dbp: number;
      if (isHypertensive) {
        // Generate high BP values (Stage 2 HTN and Crisis)
        if (Math.random() < 0.4) {
          // Hypertensive crisis (20% of hypertensive cases)
          sbp = Math.random() * 40 + 180; // 180-220
          dbp = Math.random() * 30 + 100; // 100-130
        } else {
          // Stage 2 hypertension
          sbp = Math.random() * 20 + 160; // 160-180
          dbp = Math.random() * 20 + 90;  // 90-110
        }
      } else {
        // Normal to Stage 1
        sbp = Math.random() * 40 + 110; // 110-150
        dbp = Math.random() * 25 + 70;  // 70-95
      }
      
      const hypertensiveCrisis = sbp >= 180 || dbp >= 120;
      
      // Generate correlated features
      const pulseInterval = 60000 / baseHR; // ms
      const riseTime = isHypertensive ? 
        Math.random() * 50 + 120 : // Slower rise for hypertensive
        Math.random() * 40 + 80;
      
      const dataPoint: HypertensionSyntheticDataPoint = {
        hr: baseHR,
        hrv_sdnn: hrvSDNN,
        hrv_rmssd: hrvRMSSD,
        waveform_entropy: Math.random() * 2 + 1,
        pulse_interval: pulseInterval,
        rise_time: riseTime,
        skewness: Math.random() * 2 - 1,
        kurtosis: Math.random() * 3 + 1,
        ptt_proxy: Math.random() * 100 + 200,
        age: age,
        gender: gender,
        bmi: bmi,
        smoking_status: ['never', 'former', 'current'][Math.floor(Math.random() * 3)] as any,
        exercise_level: ['low', 'moderate', 'high'][Math.floor(Math.random() * 3)] as any,
        sbp: Math.round(sbp),
        dbp: Math.round(dbp),
        hypertensive_crisis: hypertensiveCrisis,
        data_source: 'synthetic',
        fitzpatrick_type: ['I', 'II', 'III', 'IV', 'V', 'VI'][Math.floor(Math.random() * 6)],
        skin_tone_compensation: Math.random() * 0.3 + 0.85,
        light_condition: ['low', 'medium', 'high'][Math.floor(Math.random() * 3)] as any
      };
      
      data.push(dataPoint);
    }
    
    return data;
  }
  
  static async saveHypertensionTrainingData(data: HypertensionSyntheticDataPoint[]): Promise<boolean> {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('User not authenticated');

      // Transform data for database storage - using existing columns only
      const dbRecords = data.map(point => ({
        user_id: user.id,
        fitzpatrick_scale: point.fitzpatrick_type as any,
        age: Math.round(point.age),
        gender: point.gender,
        ethnicity: 'synthetic_mixed',
        height_cm: Math.random() * 30 + 160,
        weight_kg: (point.bmi * Math.pow((Math.random() * 30 + 160) / 100, 2)),
        heart_rate: Math.round(point.hr),
        blood_pressure_systolic: point.sbp,
        blood_pressure_diastolic: point.dbp,
        spo2: Math.random() * 5 + 95,
        respiratory_rate: Math.random() * 5 + 12,
        temperature_celsius: Math.random() * 2 + 36.5,
        hrv_rmssd: point.hrv_rmssd,
        hydration_percentage: Math.random() * 20 + 60,
        fatigue_percentage: Math.random() * 30 + 20,
        hemoglobin: Math.random() * 4 + 12,
        hba1c: Math.random() * 2 + 5,
        total_cholesterol: Math.random() * 80 + 150,
        hdl_cholesterol: Math.random() * 30 + 40,
        ldl_cholesterol: Math.random() * 50 + 70,
        triglycerides: Math.random() * 100 + 80,
        glucose: Math.random() * 50 + 80,
        bilirubin: Math.random() * 0.8 + 0.3,
        creatinine: Math.random() * 0.5 + 0.6,
        has_cardiac_condition: point.hypertensive_crisis,
        has_cardiovascular_condition: point.sbp >= 160 || point.dbp >= 90,
        has_diabetes: false,
        has_hypertension: point.sbp >= 140 || point.dbp >= 90,
        lifestyle_score: Math.floor(Math.random() * 5 + 5),
        diet_nutrition_score: Math.floor(Math.random() * 5 + 5),
        training_metadata: {
          generated_for: 'hypertension_detection',
          skin_tone_compensation: point.skin_tone_compensation,
          light_condition: point.light_condition,
          hypertension_focus: true,
          crisis_risk: point.hypertensive_crisis,
          training_features: {
            hr: point.hr,
            hrv_sdnn: point.hrv_sdnn,
            hrv_rmssd: point.hrv_rmssd,
            pulse_interval: point.pulse_interval,
            rise_time: point.rise_time,
            waveform_entropy: point.waveform_entropy
          }
        }
      }));

      const { error } = await supabase
        .from('synthetic_biomarker_training_data')
        .insert(dbRecords);

      if (error) {
        console.error('Error saving hypertension training data:', error);
        return false;
      }

      return true;
    } catch (error) {
      console.error('Error in saveHypertensionTrainingData:', error);
      return false;
    }
  }

  static async getHypertensionTrainingStats() {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return null;

      const { data, error } = await supabase
        .from('synthetic_biomarker_training_data')
        .select('training_metadata, blood_pressure_systolic, blood_pressure_diastolic')
        .eq('user_id', user.id)
        .not('training_metadata', 'is', null);

      if (error) {
        console.error('Error fetching training stats:', error);
        return null;
      }

      const stats = {
        total_samples: data?.length || 0,
        normal_bp: 0,
        stage1_htn: 0,
        stage2_htn: 0,
        crisis: 0,
        hypertension_focused: 0
      };

      data?.forEach(record => {
        const sbp = record.blood_pressure_systolic;
        const dbp = record.blood_pressure_diastolic;
        
        // Properly type cast the JSON metadata
        const metadata = record.training_metadata as any;
        if (metadata?.hypertension_focus) {
          stats.hypertension_focused++;
        }
        
        if (sbp >= 180 || dbp >= 120) {
          stats.crisis++;
        } else if (sbp >= 160 || dbp >= 100) {
          stats.stage2_htn++;
        } else if (sbp >= 140 || dbp >= 90) {
          stats.stage1_htn++;
        } else {
          stats.normal_bp++;
        }
      });

      return stats;
    } catch (error) {
      console.error('Error getting training stats:', error);
      return null;
    }
  }
}
