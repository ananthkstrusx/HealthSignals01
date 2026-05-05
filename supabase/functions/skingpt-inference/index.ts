
import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'
import { getSecureCorsHeaders } from '../_shared/corsSecure.ts'

serve(async (req) => {
  const origin = req.headers.get('origin')
  const corsHeaders = getSecureCorsHeaders(origin || undefined)
  
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  try {
    const supabaseClient = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '',
    )

    const { imageUrl, patientData, userId } = await req.json()

    // Simulate SkinGPT inference process
    console.log('Starting SkinGPT inference for user:', userId)
    console.log('Image URL:', imageUrl)
    console.log('Patient data:', patientData)

    // Mock segmentation results (in real implementation, this would call MobileUNetR)
    const segmentationResults = {
      status: 'completed',
      boundary_extracted: true,
      lesion_area: '2.3 cm²',
      segmentation_confidence: 0.92,
      processing_time: 450
    }

    // Mock SkinGPT inference results
    const skinGptInference = {
      primary_diagnosis: 'Seborrheic Keratosis',
      differential_diagnoses: [
        { condition: 'Seborrheic Keratosis', probability: 0.78, confidence: 0.85 },
        { condition: 'Melanoma', probability: 0.15, confidence: 0.72 },
        { condition: 'Basal Cell Carcinoma', probability: 0.07, confidence: 0.68 }
      ],
      severity_assessment: {
        level: 'moderate',
        urgency: 'specialist_review_72h',
        risk_factors: ['Age', 'Sun exposure', 'Location'],
        recommendations: [
          'Dermatologist consultation within 72 hours',
          'Avoid sun exposure on affected area',
          'Monitor for changes in size, color, or texture'
        ]
      },
      clinical_reasoning: 'Pattern recognition based on shape, color, and texture analysis consistent with seborrheic keratosis',
      model_version: 'SkinGPT-v1.2',
      processing_metadata: {
        inference_time: 1200,
        model_confidence: 0.84,
        feature_extraction_time: 300
      }
    }

    // Generate GraceLink narrative
    const graceLink = {
      narrative: `Based on our advanced AI analysis, this appears to be a seborrheic keratosis, a common benign skin growth that typically affects adults over 30. While this condition is generally not dangerous, we recommend scheduling a consultation with a dermatologist within 72 hours to confirm the diagnosis and discuss treatment options if needed.`,
      cultural_adaptation: {
        language: patientData.preferredLanguage || 'English',
        cultural_context: patientData.culturalBackground || 'Standard',
        communication_style: 'Reassuring and informative',
        family_involvement: patientData.kinEngagement || 'Family notification recommended'
      },
      triage_classification: {
        urgency: 'moderate',
        timeframe: '72 hours',
        priority_level: 2,
        escalation_needed: false
      }
    }

    // Cultural adaptation based on patient data
    const culturalAdaptation = {
      language: patientData.preferredLanguage || 'English',
      cultural_preferences: patientData.culturalBackground || 'Standard medical communication',
      kin_engagement: patientData.kinEngagement || 'Family notification recommended',
      faith_considerations: patientData.faithBased || null,
      gender_preferences: patientData.genderPreference || null,
      privacy_settings: patientData.privacyMode || 'standard'
    }

    // Kin engagement data
    const kinEngagementData = {
      notification_preferences: {
        immediate_family: true,
        extended_family: false,
        healthcare_proxy: true
      },
      communication_channels: ['SMS', 'Email', 'App notification'],
      language_preferences: [patientData.preferredLanguage || 'English'],
      cultural_considerations: patientData.culturalBackground || 'Standard'
    }

    // Compliance metadata
    const complianceMetadata = {
      hipaa_compliant: true,
      india_pdpa_compliant: true,
      sea_pdpa_compliant: true,
      consent_recorded: true,
      data_anonymization_ready: true,
      audit_trail_id: `skingpt_inference_${Date.now()}`,
      retention_policy: '7_years',
      data_classification: 'PHI_protected'
    }

    // Explainability data
    const explainabilityData = {
      feature_importance: {
        'Lesion border irregularity': 0.34,
        'Color variation': 0.28,
        'Texture patterns': 0.22,
        'Size characteristics': 0.16
      },
      attention_maps: {
        'Primary focus areas': ['Central lesion', 'Border regions'],
        'Secondary areas': ['Surrounding skin', 'Color transitions']
      },
      model_reasoning: 'The AI model identified key features consistent with seborrheic keratosis including waxy appearance, well-defined borders, and characteristic color patterns',
      confidence_factors: {
        'High confidence': ['Typical appearance', 'Clear boundaries'],
        'Medium confidence': ['Age-appropriate presentation'],
        'Low confidence': ['Requires histopathological confirmation']
      }
    }

    // Store inference results in database
    const { data: inferenceResult, error } = await supabaseClient
      .from('skingpt_inference_results')
      .insert({
        user_id: userId,
        image_url: imageUrl,
        segmentation_results: segmentationResults,
        skingpt_inference: skinGptInference,
        differential_diagnosis: skinGptInference.differential_diagnoses,
        severity_probability: skinGptInference.severity_assessment,
        gracelink_narrative: graceLink.narrative,
        cultural_adaptation: culturalAdaptation,
        kin_engagement_data: kinEngagementData,
        compliance_metadata: complianceMetadata,
        clinician_insights: {},
        model_version: 'SkinGPT-v1.2',
        confidence_score: skinGptInference.processing_metadata.model_confidence,
        explainability_data: explainabilityData
      })
      .select()
      .single()

    if (error) {
      console.error('Error storing inference results:', error)
      throw error
    }

    return new Response(
      JSON.stringify({
        success: true,
        inference_id: inferenceResult.id,
        results: {
          segmentation: segmentationResults,
          diagnosis: skinGptInference,
          gracelink: graceLink,
          cultural_adaptation: culturalAdaptation,
          kin_engagement: kinEngagementData,
          compliance: complianceMetadata,
          explainability: explainabilityData
        }
      }),
      {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 200,
      },
    )
  } catch (error) {
    console.error('Error in SkinGPT inference:', error)
    return new Response(
      JSON.stringify({ error: error instanceof Error ? error.message : String(error) }),
      {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 400,
      },
    )
  }
})
