import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { getSecureCorsHeaders } from '../_shared/corsSecure.ts';

interface AIModuleScore {
  score: number;
  confidence: number;
  available: boolean;
  module_name: string;
  display_name?: string;
}

interface ClinicalModuleScore {
  score: number;
  weight: number;
  data_type: string;
}

interface WellbeingCalculationRequest {
  userId: string;
  services: Record<string, AIModuleScore>;
  clinicalData?: Record<string, ClinicalModuleScore>;
}

serve(async (req) => {
  const origin = req.headers.get('origin')
  const corsHeaders = getSecureCorsHeaders(origin || undefined)
  
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { userId, services, clinicalData }: WellbeingCalculationRequest = await req.json();

    console.log('AI Wellbeing LangGraph Agent - Processing request for user:', userId);
    console.log('Available AI services:', Object.keys(services || {}));

    // Calculate weighted scores from available AI modules with scientifically balanced weights
    const availableServices = Object.entries(services || {}).filter(([_, module]) => module.available);

    if (availableServices.length === 0) {
      throw new Error('No available AI modules for calculation');
    }

    // Scientific weight distribution (total = 100)
    const moduleWeights: Record<string, number> = {
      // High Evidence (35%)
      'ai_biomarkers': 15,           // Primary vital signs and biomarkers
      'ai_disease_progression': 12,  // Risk assessment models
      'ai_cancer': 8,                // Cancer intelligence
      
      // Clinical & Diagnostic (25%)
      'diagnosticData': 15,          // Lab results, radiology
      'clinicalData': 10,            // Medical records, encounters
      
      // Moderate-High Evidence (20%)
      'ai_genomics': 10,             // Genetic risk analysis
      'ai_imaging': 10,              // Medical imaging AI
      
      // Moderate Evidence (12%)
      'ai_ecg': 5,                   // ECG analysis
      'ai_cognitive': 4,             // Cognitive assessments
      'ai_eye': 3,                   // Eye health analysis
      
      // Supportive Evidence (8%)
      'ai_dermatology': 3,           // Skin analysis
      'ai_symptoms': 3,              // Symptom checking
      'ai_asd_360': 2                // ASD screening
    };

    // Calculate weighted AI module scores
    let totalAvailableWeight = 0;
    let weightedSum = 0;
    const moduleContributions: Record<string, any> = {};
    const correlationAdjustments: Record<string, any> = {};

    for (const [moduleName, module] of availableServices) {
      const baseWeight = moduleWeights[moduleName] || 1;
      
      // Adjust for confidence (high confidence = full weight, low confidence = reduced weight)
      const confidenceMultiplier = module.confidence / 100;
      const effectiveWeight = baseWeight * confidenceMultiplier;
      
      totalAvailableWeight += effectiveWeight;
      
      // Normalize score (inverted modules already handled in frontend)
      const normalizedScore = Math.max(0, Math.min(100, module.score));
      
      const contribution = normalizedScore * effectiveWeight;
      weightedSum += contribution;
      
      moduleContributions[moduleName] = {
        raw_score: module.score,
        normalized_score: normalizedScore,
        confidence: module.confidence,
        base_weight: baseWeight,
        effective_weight: effectiveWeight,
        contribution: contribution
      };
    }

    // Incorporate clinical data with proper weighting
    const clinicalContributions: Record<string, any> = {};
    if (clinicalData && Object.keys(clinicalData).length > 0) {
      for (const [dataType, clinical] of Object.entries(clinicalData)) {
        const clinicalWeight = moduleWeights[dataType] || 5;
        const contribution = clinical.score * clinicalWeight;
        
        weightedSum += contribution;
        totalAvailableWeight += clinicalWeight;
        
        clinicalContributions[dataType] = {
          score: clinical.score,
          weight: clinicalWeight,
          contribution: contribution
        };
      }
    }

    // Calculate final weighted average
    let finalScore = totalAvailableWeight > 0 
      ? Math.round(weightedSum / totalAvailableWeight)
      : 0;

    // Ensure score is within bounds
    finalScore = Math.max(0, Math.min(100, finalScore));

    // Determine risk level
    const riskLevel = getRiskLevel(finalScore);
    const scoreCategory = getScoreCategory(finalScore);

    // Generate insights and recommendations
    const insights = generateInsights(finalScore, availableServices, clinicalData);
    const recommendations = generateRecommendations(finalScore, availableServices);

    const executionId = crypto.randomUUID();

    const response = {
      success: true,
      ai_wellbeing_score: finalScore,
      risk_level: riskLevel,
      score_category: scoreCategory,
      ai_module_scores: moduleContributions,
      clinical_module_scores: clinicalContributions,
      weighted_contributions: moduleContributions,
      correlation_adjustments: correlationAdjustments,
      insights: insights,
      recommendations: recommendations,
      execution_id: executionId,
      calculation_metadata: {
        total_modules: availableServices.length + (clinicalData ? Object.keys(clinicalData).length : 0),
        total_ai_modules: availableServices.length,
        has_clinical_data: !!clinicalData && Object.keys(clinicalData).length > 0,
        calculation_timestamp: new Date().toISOString(),
        formula_version: '2.0-scientific-balanced',
        execution_time_ms: 0 // Will be calculated if needed
      }
    };

    console.log('AI Wellbeing calculation completed:', {
      userId,
      finalScore,
      riskLevel,
      executionId
    });

    return new Response(JSON.stringify(response), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      status: 200,
    });

  } catch (error) {
    console.error('AI Wellbeing LangGraph Agent error:', error);
    
    return new Response(
      JSON.stringify({
        success: false,
        error: (error instanceof Error ? error.message : String(error)),
        execution_id: crypto.randomUUID()
      }),
      {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 500,
      }
    );
  }
});

// Correlation factors removed - now using scientifically balanced weights instead

function getRiskLevel(score: number): 'Low' | 'Medium' | 'High' | 'Critical' {
  if (score >= 80) return 'Low';
  if (score >= 60) return 'Medium';
  if (score >= 40) return 'High';
  return 'Critical';
}

function getScoreCategory(score: number): string {
  if (score >= 90) return 'Excellent';
  if (score >= 80) return 'Good';
  if (score >= 70) return 'Fair';
  if (score >= 60) return 'Poor';
  return 'Critical';
}

function generateInsights(
  score: number,
  availableServices: [string, AIModuleScore][],
  clinicalData?: Record<string, ClinicalModuleScore>
): string[] {
  const insights: string[] = [];
  
  if (score >= 80) {
    insights.push("Your overall health indicators show positive trends across multiple domains.");
  } else if (score >= 60) {
    insights.push("Some health areas show room for improvement while others are performing well.");
  } else if (score >= 40) {
    insights.push("Several health indicators suggest attention is needed to prevent further decline.");
  } else {
    insights.push("Multiple health indicators show concerning patterns that require immediate attention.");
  }

  // Add module-specific insights
  const lowPerformingModules = availableServices.filter(([_, module]) => module.score < 60);
  if (lowPerformingModules.length > 0) {
    const moduleNames = lowPerformingModules.map(([name, _]) => name.replace('ai-', '').replace('-', ' '));
    insights.push(`Areas needing attention: ${moduleNames.join(', ')}.`);
  }

  return insights;
}

function generateRecommendations(
  score: number,
  availableServices: [string, AIModuleScore][]
): string[] {
  const recommendations: string[] = [];
  
  if (score < 70) {
    recommendations.push("Consider scheduling a comprehensive health check-up with your healthcare provider.");
  }
  
  if (score < 80) {
    recommendations.push("Focus on maintaining consistent sleep patterns and regular physical activity.");
  }

  // Add module-specific recommendations
  const criticalModules = availableServices.filter(([_, module]) => module.score < 50);
  if (criticalModules.length > 0) {
    recommendations.push("Address critical health indicators immediately with professional medical guidance.");
  }

  if (recommendations.length === 0) {
    recommendations.push("Continue maintaining your current healthy lifestyle patterns.");
  }

  return recommendations;
}