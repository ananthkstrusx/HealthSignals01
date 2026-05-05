import { supabase } from '@/integrations/supabase/client';
import type { Database } from '@/integrations/supabase/types';

// Types for extreme biomarker detection
export interface ExtremeBiomarkerAlert {
  id: string;
  user_id: string;
  biomarker_type: string;
  measured_value: number;
  reference_min?: number;
  reference_max?: number;
  alert_severity: 'critical' | 'severe' | 'moderate' | 'mild';
  demographic_context: Record<string, any>;
  clinical_recommendations: string[];
  follow_up_required: boolean;
  alert_triggered_at: string;
  acknowledged_at?: string;
}

export interface DemographicContext {
  fitzpatrick_type: 'I' | 'II' | 'III' | 'IV' | 'V' | 'VI';
  age: number;
  ethnicity: string;
  gender: 'male' | 'female' | 'other';
  bmi?: number;
}

export interface ExtremeThresholds {
  hemoglobin: {
    critical_low: number;
    severe_low: number;
    normal_min: number;
    normal_max: number;
  };
  hba1c: {
    normal_max: number;
    severe_high: number;
    critical_high: number;
  };
}

export class ExtremeBiomarkerDetectionService {
  // Enhanced thresholds considering demographic variations
  private static getExtremeThresholds(demographic: DemographicContext): ExtremeThresholds {
    const baseThresholds: ExtremeThresholds = {
      hemoglobin: {
        critical_low: 6.0,
        severe_low: 8.0,
        normal_min: demographic.gender === 'female' ? 12.0 : 13.5,
        normal_max: demographic.gender === 'female' ? 15.5 : 17.5,
      },
      hba1c: {
        normal_max: 5.7,
        severe_high: 9.0,
        critical_high: 12.0,
      }
    };

    // Adjust for age and ethnicity
    if (demographic.age > 65) {
      baseThresholds.hemoglobin.normal_min *= 0.95; // Slightly lower normal range
      baseThresholds.hba1c.normal_max += 0.2; // Age-adjusted
    }

    // Ethnicity-specific adjustments
    if (['African', 'Caribbean', 'South Asian'].includes(demographic.ethnicity)) {
      baseThresholds.hba1c.normal_max -= 0.1; // Lower threshold for diabetes risk
    }

    return baseThresholds;
  }

  static async analyzeExtremeBiomarkers(
    userId: string,
    biomarkerData: { hemoglobin?: number; hba1c?: number },
    demographic: DemographicContext
  ): Promise<ExtremeBiomarkerAlert[]> {
    const alerts: ExtremeBiomarkerAlert[] = [];
    const thresholds = this.getExtremeThresholds(demographic);

    // Check Hemoglobin
    if (biomarkerData.hemoglobin !== undefined) {
      const hbAlert = this.checkHemoglobinExtremes(
        userId,
        biomarkerData.hemoglobin,
        thresholds.hemoglobin,
        demographic
      );
      if (hbAlert) alerts.push(hbAlert);
    }

    // Check HbA1c
    if (biomarkerData.hba1c !== undefined) {
      const hba1cAlert = this.checkHbA1cExtremes(
        userId,
        biomarkerData.hba1c,
        thresholds.hba1c,
        demographic
      );
      if (hba1cAlert) alerts.push(hba1cAlert);
    }

    // Save alerts to database
    for (const alert of alerts) {
      await this.saveExtremeAlert(alert);
    }

    return alerts;
  }

  private static checkHemoglobinExtremes(
    userId: string,
    value: number,
    thresholds: ExtremeThresholds['hemoglobin'],
    demographic: DemographicContext
  ): ExtremeBiomarkerAlert | null {
    let severity: ExtremeBiomarkerAlert['alert_severity'] | null = null;
    let recommendations: string[] = [];

    if (value <= thresholds.critical_low) {
      severity = 'critical';
      recommendations = [
        'URGENT: Immediate medical attention required',
        'Severe anemia - possible need for blood transfusion',
        'Complete blood count and iron studies needed',
        'Evaluate for underlying bleeding or chronic disease',
        'Contact emergency services if symptomatic'
      ];
    } else if (value <= thresholds.severe_low) {
      severity = 'severe';
      recommendations = [
        'Severe anemia requiring prompt medical evaluation',
        'Iron supplementation likely needed',
        'Comprehensive metabolic panel recommended',
        'Evaluate dietary iron intake and absorption',
        'Follow-up within 24-48 hours'
      ];
    }

    if (!severity) return null;

    return {
      id: crypto.randomUUID(),
      user_id: userId,
      biomarker_type: 'hemoglobin',
      measured_value: value,
      reference_min: thresholds.normal_min,
      reference_max: thresholds.normal_max,
      alert_severity: severity,
      demographic_context: demographic,
      clinical_recommendations: recommendations,
      follow_up_required: true,
      alert_triggered_at: new Date().toISOString(),
    };
  }

  private static checkHbA1cExtremes(
    userId: string,
    value: number,
    thresholds: ExtremeThresholds['hba1c'],
    demographic: DemographicContext
  ): ExtremeBiomarkerAlert | null {
    let severity: ExtremeBiomarkerAlert['alert_severity'] | null = null;
    let recommendations: string[] = [];

    if (value >= thresholds.critical_high) {
      severity = 'critical';
      recommendations = [
        'URGENT: Severe uncontrolled diabetes',
        'Immediate endocrinology consultation required',
        'Risk of diabetic ketoacidosis or complications',
        'Comprehensive diabetes management plan needed',
        'Monitor for symptoms of hyperglycemia'
      ];
    } else if (value >= thresholds.severe_high) {
      severity = 'severe';
      recommendations = [
        'Poorly controlled diabetes requiring intervention',
        'Medication adjustment likely needed',
        'Intensive glucose monitoring recommended',
        'Diabetes education and lifestyle counseling',
        'Screening for diabetic complications'
      ];
    }

    if (!severity) return null;

    return {
      id: crypto.randomUUID(),
      user_id: userId,
      biomarker_type: 'hba1c',
      measured_value: value,
      reference_min: undefined,
      reference_max: thresholds.normal_max,
      alert_severity: severity,
      demographic_context: demographic,
      clinical_recommendations: recommendations,
      follow_up_required: true,
      alert_triggered_at: new Date().toISOString(),
    };
  }

  static async saveExtremeAlert(alert: ExtremeBiomarkerAlert): Promise<boolean> {
    try {
      const { error } = await supabase
        .from('biomarker_extreme_alerts')
        .insert({
          user_id: alert.user_id,
          biomarker_type: alert.biomarker_type,
          measured_value: alert.measured_value,
          reference_min: alert.reference_min,
          reference_max: alert.reference_max,
          alert_severity: alert.alert_severity,
          demographic_context: alert.demographic_context,
          clinical_recommendations: alert.clinical_recommendations,
          follow_up_required: alert.follow_up_required,
        });

      if (error) {
        console.error('Error saving extreme alert:', error);
        return false;
      }

      return true;
    } catch (error) {
      console.error('Error in saveExtremeAlert:', error);
      return false;
    }
  }

  static async getUserExtremeAlerts(userId: string): Promise<ExtremeBiomarkerAlert[]> {
    try {
      const { data, error } = await supabase
        .from('biomarker_extreme_alerts')
        .select('*')
        .eq('user_id', userId)
        .order('alert_triggered_at', { ascending: false });

      if (error) {
        console.error('Error fetching extreme alerts:', error);
        return [];
      }

      return (data || []).map(item => ({
        id: item.id,
        user_id: item.user_id,
        biomarker_type: item.biomarker_type,
        measured_value: item.measured_value,
        reference_min: item.reference_min,
        reference_max: item.reference_max,
        alert_severity: item.alert_severity as 'critical' | 'severe' | 'moderate' | 'mild',
        demographic_context: item.demographic_context as Record<string, any>,
        clinical_recommendations: Array.isArray(item.clinical_recommendations) 
          ? item.clinical_recommendations as string[]
          : [],
        follow_up_required: item.follow_up_required,
        alert_triggered_at: item.alert_triggered_at,
        acknowledged_at: item.acknowledged_at || undefined,
      }));
    } catch (error) {
      console.error('Error in getUserExtremeAlerts:', error);
      return [];
    }
  }

  static async acknowledgeAlert(alertId: string): Promise<boolean> {
    try {
      const { error } = await supabase
        .from('biomarker_extreme_alerts')
        .update({ acknowledged_at: new Date().toISOString() })
        .eq('id', alertId);

      if (error) {
        console.error('Error acknowledging alert:', error);
        return false;
      }

      return true;
    } catch (error) {
      console.error('Error in acknowledgeAlert:', error);
      return false;
    }
  }

  // Generate enhanced synthetic data for extreme cases
  static async generateExtremeCaseTrainingData(
    userId: string,
    count: number = 1000
  ): Promise<void> {
    const syntheticData: any[] = [];
    const ethnicities = ['Caucasian', 'African', 'Asian', 'Hispanic', 'Middle Eastern', 'Native American'];
    const fitzpatrickTypes = ['I', 'II', 'III', 'IV', 'V', 'VI'];
    const ageGroups = ['18-25', '26-35', '36-45', '46-55', '56-65', '66-75', '76+'];

    for (let i = 0; i < count; i++) {
      const fitzpatrick = fitzpatrickTypes[Math.floor(Math.random() * fitzpatrickTypes.length)];
      const ageGroup = ageGroups[Math.floor(Math.random() * ageGroups.length)];
      const ethnicity = ethnicities[Math.floor(Math.random() * ethnicities.length)];
      const gender = Math.random() > 0.5 ? 'female' : 'male';
      
      // Generate extreme cases (30% of data)
      const isExtreme = Math.random() < 0.3;
      
      let hemoglobin, hba1c;
      
      if (isExtreme) {
        // Generate extreme values
        if (Math.random() > 0.5) {
          // Extreme low hemoglobin (2-8 g/dL)
          hemoglobin = 2 + Math.random() * 6;
        } else {
          // Normal-ish hemoglobin for this case
          hemoglobin = (gender === 'female' ? 12 : 13.5) + Math.random() * 3;
        }
        
        if (Math.random() > 0.5) {
          // Extreme high HbA1c (8-12%)
          hba1c = 8 + Math.random() * 4;
        } else {
          // Normal HbA1c for this case
          hba1c = 4.5 + Math.random() * 1.5;
        }
      } else {
        // Normal ranges
        hemoglobin = (gender === 'female' ? 12 : 13.5) + Math.random() * 3;
        hba1c = 4.5 + Math.random() * 1.5;
      }

      // Generate corresponding OD values with noise and demographic adjustments
      const baseOdR = 0.3 + Math.random() * 0.4;
      const baseOdG = 0.25 + Math.random() * 0.35;
      const baseOdB = 0.2 + Math.random() * 0.3;
      const baseOdY = 0.15 + Math.random() * 0.25;

      // Adjust for Fitzpatrick type (higher melanin = higher OD values)
      const melaninFactor = ['I', 'II'].includes(fitzpatrick) ? 1.0 : 
                           ['III', 'IV'].includes(fitzpatrick) ? 1.2 : 1.4;

      syntheticData.push({
        user_id: userId,
        fitzpatrick_type: fitzpatrick,
        age_group: ageGroup,
        ethnicity,
        gender,
        hemoglobin_value: hemoglobin,
        hba1c_value: hba1c,
        od_values: {
          R: baseOdR * melaninFactor,
          G: baseOdG * melaninFactor,
          B: baseOdB * melaninFactor,
          Y: baseOdY * melaninFactor,
        },
        synthetic_metadata: {
          generation_method: 'extreme_case_augmentation',
          melanin_factor: melaninFactor,
          target_biomarkers: ['hemoglobin', 'hba1c'],
        },
        is_extreme_case: isExtreme,
        pathological_context: isExtreme ? {
          hemoglobin_severity: hemoglobin < 8 ? 'severe_anemia' : 'normal',
          hba1c_severity: hba1c > 9 ? 'severe_diabetes' : 'normal',
        } : null,
      });
    }

    // Save in batches
    const batchSize = 100;
    for (let i = 0; i < syntheticData.length; i += batchSize) {
      const batch = syntheticData.slice(i, i + batchSize);
      
      try {
        const { error } = await supabase
          .from('synthetic_extreme_biomarker_data')
          .insert(batch);

        if (error) {
          console.error(`Error saving batch ${i / batchSize + 1}:`, error);
        }
      } catch (error) {
        console.error(`Error in batch ${i / batchSize + 1}:`, error);
      }
    }
  }
}