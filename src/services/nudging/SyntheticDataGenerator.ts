export interface DemographicProfile {
  age_group: '18-25' | '26-35' | '36-45' | '46-55' | '56-65' | '65+';
  gender: 'male' | 'female' | 'other';
  region: 'north_america' | 'europe' | 'asia' | 'middle_east' | 'africa' | 'south_america' | 'oceania';
  health_conditions: string[];
  socioeconomic_status: 'low' | 'medium' | 'high';
}

export interface BehavioralProfile {
  engagement_score: number; // 0-100
  compliance_history: number; // 0-1
  app_usage_pattern: 'morning' | 'afternoon' | 'evening' | 'irregular';
  response_latency: number; // seconds
  preferred_communication: 'text' | 'voice' | 'visual' | 'haptic';
}

export interface MultimodalSignals {
  rppg_data: {
    heart_rate: number;
    hrv: number;
    stress_level: number;
  };
  speech_tone: {
    arousal: number;
    valence: number;
    confidence: number;
  };
  eeg_data: {
    alpha: number;
    beta: number;
    gamma: number;
    attention: number;
  };
}

export class SyntheticDataGenerator {
  private static readonly HEALTH_CONDITIONS = [
    'diabetes', 'hypertension', 'obesity', 'depression', 'anxiety',
    'heart_disease', 'copd', 'arthritis', 'chronic_pain', 'sleep_disorders'
  ];

  private static readonly NUDGE_TYPES = [
    'reminder', 'encouragement', 'milestone', 'education'
  ] as const;

  static generateDemographicProfile(): DemographicProfile {
    const ageGroups: DemographicProfile['age_group'][] = ['18-25', '26-35', '36-45', '46-55', '56-65', '65+'];
    const genders: DemographicProfile['gender'][] = ['male', 'female', 'other'];
    const regions: DemographicProfile['region'][] = [
      'north_america', 'europe', 'asia', 'middle_east', 'africa', 'south_america', 'oceania'
    ];
    const socioeconomicLevels: DemographicProfile['socioeconomic_status'][] = ['low', 'medium', 'high'];

    return {
      age_group: ageGroups[Math.floor(Math.random() * ageGroups.length)],
      gender: genders[Math.floor(Math.random() * genders.length)],
      region: regions[Math.floor(Math.random() * regions.length)],
      health_conditions: this.generateHealthConditions(),
      socioeconomic_status: socioeconomicLevels[Math.floor(Math.random() * socioeconomicLevels.length)]
    };
  }

  static generateBehavioralProfile(demographic: DemographicProfile): BehavioralProfile {
    // Age-based engagement patterns
    let baseEngagement = 50;
    switch (demographic.age_group) {
      case '18-25': baseEngagement = 75; break;
      case '26-35': baseEngagement = 70; break;
      case '36-45': baseEngagement = 65; break;
      case '46-55': baseEngagement = 60; break;
      case '56-65': baseEngagement = 55; break;
      case '65+': baseEngagement = 45; break;
    }

    // Health condition impact
    const healthImpact = demographic.health_conditions.length * -5;
    const finalEngagement = Math.max(10, Math.min(100, baseEngagement + healthImpact + (Math.random() * 20 - 10)));

    const patterns: BehavioralProfile['app_usage_pattern'][] = ['morning', 'afternoon', 'evening', 'irregular'];
    const communications: BehavioralProfile['preferred_communication'][] = ['text', 'voice', 'visual', 'haptic'];

    return {
      engagement_score: finalEngagement,
      compliance_history: Math.random() * 0.6 + 0.2, // 0.2-0.8
      app_usage_pattern: patterns[Math.floor(Math.random() * patterns.length)],
      response_latency: Math.random() * 300 + 10, // 10-310 seconds
      preferred_communication: communications[Math.floor(Math.random() * communications.length)]
    };
  }

  static generateMultimodalSignals(demographic: DemographicProfile, behavioral: BehavioralProfile): MultimodalSignals {
    // Age and health condition impacts on physiological signals
    let baseStress = 30;
    let baseHR = 70;
    
    // Age adjustments
    if (demographic.age_group === '65+') {
      baseHR += 10;
      baseStress += 15;
    }

    // Health condition adjustments
    if (demographic.health_conditions.includes('hypertension')) baseHR += 15;
    if (demographic.health_conditions.includes('anxiety')) baseStress += 20;
    if (demographic.health_conditions.includes('depression')) baseStress += 15;

    // Engagement correlation
    const engagementFactor = behavioral.engagement_score / 100;
    const stressReduction = engagementFactor * 10;

    return {
      rppg_data: {
        heart_rate: Math.max(50, Math.min(120, baseHR + (Math.random() * 20 - 10))),
        hrv: Math.max(20, Math.min(80, 50 + engagementFactor * 20 + (Math.random() * 10 - 5))),
        stress_level: Math.max(0, Math.min(100, baseStress - stressReduction + (Math.random() * 20 - 10)))
      },
      speech_tone: {
        arousal: Math.random() * 0.8 + 0.1,
        valence: engagementFactor * 0.6 + 0.2 + (Math.random() * 0.2 - 0.1),
        confidence: engagementFactor * 0.7 + 0.2 + (Math.random() * 0.2 - 0.1)
      },
      eeg_data: {
        alpha: Math.random() * 0.6 + 0.2,
        beta: Math.random() * 0.8 + 0.1,
        gamma: Math.random() * 0.4 + 0.1,
        attention: engagementFactor * 0.6 + 0.3 + (Math.random() * 0.2 - 0.1)
      }
    };
  }

  static calculateGroundTruthOutcome(
    demographic: DemographicProfile,
    behavioral: BehavioralProfile,
    signals: MultimodalSignals,
    nudgeType: typeof this.NUDGE_TYPES[number]
  ): number {
    let baseSuccess = 0.5;

    // Age group success rates
    const ageFactors = {
      '18-25': 0.1,
      '26-35': 0.15,
      '36-45': 0.1,
      '46-55': 0.05,
      '56-65': -0.05,
      '65+': -0.1
    };
    baseSuccess += ageFactors[demographic.age_group];

    // Engagement impact
    baseSuccess += (behavioral.engagement_score / 100 - 0.5) * 0.3;

    // Health conditions impact
    baseSuccess -= demographic.health_conditions.length * 0.05;

    // Stress level impact
    baseSuccess -= (signals.rppg_data.stress_level / 100) * 0.2;

    // Nudge type effectiveness
    const nudgeFactors = {
      'reminder': 0.05,
      'encouragement': 0.1,
      'milestone': 0.15,
      'education': 0.0
    };
    baseSuccess += nudgeFactors[nudgeType];

    return Math.max(0, Math.min(1, baseSuccess + (Math.random() * 0.2 - 0.1)));
  }

  static generateSyntheticDataset(size: number = 1000) {
    const dataset = [];

    for (let i = 0; i < size; i++) {
      const demographic = this.generateDemographicProfile();
      const behavioral = this.generateBehavioralProfile(demographic);
      const signals = this.generateMultimodalSignals(demographic, behavioral);
      const nudgeType = this.NUDGE_TYPES[Math.floor(Math.random() * this.NUDGE_TYPES.length)];
      
      const groundTruthOutcome = this.calculateGroundTruthOutcome(
        demographic, behavioral, signals, nudgeType
      );

      // Simulate PyTorch prediction (with some noise)
      const pytorchPrediction = Math.max(0, Math.min(1, 
        groundTruthOutcome + (Math.random() * 0.3 - 0.15)
      ));

      // Calculate Fogg parameters
      const motivation = Math.max(0, Math.min(1, 
        behavioral.engagement_score / 100 + (Math.random() * 0.2 - 0.1)
      ));
      
      const ability = Math.max(0, Math.min(1, 
        0.7 - (signals.rppg_data.stress_level / 100) * 0.3 + (Math.random() * 0.2 - 0.1)
      ));
      
      const friction = Math.max(0, Math.min(1, 
        0.3 + (demographic.health_conditions.length * 0.1) + (Math.random() * 0.2 - 0.1)
      ));

      // Calculate FWPR score
      const fwprScore = Math.max(0, Math.min(1,
        0.4 * pytorchPrediction + 0.3 * motivation + 0.2 * ability - 0.1 * friction
      ));

      dataset.push({
        user_demographic: demographic,
        behavioral_profile: behavioral,
        multimodal_signals: signals,
        nudge_scenario: {
          type: nudgeType,
          timing: Math.floor(Math.random() * 24),
          context: this.generateContext()
        },
        ground_truth_outcome: groundTruthOutcome,
        fogg_parameters: { motivation, ability, friction },
        pytorch_prediction: pytorchPrediction,
        fwpr_score: fwprScore
      });
    }

    return dataset;
  }

  private static generateHealthConditions(): string[] {
    const numConditions = Math.floor(Math.random() * 4); // 0-3 conditions
    const selected = [];
    
    for (let i = 0; i < numConditions; i++) {
      const condition = this.HEALTH_CONDITIONS[Math.floor(Math.random() * this.HEALTH_CONDITIONS.length)];
      if (!selected.includes(condition)) {
        selected.push(condition);
      }
    }
    
    return selected;
  }

  private static generateContext(): string {
    const contexts = [
      'morning_routine', 'work_break', 'evening_relaxation', 'pre_meal',
      'post_exercise', 'bedtime', 'weekend', 'commute', 'stress_period'
    ];
    return contexts[Math.floor(Math.random() * contexts.length)];
  }
}
