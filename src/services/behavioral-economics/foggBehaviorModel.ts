
// Enhanced Fogg Behavior Model Implementation
export class FoggBehaviorModel {
  // Calculate behavior probability using B = MAT formula
  static calculateBehaviorProbability(
    motivation: number, // 1-10
    ability: number, // 1-10
    trigger: number // 1-10
  ): number {
    // Normalize scores to 0-1 range and calculate probability
    const normalizedM = motivation / 10;
    const normalizedA = ability / 10;
    const normalizedT = trigger / 10;
    
    // B = M × A × T (with some realistic constraints)
    return Math.min(normalizedM * normalizedA * normalizedT * 100, 100);
  }

  // Determine optimal Fogg prompt type based on motivation and ability
  static determineOptimalPromptType(motivation: number, ability: number): 'facilitator' | 'signal' | 'spark' {
    // High motivation, low ability = facilitator (make it easier)
    if (motivation >= 6 && ability < 6) {
      return 'facilitator';
    }
    // Low motivation, high ability = spark (increase motivation)
    if (motivation < 6 && ability >= 6) {
      return 'spark';
    }
    // High motivation, high ability = signal (simple trigger)
    return 'signal';
  }

  // Get prompt strategy recommendations based on Fogg model
  static getPromptStrategy(promptType: 'facilitator' | 'signal' | 'spark'): {
    strategy: string;
    messageGuidelines: string[];
    timingRecommendation: string;
  } {
    switch (promptType) {
      case 'facilitator':
        return {
          strategy: 'Make the behavior easier to perform',
          messageGuidelines: [
            'Provide step-by-step instructions',
            'Offer tools or resources',
            'Break down complex tasks',
            'Remove barriers and friction'
          ],
          timingRecommendation: 'Just before the desired behavior'
        };
      case 'spark':
        return {
          strategy: 'Increase motivation to perform the behavior',
          messageGuidelines: [
            'Use emotional appeals',
            'Highlight benefits and rewards',
            'Create urgency or scarcity',
            'Share social proof and testimonials'
          ],
          timingRecommendation: 'When user has time and mental capacity'
        };
      case 'signal':
        return {
          strategy: 'Simple reminder when motivation and ability are high',
          messageGuidelines: [
            'Keep message brief and clear',
            'Use direct call-to-action',
            'Minimal text, maximum impact',
            'Focus on the specific behavior'
          ],
          timingRecommendation: 'At the moment of opportunity'
        };
    }
  }

  // Generate optimal nudge timing based on behavioral patterns
  static getOptimalNudgeTiming(userBehaviorPattern: any): string {
    const currentHour = new Date().getHours();
    
    // Simple heuristic - can be enhanced with user data
    if (currentHour >= 9 && currentHour <= 11) return 'morning_peak';
    if (currentHour >= 14 && currentHour <= 16) return 'afternoon_reminder';
    if (currentHour >= 19 && currentHour <= 21) return 'evening_reflection';
    
    return 'flexible';
  }

  // Suggest nudge improvements based on effectiveness
  static suggestNudgeImprovements(effectivenessScore: number, promptType: 'facilitator' | 'signal' | 'spark'): string[] {
    const suggestions: string[] = [];
    
    if (effectivenessScore < 30) {
      switch (promptType) {
        case 'facilitator':
          suggestions.push('Simplify the required action further');
          suggestions.push('Provide more detailed step-by-step guidance');
          suggestions.push('Remove additional barriers or friction points');
          break;
        case 'spark':
          suggestions.push('Strengthen emotional appeal in messaging');
          suggestions.push('Add more compelling benefits or rewards');
          suggestions.push('Include stronger social proof elements');
          break;
        case 'signal':
          suggestions.push('Make the trigger more prominent and noticeable');
          suggestions.push('Optimize timing for better user availability');
          suggestions.push('Simplify the call-to-action further');
          break;
      }
    } else if (effectivenessScore < 60) {
      suggestions.push('Add personalization based on user preferences');
      suggestions.push('Optimize timing based on user activity patterns');
      suggestions.push('A/B test different message variations');
    } else {
      suggestions.push('Maintain current approach - performing well');
      suggestions.push('Consider scaling to similar user segments');
      suggestions.push('Test incremental improvements');
    }
    
    return suggestions;
  }
}
