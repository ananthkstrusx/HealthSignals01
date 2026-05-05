
// Enhanced Behavioral Economics Nudge Generator
export class BehavioralNudgeGenerator {
  static generateMotivationScore(userProfile: any, nudgeType: string): number {
    let baseScore = 5;
    
    // Adjust based on nudge type and user context
    switch (nudgeType) {
      case 'milestone':
        baseScore += 2; // Achievements are naturally motivating
        break;
      case 'education':
        baseScore += 1; // Learning can be motivating
        break;
      case 'encouragement':
        baseScore += 1.5; // Positive reinforcement
        break;
    }
    
    return Math.min(Math.max(Math.round(baseScore), 1), 10);
  }

  static generateAbilityScore(actionComplexity: 'low' | 'medium' | 'high'): number {
    switch (actionComplexity) {
      case 'low': return 8; // Easy to do
      case 'medium': return 6; // Moderate effort
      case 'high': return 4; // Requires significant effort
      default: return 5;
    }
  }

  static generateTriggerEffectiveness(triggerType: string, timing: string): number {
    let score = 5;
    
    // Better triggers score higher
    if (triggerType === 'push_notification') score += 2;
    if (triggerType === 'in_app_banner') score += 1;
    if (timing === 'optimal') score += 2;
    
    return Math.min(score, 10);
  }

  // Generate message template based on Fogg prompt type
  static generateMessageTemplate(promptType: 'facilitator' | 'signal' | 'spark', context: string): string {
    const templates = {
      facilitator: [
        `Here's an easy way to ${context}: [Step-by-step instructions]`,
        `We've made ${context} simpler for you: [Tool or resource]`,
        `Quick guide to ${context}: [Simplified process]`
      ],
      spark: [
        `🌟 Amazing benefits await when you ${context}! Here's why it matters...`,
        `Join thousands who have improved their health by ${context}. Your success story starts now!`,
        `Limited time: Take action on ${context} and see immediate benefits!`
      ],
      signal: [
        `Time to ${context} ⏰`,
        `Your daily ${context} reminder 📱`,
        `Ready? ${context} now! ✅`
      ]
    };

    const typeTemplates = templates[promptType];
    return typeTemplates[Math.floor(Math.random() * typeTemplates.length)];
  }
}
