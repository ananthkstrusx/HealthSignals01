import { PyTorchNudgeEffectivenessPredictor } from '@/services/pytorch/nudgeEffectivenessPredictor';
import { FoggBehaviorModel } from '@/services/behavioral-economics/foggBehaviorModel';
import { FWPRPersistenceService } from './FWPRPersistenceService';

export interface MultimodalInput {
  rppgData?: {
    heartRate: number;
    hrv: number;
    stressLevel: number;
  };
  speechTone?: {
    arousal: number;
    valence: number;
    confidence: number;
  };
  eegData?: {
    alpha: number;
    beta: number;
    gamma: number;
    attention: number;
  };
  behavioralSignals: {
    appUsageMinutes: number;
    lastInteractionHours: number;
    complianceRate: number;
    engagementScore: number;
  };
}

export interface FWPRWeights {
  alpha: number; // PyTorch prediction weight
  beta: number;  // Motivation weight
  gamma: number; // Ability weight
  delta: number; // Friction weight
}

export interface FWPRNudgeResult {
  nudgeScore: number;
  predictedSuccess: number;
  dynamicMotivation: number;
  dynamicAbility: number;
  frictionLevel: number;
  recommendedModality: 'text' | 'haptic' | 'voice' | 'visual';
  optimalTiming: number; // hours from now
  confidence: number;
  reasoning: string[];
}

export class FoggWeightedPredictiveReinforcement {
  private pytorchPredictor: PyTorchNudgeEffectivenessPredictor;
  private weights: FWPRWeights;
  private learningRate: number = 0.01;
  private userId?: string;
  
  constructor(initialWeights?: Partial<FWPRWeights>, userId?: string) {
    this.pytorchPredictor = new PyTorchNudgeEffectivenessPredictor();
    this.userId = userId;
    this.weights = {
      alpha: initialWeights?.alpha ?? 0.4, // PyTorch prediction weight
      beta: initialWeights?.beta ?? 0.3,   // Motivation weight
      gamma: initialWeights?.gamma ?? 0.2,  // Ability weight
      delta: initialWeights?.delta ?? 0.1   // Friction weight (subtracted)
    };
    
    // Load user-specific weights if available
    this.loadUserWeights();
  }

  private async loadUserWeights() {
    if (!this.userId) return;
    
    try {
      const sessions = await FWPRPersistenceService.getUserSessions(this.userId, 10);
      if (sessions.length > 0) {
        // Use the most recent weights as starting point with proper type handling
        const recentWeights = sessions[0].fwpr_weights;
        if (recentWeights && typeof recentWeights === 'object' && !Array.isArray(recentWeights)) {
          const weightsData = recentWeights as Record<string, any>;
          if (weightsData.alpha !== undefined && weightsData.beta !== undefined && 
              weightsData.gamma !== undefined && weightsData.delta !== undefined) {
            this.weights = {
              alpha: weightsData.alpha,
              beta: weightsData.beta,
              gamma: weightsData.gamma,
              delta: weightsData.delta
            };
            console.log('Loaded user-specific FWPR weights:', this.weights);
          }
        }
      }
    } catch (error) {
      console.error('Failed to load user weights:', error);
    }
  }

  /**
   * Enhanced FWPR Formula Implementation with Persistence
   * Nudge(t+1) = α·P̂_success(t) + β·Motivation(t) + γ·Ability(t) - δ·Friction(t)
   */
  async calculateOptimalNudge(
    nudgeType: 'reminder' | 'encouragement' | 'milestone' | 'education',
    multimodalInput: MultimodalInput,
    timeOfDay: number = new Date().getHours(),
    persistResults: boolean = true
  ): Promise<FWPRNudgeResult & { sessionId?: string }> {
    // 1. Get PyTorch prediction for success probability
    const pytorchInput = this.mapToPyTorchInput(this.userId || 'anonymous', nudgeType, multimodalInput, timeOfDay);
    const pytorchResult = this.pytorchPredictor.predict(pytorchInput);
    const predictedSuccess = pytorchResult.effectivenessScore;

    // 2. Estimate Fogg parameters from multimodal signals
    const dynamicMotivation = this.estimateDynamicMotivation(multimodalInput);
    const dynamicAbility = this.estimateDynamicAbility(multimodalInput);
    const frictionLevel = this.estimateFriction(multimodalInput, timeOfDay);

    // 3. Apply FWPR Formula
    const nudgeScore = Math.min(1, Math.max(0,
      this.weights.alpha * predictedSuccess +
      this.weights.beta * dynamicMotivation +
      this.weights.gamma * dynamicAbility -
      this.weights.delta * frictionLevel
    ));

    // 4. Determine optimal modality and timing
    const recommendedModality = this.selectOptimalModality(multimodalInput, nudgeScore);
    const optimalTiming = this.calculateOptimalTiming(multimodalInput, pytorchResult);

    // 5. Calculate confidence and generate reasoning
    const confidence = this.calculateConfidence(pytorchResult, multimodalInput);
    const reasoning = this.generateReasoning(
      predictedSuccess, dynamicMotivation, dynamicAbility, frictionLevel, nudgeScore
    );

    const result: FWPRNudgeResult = {
      nudgeScore,
      predictedSuccess,
      dynamicMotivation,
      dynamicAbility,
      frictionLevel,
      recommendedModality,
      optimalTiming,
      confidence,
      reasoning
    };

    // Persist results to Supabase if requested and user is available
    let sessionId: string | undefined;
    if (persistResults && this.userId) {
      try {
        const session = await FWPRPersistenceService.saveNudgingSession(
          this.userId,
          nudgeType,
          multimodalInput,
          this.weights,
          result
        );
        sessionId = session.id;
        console.log('FWPR session persisted with ID:', sessionId);
      } catch (error) {
        console.error('Failed to persist FWPR session:', error);
      }
    }

    return { ...result, sessionId };
  }

  private estimateDynamicMotivation(input: MultimodalInput): number {
    let motivation = 0.5; // baseline

    // rPPG-based motivation (stress reduces motivation)
    if (input.rppgData) {
      const stressImpact = Math.max(0, 1 - input.rppgData.stressLevel / 100);
      const hrvBoost = Math.min(0.3, input.rppgData.hrv / 200); // Higher HRV = better state
      motivation += stressImpact * 0.3 + hrvBoost;
    }

    // Speech tone analysis
    if (input.speechTone) {
      const positiveValence = Math.max(0, input.speechTone.valence) * 0.2;
      const confidenceBoost = input.speechTone.confidence * 0.1;
      motivation += positiveValence + confidenceBoost;
    }

    // EEG attention and arousal
    if (input.eegData) {
      const attentionBoost = input.eegData.attention * 0.15;
      const optimalArousal = 1 - Math.abs(input.eegData.beta - 0.6) * 0.2; // Optimal beta around 0.6
      motivation += attentionBoost + optimalArousal * 0.1;
    }

    // Behavioral engagement
    const engagementBoost = input.behavioralSignals.engagementScore / 100 * 0.2;
    const complianceBoost = input.behavioralSignals.complianceRate * 0.1;
    motivation += engagementBoost + complianceBoost;

    return Math.min(1, Math.max(0, motivation));
  }

  private estimateDynamicAbility(input: MultimodalInput): number {
    let ability = 0.7; // assume moderate baseline ability

    // Cognitive load from EEG
    if (input.eegData) {
      const cognitiveLoad = input.eegData.gamma; // Higher gamma = more cognitive load
      const attentionCapacity = input.eegData.attention;
      ability = ability * attentionCapacity - cognitiveLoad * 0.2;
    }

    // Stress reduces ability
    if (input.rppgData) {
      const stressReduction = input.rppgData.stressLevel / 100 * 0.3;
      ability -= stressReduction;
    }

    // Recent app usage indicates familiarity (higher ability)
    const usageBoost = Math.min(0.2, input.behavioralSignals.appUsageMinutes / 60 * 0.1);
    ability += usageBoost;

    return Math.min(1, Math.max(0.1, ability));
  }

  private estimateFriction(input: MultimodalInput, timeOfDay: number): number {
    let friction = 0.2; // baseline friction

    // Time-based friction (late night/early morning = higher friction)
    if (timeOfDay < 7 || timeOfDay > 22) {
      friction += 0.3;
    } else if (timeOfDay >= 9 && timeOfDay <= 17) {
      friction += 0.1; // Work hours = some friction
    }

    // High stress increases friction
    if (input.rppgData?.stressLevel && input.rppgData.stressLevel > 70) {
      friction += 0.2;
    }

    // Low engagement = higher friction
    if (input.behavioralSignals.engagementScore < 50) {
      friction += 0.15;
    }

    // Recent interaction reduces friction (user is already engaged)
    if (input.behavioralSignals.lastInteractionHours < 2) {
      friction -= 0.1;
    }

    return Math.min(0.8, Math.max(0, friction));
  }

  private selectOptimalModality(input: MultimodalInput, nudgeScore: number): 'text' | 'haptic' | 'voice' | 'visual' {
    // High-urgency nudges use haptic
    if (nudgeScore > 0.8) return 'haptic';
    
    // If user shows attention (EEG), visual works well
    if (input.eegData?.attention && input.eegData.attention > 0.7) return 'visual';
    
    // High engagement users respond to text
    if (input.behavioralSignals.engagementScore > 70) return 'text';
    
    // Default to voice for moderate engagement
    return 'voice';
  }

  private calculateOptimalTiming(input: MultimodalInput, pytorchResult: any): number {
    let baseDelay = pytorchResult.recommendedTiming || 1;
    
    // Reduce delay if user is highly engaged
    if (input.behavioralSignals.engagementScore > 80) {
      baseDelay *= 0.5;
    }
    
    // Increase delay if user is stressed
    if (input.rppgData?.stressLevel && input.rppgData.stressLevel > 70) {
      baseDelay *= 1.5;
    }
    
    return Math.max(0.1, Math.min(24, baseDelay));
  }

  private calculateConfidence(pytorchResult: any, input: MultimodalInput): number {
    let confidence = pytorchResult.confidence || 0.5;
    
    // More data sources = higher confidence
    const dataSourceCount = [
      input.rppgData,
      input.speechTone,
      input.eegData
    ].filter(Boolean).length;
    
    confidence += dataSourceCount * 0.1;
    
    return Math.min(1, confidence);
  }

  private generateReasoning(
    predictedSuccess: number,
    motivation: number,
    ability: number,
    friction: number,
    finalScore: number
  ): string[] {
    const reasoning: string[] = [];
    
    reasoning.push(`PyTorch model predicts ${(predictedSuccess * 100).toFixed(1)}% success probability`);
    reasoning.push(`Dynamic motivation score: ${(motivation * 100).toFixed(1)}%`);
    reasoning.push(`Estimated ability level: ${(ability * 100).toFixed(1)}%`);
    reasoning.push(`Friction coefficient: ${(friction * 100).toFixed(1)}%`);
    reasoning.push(`Final FWPR score: ${(finalScore * 100).toFixed(1)}%`);
    
    if (finalScore > 0.7) {
      reasoning.push('High probability nudge - proceed with confidence');
    } else if (finalScore > 0.4) {
      reasoning.push('Moderate success probability - consider timing optimization');
    } else {
      reasoning.push('Low success probability - recommend delaying or changing approach');
    }
    
    return reasoning;
  }

  private mapToPyTorchInput(userId: string, nudgeType: any, input: MultimodalInput, timeOfDay: number): any {
    return {
      userId,
      nudgeType,
      timeOfDay,
      dayOfWeek: new Date().getDay(),
      userEngagementScore: input.behavioralSignals.engagementScore,
      recentComplianceRate: input.behavioralSignals.complianceRate,
      biomarkerTrends: {
        heartRate: input.rppgData?.heartRate || 70,
        stressLevel: input.rppgData?.stressLevel || 50,
        activityLevel: Math.min(100, input.behavioralSignals.appUsageMinutes * 2)
      },
      historicalResponseRate: input.behavioralSignals.complianceRate,
      personalityProfile: {
        motivation: 7, // Could be enhanced with more data
        routine: input.behavioralSignals.appUsageMinutes > 30 ? 8 : 5,
        social: 6 // Default, could be enhanced
      }
    };
  }

  // Reinforcement learning weight update with demographic awareness
  async updateWeights(actualOutcome: number, predictedScore: number, sessionId?: string): Promise<void> {
    const error = actualOutcome - predictedScore;
    
    // Update weights using gradient descent
    this.weights.alpha += this.learningRate * error * predictedScore;
    this.weights.beta += this.learningRate * error * 0.5;
    this.weights.gamma += this.learningRate * error * 0.5;
    this.weights.delta -= this.learningRate * error * 0.3;
    
    // Normalize weights to sum to 1 (excluding delta which is subtracted)
    const sum = this.weights.alpha + this.weights.beta + this.weights.gamma;
    this.weights.alpha /= sum;
    this.weights.beta /= sum;
    this.weights.gamma /= sum;

    console.log('Updated FWPR weights:', this.weights);

    // Update session outcome in database
    if (sessionId) {
      try {
        await FWPRPersistenceService.updateSessionOutcome(sessionId, actualOutcome);
        console.log('Session outcome updated:', sessionId, actualOutcome);
      } catch (error) {
        console.error('Failed to update session outcome:', error);
      }
    }
  }

  // Get demographic-aware model insights
  async getDemographicInsights(demographic: any) {
    try {
      const performance = await FWPRPersistenceService.getModelPerformanceByDemographic(demographic);
      return performance;
    } catch (error) {
      console.error('Failed to get demographic insights:', error);
      return null;
    }
  }

  // Get current model state for transparency
  getModelState(): { weights: FWPRWeights; learningRate: number } {
    return {
      weights: { ...this.weights },
      learningRate: this.learningRate
    };
  }
}
