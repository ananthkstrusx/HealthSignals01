
export interface CognitiveAnalysis {
  overallScore: number;
  categoryScores: {
    memory?: number;
    attention?: number;
    language?: number;
    reasoning?: number;
    visuospatial?: number;
    executive?: number;
  };
  cognitiveProfile: string;
  recommendations: string[];
  riskFactors: string[];
  confidenceLevel: number;
  detailedAnalysis: string;
}

export class CognitiveAssessmentAnalyzer {
  analyzeAssessment(responses: Record<string, any> | null | undefined): CognitiveAnalysis {
    console.log('🔍 Analyzing responses:', responses);
    
    // Handle null/undefined responses
    if (!responses || typeof responses !== 'object') {
      console.warn('⚠️ Invalid responses provided to analyzer, using defaults');
      return this.getDefaultAnalysis();
    }

    const responseEntries = Object.entries(responses);
    
    if (responseEntries.length === 0) {
      console.warn('⚠️ Empty responses provided to analyzer, using defaults');
      return this.getDefaultAnalysis();
    }

    const categoryScores = this.calculateCategoryScores(responses);
    const overallScore = this.calculateOverallScore(categoryScores);
    
    return {
      overallScore,
      categoryScores,
      cognitiveProfile: this.generateProfile(categoryScores, overallScore),
      recommendations: this.generateRecommendations(categoryScores),
      riskFactors: this.identifyRiskFactors(categoryScores, overallScore),
      confidenceLevel: this.calculateConfidence(responseEntries.length),
      detailedAnalysis: this.generateDetailedAnalysis(responses, categoryScores)
    };
  }

  private getDefaultAnalysis(): CognitiveAnalysis {
    return {
      overallScore: 0,
      categoryScores: {},
      cognitiveProfile: "Assessment incomplete - no valid responses recorded",
      recommendations: ["Please retake the assessment with valid responses"],
      riskFactors: ["Incomplete assessment data"],
      confidenceLevel: 0,
      detailedAnalysis: "No valid assessment data was provided for analysis."
    };
  }

  private calculateCategoryScores(responses: Record<string, any>): Record<string, number> {
    const scores: Record<string, number> = {};
    
    // Analyze memory questions
    const memoryScore = this.analyzeMemoryResponses(responses);
    if (memoryScore !== null) scores.memory = memoryScore;
    
    // Analyze attention questions
    const attentionScore = this.analyzeAttentionResponses(responses);
    if (attentionScore !== null) scores.attention = attentionScore;
    
    // Analyze language questions
    const languageScore = this.analyzeLanguageResponses(responses);
    if (languageScore !== null) scores.language = languageScore;
    
    // Analyze reasoning questions
    const reasoningScore = this.analyzeReasoningResponses(responses);
    if (reasoningScore !== null) scores.reasoning = reasoningScore;
    
    // Analyze visuospatial questions (including clock drawing)
    const visuospatialScore = this.analyzeVisuospatialResponses(responses);
    if (visuospatialScore !== null) scores.visuospatial = visuospatialScore;
    
    // Analyze executive function questions
    const executiveScore = this.analyzeExecutiveResponses(responses);
    if (executiveScore !== null) scores.executive = executiveScore;
    
    return scores;
  }

  private analyzeMemoryResponses(responses: Record<string, any>): number | null {
    let totalScore = 0;
    let maxScore = 0;
    
    // Memory recall question
    if (responses['memory-2']) {
      maxScore += 3;
      const recalled = responses['memory-2'].toLowerCase();
      const targetWords = ['apple', 'bicycle', 'window'];
      const recalledWords = targetWords.filter(word => recalled.includes(word));
      totalScore += recalledWords.length;
    }
    
    return maxScore > 0 ? Math.round((totalScore / maxScore) * 100) : null;
  }

  private analyzeAttentionResponses(responses: Record<string, any>): number | null {
    let totalScore = 0;
    let maxScore = 0;
    
    // Serial 7s
    if (responses['attention-1']) {
      maxScore += 5;
      const response = responses['attention-1'].toString();
      const correctSequence = ['100', '93', '86', '79', '72', '65'];
      const numbers = response.match(/\d+/g) || [];
      const correctCount = numbers.filter((num, index) => correctSequence[index] === num).length;
      totalScore += correctCount;
    }
    
    // Spell WORLD backwards
    if (responses['attention-2']) {
      maxScore += 5;
      const response = responses['attention-2'].toUpperCase();
      if (response.includes('DLROW')) {
        totalScore += 5;
      } else {
        // Partial credit for correct letters in position
        const target = 'DLROW';
        for (let i = 0; i < Math.min(response.length, target.length); i++) {
          if (response[i] === target[i]) totalScore += 1;
        }
      }
    }
    
    return maxScore > 0 ? Math.round((totalScore / maxScore) * 100) : null;
  }

  private analyzeLanguageResponses(responses: Record<string, any>): number | null {
    let totalScore = 0;
    let maxScore = 0;
    
    // Animal naming
    if (responses['language-1']) {
      maxScore += 20;
      const animals = responses['language-1'].toLowerCase().split(/[,\s]+/).filter(Boolean);
      totalScore += Math.min(animals.length, 20);
    }
    
    // Similarities
    if (responses['language-2']) {
      maxScore += 2;
      const response = responses['language-2'].toLowerCase();
      if (response.includes('fruit') || response.includes('food')) {
        totalScore += 2;
      } else if (response.includes('eat') || response.includes('grow')) {
        totalScore += 1;
      }
    }
    
    return maxScore > 0 ? Math.round((totalScore / maxScore) * 100) : null;
  }

  private analyzeReasoningResponses(responses: Record<string, any>): number | null {
    let totalScore = 0;
    let maxScore = 0;
    
    // Apple math problem
    if (responses['reasoning-1']) {
      maxScore += 2;
      const answer = parseInt(responses['reasoning-1']);
      if (answer === 4) totalScore += 2;
    }
    
    // Pattern completion
    if (responses['reasoning-2']) {
      maxScore += 3;
      const answer = parseInt(responses['reasoning-2']);
      if (answer === 32) totalScore += 3;
    }
    
    return maxScore > 0 ? Math.round((totalScore / maxScore) * 100) : null;
  }

  private analyzeVisuospatialResponses(responses: Record<string, any>): number | null {
    let totalScore = 0;
    let maxScore = 0;
    
    // Clock drawing
    if (responses['visuospatial-1']) {
      maxScore += 6;
      // For now, give partial credit if drawing data exists
      // In a real implementation, this would analyze the drawing
      if (responses['visuospatial-1']) {
        totalScore += 3; // Base score for attempting the drawing
      }
    }
    
    return maxScore > 0 ? Math.round((totalScore / maxScore) * 100) : null;
  }

  private analyzeExecutiveResponses(responses: Record<string, any>): number | null {
    let totalScore = 0;
    let maxScore = 0;
    
    // Route planning
    if (responses['executive-1']) {
      maxScore += 4;
      const response = responses['executive-1'].toLowerCase();
      if (response.length > 50) totalScore += 2; // Detailed response
      if (response.includes('step') || response.includes('first') || response.includes('then')) {
        totalScore += 2; // Sequential thinking
      }
    }
    
    return maxScore > 0 ? Math.round((totalScore / maxScore) * 100) : null;
  }

  private calculateOverallScore(categoryScores: Record<string, number>): number {
    const scores = Object.values(categoryScores);
    return scores.length > 0 ? Math.round(scores.reduce((a, b) => a + b, 0) / scores.length) : 0;
  }

  private generateProfile(categoryScores: Record<string, number>, overallScore: number): string {
    if (overallScore >= 85) {
      return "Normal cognitive function with no significant concerns.";
    } else if (overallScore >= 70) {
      return "Mild cognitive changes detected. Consider follow-up assessment.";
    } else if (overallScore >= 50) {
      return "Moderate cognitive impairment indicated. Clinical evaluation recommended.";
    } else {
      return "Significant cognitive concerns. Immediate clinical attention advised.";
    }
  }

  private generateRecommendations(categoryScores: Record<string, number>): string[] {
    const recommendations: string[] = [];
    
    if (categoryScores.memory && categoryScores.memory < 70) {
      recommendations.push("Memory exercises and cognitive training may be beneficial");
    }
    
    if (categoryScores.attention && categoryScores.attention < 70) {
      recommendations.push("Attention and concentration exercises recommended");
    }
    
    if (categoryScores.language && categoryScores.language < 70) {
      recommendations.push("Language and communication activities may help");
    }
    
    if (recommendations.length === 0) {
      recommendations.push("Continue regular cognitive activities and healthy lifestyle");
    }
    
    return recommendations;
  }

  private identifyRiskFactors(categoryScores: Record<string, number>, overallScore: number): string[] {
    const risks: string[] = [];
    
    if (overallScore < 50) {
      risks.push("Significant cognitive decline risk");
    }
    
    if (categoryScores.memory && categoryScores.memory < 50) {
      risks.push("Memory impairment concerns");
    }
    
    if (categoryScores.executive && categoryScores.executive < 50) {
      risks.push("Executive function difficulties");
    }
    
    return risks;
  }

  private calculateConfidence(responseCount: number): number {
    // Confidence based on number of completed responses
    return Math.min(100, (responseCount / 10) * 100);
  }

  private generateDetailedAnalysis(responses: Record<string, any>, categoryScores: Record<string, number>): string {
    const completedCategories = Object.keys(categoryScores).length;
    const totalResponses = Object.keys(responses).length;
    
    return `Assessment completed with ${totalResponses} responses across ${completedCategories} cognitive domains. ` +
           `Detailed scoring shows performance across multiple areas of cognitive function.`;
  }
}
