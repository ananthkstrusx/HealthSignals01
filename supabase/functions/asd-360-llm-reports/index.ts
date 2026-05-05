import "https://deno.land/x/xhr@0.1.0/mod.ts";
import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { getSecureCorsHeaders } from '../_shared/corsSecure.ts';

serve(async (req) => {
  const origin = req.headers.get('origin')
  const corsHeaders = getSecureCorsHeaders(origin || undefined)
  
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseClient = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_ANON_KEY') ?? '',
      {
        global: {
          headers: { Authorization: req.headers.get('Authorization')! },
        },
      }
    );

    // Get user from JWT
    const {
      data: { user },
    } = await supabaseClient.auth.getUser();

    if (!user) {
      throw new Error('Unauthorized');
    }

    const { sessionId, reportType, fusionResults } = await req.json();

    console.log('Generating ASD 360° report for session:', sessionId, 'type:', reportType);

    // Generate contextual report based on type
    const reportContent = await generateContextualReport(reportType, fusionResults, supabaseClient, sessionId);

    // Store report in database
    const { data: report, error: insertError } = await supabaseClient
      .from('asd_reports')
      .insert({
        session_id: sessionId,
        report_type: reportType,
        report_content: reportContent.content,
        llm_generated_summary: reportContent.summary,
        recommendations: reportContent.recommendations,
        referral_guidance: reportContent.referralGuidance,
        report_status: 'generated',
        generated_by: 'ai_system'
      })
      .select()
      .single();

    if (insertError) {
      throw insertError;
    }

    console.log('ASD report generated successfully:', report.id);

    return new Response(JSON.stringify({
      success: true,
      reportId: report.id,
      reportType,
      summary: reportContent.summary,
      recommendations: reportContent.recommendations
    }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });

  } catch (error) {
    console.error('Error generating ASD 360° report:', error);
    return new Response(JSON.stringify({ 
      error: (error instanceof Error ? error.message : String(error)),
      details: 'ASD report generation failed'
    }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});

async function generateContextualReport(reportType: string, fusionResults: any, supabaseClient: any, sessionId: string) {
  // Get session context
  const { data: session } = await supabaseClient
    .from('asd_sessions')
    .select('*')
    .eq('id', sessionId)
    .single();

  // Get questionnaire responses
  const { data: questionnaires } = await supabaseClient
    .from('asd_questionnaire_responses')
    .select('*')
    .eq('session_id', sessionId);

  // Get observer inputs
  const { data: observations } = await supabaseClient
    .from('asd_observer_inputs')
    .select('*')
    .eq('session_id', sessionId);

  switch (reportType) {
    case 'clinician':
      return generateClinicianReport(fusionResults, session, questionnaires, observations);
    case 'caregiver':
      return generateCaregiverReport(fusionResults, session, questionnaires, observations);
    case 'triage':
      return generateTriageReport(fusionResults, session, questionnaires, observations);
    default:
      throw new Error('Invalid report type');
  }
}

function generateClinicianReport(fusionResults: any, session: any, questionnaires: any[], observations: any[]) {
  const riskTier = fusionResults.risk_tier;
  const topDrivers = fusionResults.top_risk_drivers || [];
  
  const summary = `STRUCTURED ASD 360° SCREENING REPORT

PATIENT INFORMATION:
- Age: ${session?.child_age || 'Not specified'} years
- Gender: ${session?.child_gender || 'Not specified'}
- Diagnosis Status: ${session?.diagnosis_status || 'Unknown'}

ASSESSMENT SUMMARY:
Risk Score: ${fusionResults.risk_score} (${riskTier.toUpperCase()})
Confidence Level: ${Math.round(fusionResults.multimodal_confidence * 100)}%

BEHAVIORAL OBSERVATIONS:
${topDrivers.map((driver: any) => 
  `- ${driver.behavior.replace(/_/g, ' ').toUpperCase()}: Score ${driver.score.toFixed(3)} (Confidence: ${Math.round(driver.confidence * 100)}%)`
).join('\n')}

MULTIMODAL ANALYSIS:
The assessment utilized video analysis of facial expressions, body movements, and hand gestures, combined with gait analysis, speech pattern evaluation, and physiological monitoring via rPPG technology.

CLINICAL SIGNIFICANCE:
This is a screening assessment only and should not be considered diagnostic. Results suggest ${riskTier === 'low' ? 'minimal' : riskTier === 'moderate' ? 'some' : 'significant'} behavioral patterns consistent with ASD characteristics.

DISCLAIMER: This screening tool is not a substitute for clinical diagnosis. Results should be interpreted by qualified healthcare professionals in conjunction with comprehensive clinical evaluation.`;

  const recommendations = generateClinicianRecommendations(riskTier, topDrivers);
  const referralGuidance = generateReferralGuidance(riskTier, session);

  return {
    content: {
      soap_format: {
        subjective: generateSubjective(questionnaires, observations),
        objective: generateObjective(fusionResults),
        assessment: generateAssessment(fusionResults, session),
        plan: recommendations
      },
      technical_details: fusionResults.model_explanations,
      quality_metrics: fusionResults.fusion_metadata
    },
    summary,
    recommendations,
    referralGuidance
  };
}

function generateCaregiverReport(fusionResults: any, session: any, questionnaires: any[], observations: any[]) {
  const riskTier = fusionResults.risk_tier;
  
  const summary = `ASD 360° Screening Results for Your Child

Dear Parent/Caregiver,

Thank you for completing the ASD 360° screening assessment for your child. This report provides you with insights from our comprehensive multimodal analysis.

WHAT WE OBSERVED:
Our AI system analyzed various aspects of your child's behavior, including movement patterns, communication, and social interactions during structured activities.

SCREENING RESULTS:
Overall Assessment: ${riskTier.charAt(0).toUpperCase() + riskTier.slice(1)} level indicators
Confidence in Results: ${Math.round(fusionResults.multimodal_confidence * 100)}%

KEY OBSERVATIONS:
${(fusionResults.top_risk_drivers || []).slice(0, 3).map((driver: any) => 
  `• ${formatBehaviorForParents(driver.behavior)}: We noticed some patterns that may benefit from attention`
).join('\n')}

IMPORTANT TO REMEMBER:
• This is a screening tool, not a diagnosis
• Every child develops at their own pace
• These results should be discussed with your healthcare provider
• Many behaviors observed can be addressed with appropriate support

NEXT STEPS:
${generateParentNextSteps(riskTier)}

Remember, you know your child best. This tool is designed to support, not replace, your observations and professional medical advice.`;

  const recommendations = generateParentRecommendations(riskTier);

  return {
    content: {
      plain_language_summary: summary,
      supportive_messaging: true,
      educational_resources: generateEducationalResources(),
      community_support: generateCommunitySupport()
    },
    summary,
    recommendations,
    referralGuidance: generateParentReferralGuidance(riskTier)
  };
}

function generateTriageReport(fusionResults: any, session: any, questionnaires: any[], observations: any[]) {
  const riskTier = fusionResults.risk_tier;
  
  const urgencyLevel = determineUrgencyLevel(riskTier, fusionResults.risk_score);
  
  const summary = `TRIAGE ASSESSMENT - ASD 360° SCREENING

URGENCY LEVEL: ${urgencyLevel.toUpperCase()}
Risk Tier: ${riskTier.toUpperCase()}
Overall Score: ${fusionResults.risk_score}

IMMEDIATE ACTIONS REQUIRED:
${generateTriageActions(urgencyLevel, riskTier)}

REFERRAL PRIORITY:
${generateReferralPriority(riskTier, fusionResults.risk_score)}

CLINICAL PATHWAY:
${generateClinicalPathway(riskTier, session)}

TIME SENSITIVITY:
${generateTimeSensitivity(urgencyLevel)}`;

  return {
    content: {
      urgency_level: urgencyLevel,
      triage_priority: determinePriority(riskTier),
      immediate_actions: generateTriageActions(urgencyLevel, riskTier),
      referral_timeline: generateReferralTimeline(riskTier),
      clinical_pathway: generateClinicalPathway(riskTier, session)
    },
    summary,
    recommendations: generateTriageRecommendations(urgencyLevel, riskTier),
    referralGuidance: generateTriageReferralGuidance(riskTier)
  };
}

// Helper functions for report generation
function generateClinicianRecommendations(riskTier: string, topDrivers: any[]) {
  const baseRecommendations = [
    "Comprehensive clinical evaluation recommended",
    "Consider developmental assessment tools (ADOS-2, ADI-R)",
    "Multidisciplinary team evaluation suggested"
  ];

  if (riskTier === 'high' || riskTier === 'very_high') {
    baseRecommendations.push(
      "Urgent referral to developmental pediatrician",
      "Early intervention services evaluation",
      "Family support and counseling resources"
    );
  }

  return baseRecommendations;
}

function generateParentRecommendations(riskTier: string) {
  const recommendations = [
    "Schedule a follow-up with your child's pediatrician",
    "Keep a behavior diary to track patterns",
    "Maintain consistent routines and environments"
  ];

  if (riskTier !== 'low') {
    recommendations.push(
      "Consider consulting a developmental specialist",
      "Explore early intervention programs in your area",
      "Connect with parent support groups"
    );
  }

  return recommendations;
}

function formatBehaviorForParents(behavior: string) {
  const friendlyNames: { [key: string]: string } = {
    'hand_flapping': 'Hand movement patterns',
    'social_engagement': 'Social interaction behaviors',
    'repetitive_behaviors': 'Repetitive movement patterns',
    'communication': 'Communication patterns',
    'gait_abnormalities': 'Walking patterns',
    'physiological_stress': 'Stress response patterns'
  };
  
  return friendlyNames[behavior] || behavior.replace(/_/g, ' ');
}

function generateParentNextSteps(riskTier: string) {
  if (riskTier === 'low') {
    return "Continue monitoring your child's development and maintain regular pediatric check-ups.";
  } else if (riskTier === 'moderate') {
    return "We recommend discussing these results with your pediatrician within the next 2-4 weeks.";
  } else {
    return "We recommend scheduling an appointment with your pediatrician soon to discuss these findings and potential next steps.";
  }
}

function determineUrgencyLevel(riskTier: string, riskScore: number) {
  if (riskTier === 'very_high' || riskScore > 0.8) return 'high';
  if (riskTier === 'high' || riskScore > 0.6) return 'medium';
  if (riskTier === 'moderate' || riskScore > 0.3) return 'routine';
  return 'low';
}

function generateReferralGuidance(riskTier: string, session: any) {
  return {
    priority: determinePriority(riskTier),
    suggested_specialists: ["Developmental Pediatrician", "Child Psychologist", "Speech-Language Pathologist"],
    timeline: riskTier === 'high' || riskTier === 'very_high' ? "Within 2 weeks" : "Within 1-2 months",
    additional_assessments: ["ADOS-2", "ADI-R", "Developmental milestone assessment"]
  };
}

function determinePriority(riskTier: string) {
  if (riskTier === 'very_high') return 'urgent';
  if (riskTier === 'high') return 'high';
  if (riskTier === 'moderate') return 'medium';
  return 'routine';
}

function generateSubjective(questionnaires: any[], observations: any[]) {
  return "Parent-reported concerns and observations from structured questionnaires and real-time behavioral observations.";
}

function generateObjective(fusionResults: any) {
  return `Multimodal AI analysis revealing risk score of ${fusionResults.risk_score} with ${Math.round(fusionResults.multimodal_confidence * 100)}% confidence.`;
}

function generateAssessment(fusionResults: any, session: any) {
  return `Screening assessment indicates ${fusionResults.risk_tier} level behavioral patterns. Further clinical evaluation recommended.`;
}

function generateEducationalResources() {
  return [
    "Understanding ASD: A Parent's Guide",
    "Early Signs and Developmental Milestones",
    "Supporting Your Child's Development"
  ];
}

function generateCommunitySupport() {
  return [
    "Local ASD parent support groups",
    "Online communities and forums",
    "Family resource centers"
  ];
}

function generateParentReferralGuidance(riskTier: string) {
  return {
    when_to_seek_help: riskTier !== 'low' ? "Soon" : "As part of routine care",
    what_to_expect: "Comprehensive developmental evaluation",
    questions_to_ask: [
      "What additional assessments are recommended?",
      "What support services are available?",
      "How can I best support my child's development?"
    ]
  };
}

function generateTriageActions(urgencyLevel: string, riskTier: string) {
  if (urgencyLevel === 'high') {
    return ["Immediate referral to developmental specialist", "Priority scheduling", "Family support coordination"];
  }
  return ["Schedule comprehensive evaluation", "Provide family resources", "Monitor development"];
}

function generateReferralPriority(riskTier: string, riskScore: number) {
  return riskTier === 'high' || riskTier === 'very_high' ? 'Priority' : 'Standard';
}

function generateClinicalPathway(riskTier: string, session: any) {
  return `Standard developmental assessment pathway with ${riskTier} priority level.`;
}

function generateTimeSensitivity(urgencyLevel: string) {
  const timelines: { [key: string]: string } = {
    'high': 'Within 1 week',
    'medium': 'Within 2-4 weeks',
    'routine': 'Within 1-2 months',
    'low': 'Within 3 months'
  };
  
  return timelines[urgencyLevel] || 'As clinically appropriate';
}

function generateTriageRecommendations(urgencyLevel: string, riskTier: string) {
  return [
    `${urgencyLevel.charAt(0).toUpperCase() + urgencyLevel.slice(1)} priority referral`,
    "Comprehensive developmental evaluation",
    "Family support services"
  ];
}

function generateTriageReferralGuidance(riskTier: string) {
  return {
    pathway: "Developmental pediatrics",
    timeline: determinePriority(riskTier),
    additional_services: ["Speech therapy evaluation", "Occupational therapy assessment"]
  };
}

function generateReferralTimeline(riskTier: string) {
  const timelines: { [key: string]: string } = {
    'very_high': 'Within 1 week',
    'high': 'Within 2 weeks',
    'moderate': 'Within 1 month',
    'low': 'Within 3 months'
  };
  
  return timelines[riskTier] || 'As clinically appropriate';
}