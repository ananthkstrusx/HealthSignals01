import { supabase } from '@/integrations/supabase/client';
import { faker } from '@faker-js/faker';

export interface SyntheticDataOptions {
  userId: string;
  dataType: string;
  count?: number;
  dateRange?: { start: Date; end: Date };
}

export class SyntheticDataService {
  private static readonly SYNTHETIC_MARKER = 'synthetic_data_generated';

  // Check if real data exists for a specific table/user
  private static async hasRealData(tableName: string, userId: string): Promise<boolean> {
    try {
      const { data, error } = await supabase
        .from(tableName as any)
        .select('id, created_at')
        .eq('user_id', userId)
        .not('notes', 'like', `%${this.SYNTHETIC_MARKER}%`)
        .limit(1);

      if (error) return false;
      return (data && data.length > 0) || false;
    } catch (error) {
      console.error(`Error checking real data for ${tableName}:`, error);
      return false;
    }
  }

  // Remove synthetic data when real data exists
  private static async removeSyntheticData(tableName: string, userId: string): Promise<void> {
    try {
      await supabase
        .from(tableName as any)
        .delete()
        .eq('user_id', userId)
        .like('notes', `%${this.SYNTHETIC_MARKER}%`);
    } catch (error) {
      console.error(`Error removing synthetic data from ${tableName}:`, error);
    }
  }

  // Generate synthetic biomarker readings
  static async generateBiomarkerReadings(userId: string): Promise<void> {
    if (await this.hasRealData('ai_biomarker_readings', userId)) {
      await this.removeSyntheticData('ai_biomarker_readings', userId);
      return;
    }

    const readings = [];
    for (let i = 0; i < 7; i++) {
      const date = new Date();
      date.setDate(date.getDate() - i);
      
      readings.push({
        user_id: userId,
        scan_date: date.toISOString(),
        vitals: {
          heart_rate: faker.number.int({ min: 60, max: 100 }),
          systolic_bp: faker.number.int({ min: 110, max: 140 }),
          diastolic_bp: faker.number.int({ min: 70, max: 90 }),
          respiration_rate: faker.number.int({ min: 12, max: 20 }),
          temperature: faker.number.float({ min: 96.8, max: 99.1, fractionDigits: 1 }),
          oxygen_saturation: faker.number.int({ min: 95, max: 100 })
        },
        biomarkers: {
          hemoglobin: faker.number.float({ min: 12, max: 16, fractionDigits: 1 }),
          hbA1c: faker.number.float({ min: 4.0, max: 6.5, fractionDigits: 1 }),
          total_cholesterol: faker.number.int({ min: 150, max: 250 }),
          blood_glucose: faker.number.int({ min: 70, max: 120 }),
          vitamin_d: faker.number.int({ min: 20, max: 50 }),
          iron: faker.number.int({ min: 50, max: 150 })
        },
        risk_scores: {
          cardiovascular: faker.number.int({ min: 5, max: 25 }),
          diabetes: faker.number.int({ min: 5, max: 20 }),
          overall: faker.number.int({ min: 10, max: 30 })
        },
        confidence_score: faker.number.int({ min: 85, max: 98 }),
        notes: `${this.SYNTHETIC_MARKER} - Sample biomarker reading`
      });
    }

    try {
      await supabase.from('ai_biomarker_readings').insert(readings);
    } catch (error) {
      console.error('Error inserting biomarker readings:', error);
    }
  }

  // Generate synthetic AI health scores
  static async generateAIHealthScores(userId: string): Promise<void> {
    if (await this.hasRealData('ai_health_scores', userId)) {
      await this.removeSyntheticData('ai_health_scores', userId);
      return;
    }

    const healthScores = [];
    for (let i = 0; i < 5; i++) {
      const date = new Date();
      date.setDate(date.getDate() - i * 3);
      
      // Generate realistic health score data
      const stressLevel = faker.number.int({ min: 15, max: 85 });
      const heartRisk = faker.number.int({ min: 10, max: 60 });
      const diabetesRisk = faker.number.int({ min: 5, max: 45 });
      const overallScore = Math.round((100 - stressLevel * 0.3 - heartRisk * 0.4 - diabetesRisk * 0.3) * 10) / 10;

      healthScores.push({
        user_id: userId,
        created_at: date.toISOString(),
        stress_level: stressLevel,
        stress_confidence_score: faker.number.int({ min: 80, max: 95 }),
        hrv_patterns: {
          time_domain: {
            sdnn: faker.number.float({ min: 40, max: 80, fractionDigits: 1 }),
            rmssd: faker.number.float({ min: 25, max: 60, fractionDigits: 1 }),
            lfHfRatio: faker.number.float({ min: 0.8, max: 4.2, fractionDigits: 2 })
          },
          frequency_domain: {
            lf_power: faker.number.int({ min: 600, max: 1200 }),
            hf_power: faker.number.int({ min: 200, max: 600 }),
            total_power: faker.number.int({ min: 800, max: 1800 })
          }
        },
        sns_pns_balance: {
          sympathetic: faker.number.float({ min: 30, max: 70, fractionDigits: 1 }),
          parasympathetic: faker.number.float({ min: 30, max: 70, fractionDigits: 1 }),
          balance: faker.helpers.arrayElement(['sympathetic_dominant', 'parasympathetic_dominant', 'balanced'])
        },
        lstm_cnn_model_output: {
          model_version: "UBFC_Phys_v2.1",
          temporal_patterns: { rhythm_consistency: faker.number.float({ min: 0.7, max: 0.95, fractionDigits: 2 }) },
          attention_weights: Array.from({ length: 10 }, () => faker.number.float({ min: 0, max: 1, fractionDigits: 3 }))
        },
        heart_disease_risk_score: heartRisk,
        heart_disease_confidence: faker.number.int({ min: 78, max: 92 }),
        hrv_metrics: {
          sdnn: faker.number.float({ min: 40, max: 80, fractionDigits: 1 }),
          rmssd: faker.number.float({ min: 25, max: 60, fractionDigits: 1 }),
          lfHfRatio: faker.number.float({ min: 0.8, max: 4.2, fractionDigits: 2 }),
          meanHR: faker.number.int({ min: 60, max: 100 })
        },
        arrhythmia_detection: {
          detected: faker.datatype.boolean({ probability: 0.15 }),
          type: faker.helpers.arrayElement(['normal', 'atrial_fibrillation', 'premature_beats']),
          confidence: faker.number.int({ min: 70, max: 95 })
        },
        transformer_model_output: {
          model_version: "CardioTransformer_v3.2",
          risk_factors: faker.helpers.arrayElements(['Low HRV', 'Autonomic Imbalance', 'Irregular Rhythm'], { min: 0, max: 2 }),
          attention_maps: Array.from({ length: 10 }, () => faker.number.float({ min: 0, max: 1, fractionDigits: 3 }))
        },
        ecg_calibration_data: {
          ground_truth_correlation: faker.number.float({ min: 0.8, max: 0.95, fractionDigits: 2 }),
          quality_score: faker.number.int({ min: 80, max: 95 })
        },
        diabetes_risk_score: diabetesRisk,
        diabetes_confidence: faker.number.int({ min: 76, max: 90 }),
        pulse_wave_variability: {
          pulse_pressure_variation: faker.number.float({ min: 8, max: 20, fractionDigits: 1 }),
          pulse_wave_velocity: faker.number.float({ min: 7, max: 12, fractionDigits: 1 }),
          augmentation_index: faker.number.float({ min: 15, max: 35, fractionDigits: 1 })
        },
        microvascular_patterns: {
          vessel_density: faker.number.float({ min: 0.6, max: 0.9, fractionDigits: 2 }),
          perfusion_index: faker.number.float({ min: 1.5, max: 4, fractionDigits: 1 }),
          capillary_refill: faker.number.float({ min: 2, max: 4, fractionDigits: 1 })
        },
        gan_discriminator_output: {
          model_version: "MultiDomain_GAN_v1.8",
          discriminator_score: faker.number.float({ min: 0.7, max: 0.95, fractionDigits: 2 }),
          vascular_health_index: faker.number.float({ min: 0.6, max: 0.95, fractionDigits: 2 })
        },
        adaptive_risk_factors: {
          clinical_trial_calibration: { trial_data_correlation: faker.number.float({ min: 0.85, max: 0.95, fractionDigits: 2 }) },
          population_adjustments: { age_adjustment: faker.number.float({ min: 0.9, max: 1.2, fractionDigits: 2 }) }
        },
        model_explainability: {
          stress_contributors: stressLevel > 60 ? ['High sympathetic activity detected', 'Autonomic imbalance'] : ['Normal stress patterns'],
          cardiac_risk_drivers: heartRisk > 40 ? ['Elevated cardiovascular risk indicators'] : ['Normal cardiac indicators'],
          diabetes_indicators: diabetesRisk > 30 ? ['Vascular health indicators suggest monitoring'] : ['Normal vascular patterns'],
          transparency_score: 95
        },
        risk_assessment_reasoning: {
          model_confidence: faker.number.float({ min: 0.8, max: 0.95, fractionDigits: 2 }),
          explanation_quality: 'high'
        },
        federated_learning_metadata: {
          model_updates: {
            last_update: date.toISOString(),
            model_improvements: faker.number.float({ min: 0.01, max: 0.08, fractionDigits: 3 }),
            participation_nodes: faker.number.int({ min: 1000, max: 1500 })
          },
          contribution_score: faker.number.int({ min: 70, max: 100 }),
          privacy_preserved: true,
          local_model_version: "FL_v2.3"
        },
        overall_health_score: overallScore,
        raw_rppg_data: {
          signal_quality: faker.number.int({ min: 80, max: 95 }),
          sample_count: faker.number.int({ min: 800, max: 1200 })
        },
        processing_metadata: {
          processing_time_ms: faker.number.int({ min: 2000, max: 8000 }),
          model_versions: {
            stress: "UBFC_Phys_v2.1",
            cardiac: "CardioTransformer_v3.2",
            diabetes: "MultiDomain_GAN_v1.8"
          }
        }
      });
    }

    try {
      await supabase.from('ai_health_scores').insert(healthScores);
    } catch (error) {
      console.error('Error inserting AI health scores:', error);
    }
  }

  // Generate synthetic medication data
  static async generateMedications(userId: string): Promise<void> {
    if (await this.hasRealData('medications', userId)) {
      await this.removeSyntheticData('medications', userId);
      return;
    }

    const medications = [
      {
        user_id: userId,
        name: 'Lisinopril',
        dosage: '10mg',
        frequency: 'Once daily',
        start_date: new Date(Date.now() - 365 * 24 * 60 * 60 * 1000).toISOString(),
        active: true,
        notes: `${this.SYNTHETIC_MARKER} - For blood pressure control`
      },
      {
        user_id: userId,
        name: 'Metformin',
        dosage: '500mg',
        frequency: 'Twice daily',
        start_date: new Date(Date.now() - 180 * 24 * 60 * 60 * 1000).toISOString(),
        active: true,
        notes: `${this.SYNTHETIC_MARKER} - For blood sugar control`
      }
    ];

    try {
      await supabase.from('medications').insert(medications);
    } catch (error) {
      console.error('Error inserting medications:', error);
    }
  }

  // Generate synthetic family history
  static async generateFamilyHistory(userId: string): Promise<void> {
    if (await this.hasRealData('family_history', userId)) {
      await this.removeSyntheticData('family_history', userId);
      return;
    }

    const familyHistory = [
      {
        user_id: userId,
        relationship: 'Mother',
        condition: 'Hypertension',
        notes: `${this.SYNTHETIC_MARKER} - Diagnosed at age 55`
      },
      {
        user_id: userId,
        relationship: 'Father',
        condition: 'Diabetes Type 2',
        notes: `${this.SYNTHETIC_MARKER} - Diagnosed at age 48`
      }
    ];

    try {
      await supabase.from('family_history').insert(familyHistory);
    } catch (error) {
      console.error('Error inserting family history:', error);
    }
  }

  // Generate synthetic allergies
  static async generateAllergies(userId: string): Promise<void> {
    if (await this.hasRealData('allergies', userId)) {
      await this.removeSyntheticData('allergies', userId);
      return;
    }

    const allergies = [
      {
        user_id: userId,
        type: 'medication',
        name: 'Penicillin',
        severity: 'moderate',
        reaction: 'Rash, itching',
        status: 'Active',
        notes: `${this.SYNTHETIC_MARKER} - Discovered in childhood`
      },
      {
        user_id: userId,
        type: 'food',
        name: 'Shellfish',
        severity: 'severe',
        reaction: 'Anaphylaxis',
        status: 'Active',
        notes: `${this.SYNTHETIC_MARKER} - Avoid all shellfish`
      }
    ];

    try {
      await supabase.from('allergies').insert(allergies);
    } catch (error) {
      console.error('Error inserting allergies:', error);
    }
  }

  // Generate synthetic vital signs
  static async generateVitalSigns(userId: string): Promise<void> {
    if (await this.hasRealData('vital_signs', userId)) {
      await this.removeSyntheticData('vital_signs', userId);
      return;
    }

    const vitals = [];
    for (let i = 0; i < 10; i++) {
      const date = new Date();
      date.setDate(date.getDate() - i * 3);
      
      vitals.push({
        user_id: userId,
        date: date.toISOString().split('T')[0],
        heart_rate: faker.number.int({ min: 60, max: 100 }),
        blood_pressure_systolic: faker.number.int({ min: 110, max: 140 }),
        blood_pressure_diastolic: faker.number.int({ min: 70, max: 90 }),
        respiratory_rate: faker.number.int({ min: 12, max: 20 }),
        temperature: faker.number.float({ min: 96.8, max: 99.1, fractionDigits: 1 }),
        oxygen_saturation: faker.number.int({ min: 95, max: 100 }),
        notes: `${this.SYNTHETIC_MARKER} - Routine check`
      });
    }

    try {
      await supabase.from('vital_signs').insert(vitals);
    } catch (error) {
      console.error('Error inserting vital signs:', error);
    }
  }

  // Generate synthetic blood work
  static async generateBloodWork(userId: string): Promise<void> {
    if (await this.hasRealData('blood_work', userId)) {
      await this.removeSyntheticData('blood_work', userId);
      return;
    }

    const bloodWork = [];
    for (let i = 0; i < 5; i++) {
      const date = new Date();
      date.setMonth(date.getMonth() - i * 3);
      
      bloodWork.push({
        user_id: userId,
        date: date.toISOString(),
        glucose_level: faker.number.int({ min: 70, max: 120 }),
        hdl: faker.number.int({ min: 40, max: 80 }),
        ldl: faker.number.int({ min: 70, max: 160 }),
        total_cholesterol: faker.number.int({ min: 150, max: 250 }),
        triglycerides: faker.number.int({ min: 50, max: 200 }),
        a1c: faker.number.float({ min: 4.0, max: 6.5, fractionDigits: 1 }),
        notes: `${this.SYNTHETIC_MARKER} - Annual checkup`
      });
    }

    try {
      await supabase.from('blood_work').insert(bloodWork);
    } catch (error) {
      console.error('Error inserting blood work:', error);
    }
  }

  // Generate synthetic appointments
  static async generateAppointments(userId: string): Promise<void> {
    if (await this.hasRealData('appointments', userId)) {
      await this.removeSyntheticData('appointments', userId);
      return;
    }

    const appointments = [];
    for (let i = 0; i < 3; i++) {
      const date = new Date();
      date.setDate(date.getDate() + i * 14);
      
      appointments.push({
        patient_id: userId,
        appointment_date: date.toISOString().split('T')[0],
        appointment_time: '10:00:00',
        appointment_type: faker.helpers.arrayElement(['consultation', 'checkup', 'follow-up']),
        status: 'scheduled',
        created_by: userId,
        notes: `${this.SYNTHETIC_MARKER} - Scheduled appointment`
      });
    }

    try {
      await supabase.from('appointments').insert(appointments);
    } catch (error) {
      console.error('Error inserting appointments:', error);
    }
  }

  // Generate synthetic symptom assessments
  static async generateSymptomAssessments(userId: string): Promise<void> {
    if (await this.hasRealData('symptom_assessments', userId)) {
      await this.removeSyntheticData('symptom_assessments', userId);
      return;
    }

    const assessments = [];
    for (let i = 0; i < 5; i++) {
      const date = new Date();
      date.setDate(date.getDate() - i * 7);
      
      assessments.push({
        user_id: userId,
        assessment_date: date.toISOString(),
        symptoms: {
          list: faker.helpers.arrayElements(['headache', 'fatigue', 'nausea', 'dizziness'], 2)
        },
        severity_score: faker.number.int({ min: 1, max: 10 }),
        category: 'general',
        notes: `${this.SYNTHETIC_MARKER} - Weekly check-in`
      });
    }

    try {
      await supabase.from('symptom_assessments').insert(assessments);
    } catch (error) {
      console.error('Error inserting symptom assessments:', error);
    }
  }

  // Generate synthetic lifestyle data
  static async generateLifestyleData(userId: string): Promise<void> {
    // Physical activities
    if (!(await this.hasRealData('physical_activities', userId))) {
      const activities = [];
      for (let i = 0; i < 14; i++) {
        const date = new Date();
        date.setDate(date.getDate() - i);
        
        activities.push({
          user_id: userId,
          date: date.toISOString().split('T')[0],
          activity_type: faker.helpers.arrayElement(['walking', 'running', 'cycling', 'swimming']),
          duration_minutes: faker.number.int({ min: 15, max: 90 }),
          intensity: faker.helpers.arrayElement(['low', 'moderate', 'high']),
          notes: `${this.SYNTHETIC_MARKER} - Daily activity`
        });
      }
      
      try {
        await supabase.from('physical_activities').insert(activities);
      } catch (error) {
        console.error('Error inserting physical activities:', error);
      }
    }

    // Sleep records
    if (!(await this.hasRealData('sleep_records', userId))) {
      const sleepRecords = [];
      for (let i = 0; i < 14; i++) {
        const date = new Date();
        date.setDate(date.getDate() - i);
        
        sleepRecords.push({
          user_id: userId,
          date: date.toISOString().split('T')[0],
          bedtime: '22:30:00',
          wake_time: '07:00:00',
          total_duration: faker.number.int({ min: 360, max: 540 }),
          sleep_efficiency: faker.number.int({ min: 75, max: 95 }),
          quality_rating: faker.number.int({ min: 3, max: 5 }),
          notes: `${this.SYNTHETIC_MARKER} - Sleep tracking`
        });
      }
      
      try {
        await supabase.from('sleep_records').insert(sleepRecords);
      } catch (error) {
        console.error('Error inserting sleep records:', error);
      }
    }
  }

  // Generate all synthetic data for a user
  static async generateAllSyntheticData(userId: string): Promise<void> {
    try {
      await Promise.all([
        this.generateBiomarkerReadings(userId),
        this.generateAIHealthScores(userId),
        this.generateMedications(userId),
        this.generateFamilyHistory(userId),
        this.generateAllergies(userId),
        this.generateVitalSigns(userId),
        this.generateBloodWork(userId),
        this.generateAppointments(userId),
        this.generateSymptomAssessments(userId),
        this.generateLifestyleData(userId)
      ]);
    } catch (error) {
      console.error('Error generating synthetic data:', error);
    }
  }

  // Clean up all synthetic data for a user (when real data is available)
  static async cleanupSyntheticData(userId: string): Promise<void> {
    const tables = [
      'ai_biomarker_readings',
      'ai_health_scores',
      'medications',
      'family_history',
      'allergies',
      'vital_signs',
      'blood_work',
      'appointments',
      'symptom_assessments',
      'physical_activities',
      'sleep_records'
    ];

    for (const table of tables) {
      await this.removeSyntheticData(table, userId);
    }
  }
}
