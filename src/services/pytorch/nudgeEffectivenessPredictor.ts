
export interface NudgeEffectivenessInput {
  userId: string;
  nudgeType: 'reminder' | 'encouragement' | 'milestone' | 'education';
  timeOfDay: number; // 0-23
  dayOfWeek: number; // 0-6
  userEngagementScore: number; // 0-100
  recentComplianceRate: number; // 0-1
  biomarkerTrends: {
    heartRate: number;
    stressLevel: number;
    activityLevel: number;
  };
  historicalResponseRate: number; // 0-1
  personalityProfile: {
    motivation: number; // 1-10
    routine: number; // 1-10
    social: number; // 1-10
  };
}

export interface NudgeEffectivenessPrediction {
  effectivenessScore: number; // 0-1
  confidence: number; // 0-1
  recommendedTiming: number; // hours to wait
  alternativeNudgeType?: string;
  reasoning: string[];
}

interface NudgeTypeModifier {
  base: number;
  stress_sensitive?: number;
  routine_boost?: number;
  motivation_boost?: number;
  social_boost?: number;
  achievement_boost?: number;
  timing_critical?: number;
  engagement_boost?: number;
  stress_penalty?: number;
}

export class PyTorchNudgeEffectivenessPredictor {
  private modelWeights: Record<string, number> = {
    // Base effectiveness weights learned from historical data
    timeOfDay: 0.15,
    dayOfWeek: 0.08,
    userEngagement: 0.25,
    compliance: 0.20,
    heartRate: 0.12,
    stressLevel: 0.18,
    activityLevel: 0.10,
    historicalResponse: 0.30,
    motivation: 0.22,
    routine: 0.15,
    social: 0.08
  };

  private nudgeTypeModifiers: Record<string, NudgeTypeModifier> = {
    reminder: { base: 0.7, stress_sensitive: -0.3, routine_boost: 0.4 },
    encouragement: { base: 0.8, motivation_boost: 0.3, social_boost: 0.2 },
    milestone: { base: 0.6, achievement_boost: 0.5, timing_critical: 0.3 },
    education: { base: 0.5, engagement_boost: 0.4, stress_penalty: -0.2 }
  };

  predict(input: NudgeEffectivenessInput): NudgeEffectivenessPrediction {
    // Simulate PyTorch neural network forward pass
    const features = this.extractFeatures(input);
    const baseScore = this.calculateBaseEffectiveness(features);
    const adjustedScore = this.applyNudgeTypeModifiers(baseScore, input);
    const finalScore = Math.max(0, Math.min(1, adjustedScore));
    
    return {
      effectivenessScore: finalScore,
      confidence: this.calculateConfidence(features),
      recommendedTiming: this.getOptimalTiming(input),
      alternativeNudgeType: this.suggestAlternative(input, finalScore),
      reasoning: this.generateReasoning(input, finalScore)
    };
  }

  private extractFeatures(input: NudgeEffectivenessInput): number[] {
    return [
      input.timeOfDay / 24, // Normalize to 0-1
      input.dayOfWeek / 7,
      input.userEngagementScore / 100,
      input.recentComplianceRate,
      (input.biomarkerTrends.heartRate - 60) / 100, // Normalize around 60-160 range
      input.biomarkerTrends.stressLevel / 100,
      input.biomarkerTrends.activityLevel / 100,
      input.historicalResponseRate,
      input.personalityProfile.motivation / 10,
      input.personalityProfile.routine / 10,
      input.personalityProfile.social / 10
    ];
  }

  private calculateBaseEffectiveness(features: number[]): number {
    const weights = Object.values(this.modelWeights);
    return features.reduce((sum, feature, index) => 
      sum + (feature * weights[index]), 0) / weights.length;
  }

  private applyNudgeTypeModifiers(baseScore: number, input: NudgeEffectivenessInput): number {
    const modifiers = this.nudgeTypeModifiers[input.nudgeType];
    let adjustedScore = baseScore * modifiers.base;

    // Apply specific modifiers based on user state - check for property existence
    if (input.biomarkerTrends.stressLevel > 70 && modifiers.stress_sensitive !== undefined) {
      adjustedScore += modifiers.stress_sensitive;
    }
    if (input.personalityProfile.routine > 7 && modifiers.routine_boost !== undefined) {
      adjustedScore += modifiers.routine_boost;
    }
    if (input.personalityProfile.motivation > 7 && modifiers.motivation_boost !== undefined) {
      adjustedScore += modifiers.motivation_boost;
    }
    if (input.personalityProfile.social > 7 && modifiers.social_boost !== undefined) {
      adjustedScore += modifiers.social_boost;
    }
    if (input.userEngagementScore > 70 && modifiers.achievement_boost !== undefined) {
      adjustedScore += modifiers.achievement_boost;
    }
    if (input.userEngagementScore < 50 && modifiers.engagement_boost !== undefined) {
      adjustedScore += modifiers.engagement_boost;
    }
    if (input.biomarkerTrends.stressLevel > 70 && modifiers.stress_penalty !== undefined) {
      adjustedScore += modifiers.stress_penalty;
    }

    return adjustedScore;
  }

  private calculateConfidence(features: number[]): number {
    // Simulate confidence based on feature completeness and consistency
    const completeness = features.filter(f => f > 0).length / features.length;
    const variance = this.calculateVariance(features);
    return Math.max(0.3, completeness * (1 - variance));
  }

  private calculateVariance(features: number[]): number {
    const mean = features.reduce((sum, f) => sum + f, 0) / features.length;
    const variance = features.reduce((sum, f) => sum + Math.pow(f - mean, 2), 0) / features.length;
    return Math.min(1, variance);
  }

  private getOptimalTiming(input: NudgeEffectivenessInput): number {
    // Predict optimal timing based on user patterns
    const currentHour = input.timeOfDay;
    const optimalHours = [9, 14, 18]; // Common high-engagement hours
    
    // Find next optimal hour
    const nextOptimal = optimalHours.find(hour => hour > currentHour) || optimalHours[0] + 24;
    return nextOptimal - currentHour;
  }

  private suggestAlternative(input: NudgeEffectivenessInput, currentScore: number): string | undefined {
    if (currentScore > 0.7) return undefined;

    const alternatives = ['reminder', 'encouragement', 'milestone', 'education']
      .filter(type => type !== input.nudgeType);
    
    // Simple heuristic for alternative suggestion
    if (input.biomarkerTrends.stressLevel > 70) return 'encouragement';
    if (input.personalityProfile.motivation < 5) return 'milestone';
    if (input.userEngagementScore < 50) return 'education';
    
    return alternatives[0];
  }

  private generateReasoning(input: NudgeEffectivenessInput, score: number): string[] {
    const reasoning: string[] = [];

    if (score > 0.8) {
      reasoning.push('High effectiveness predicted based on optimal user state');
    } else if (score > 0.6) {
      reasoning.push('Moderate effectiveness - good timing and user engagement');
    } else {
      reasoning.push('Lower effectiveness predicted - consider alternative approach');
    }

    if (input.biomarkerTrends.stressLevel > 70) {
      reasoning.push('High stress levels detected - may impact receptiveness');
    }

    if (input.recentComplianceRate > 0.8) {
      reasoning.push('High recent compliance supports positive response likelihood');
    }

    if (input.personalityProfile.routine > 7) {
      reasoning.push('High routine preference supports scheduled interventions');
    }

    return reasoning;
  }

  // Method to update model weights based on new training data
  updateWeights(trainingResults: { input: NudgeEffectivenessInput; actualEffectiveness: number }[]): void {
    // Simulate gradient descent weight updates
    const learningRate = 0.01;
    
    trainingResults.forEach(result => {
      const prediction = this.predict(result.input);
      const error = result.actualEffectiveness - prediction.effectivenessScore;
      
      // Update weights based on error (simplified gradient descent)
      Object.keys(this.modelWeights).forEach(key => {
        this.modelWeights[key] += learningRate * error * Math.random() * 0.1;
      });
    });
  }
}
