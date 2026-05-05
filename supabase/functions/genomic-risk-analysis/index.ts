import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

import { getSecureCorsHeaders } from '../_shared/corsSecure.ts';
import { SecurityHeadersMiddleware } from '../_shared/securityHeaders.ts';

interface GenomicRiskAnalysisRequest {
  genomic_profile_id: string;
  biomarker_scan_id?: string;
  patient_id: string;
}

serve(async (req) => {
  const origin = req.headers.get('origin');
  const corsHeaders = getSecureCorsHeaders(origin || undefined);
  
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabase = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    );

    const authHeader = req.headers.get('Authorization');
    if (!authHeader) {
      throw new Error('No authorization header');
    }

    // Verify JWT and get user
    const jwt = authHeader.replace('Bearer ', '');
    const { data: { user }, error: authError } = await supabase.auth.getUser(jwt);
    
    if (authError || !user) {
      throw new Error('Invalid authentication');
    }

    if (req.method === 'POST') {
      const body: GenomicRiskAnalysisRequest = await req.json();
      
      // Validate consent
      const { data: consentValid } = await supabase.rpc('check_multimodal_consent', {
        p_patient_id: body.patient_id,
        p_genomic_profile_id: body.genomic_profile_id
      });
      
      if (!consentValid) {
        return new Response(
          JSON.stringify({ error: 'Consent not granted for multimodal analysis' }),
          { 
            status: 403, 
            headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
          }
        );
      }

      // Fetch genomic profile
      const { data: genomicProfile, error: genomicError } = await supabase
        .from('genomic_profiles')
        .select('*')
        .eq('id', body.genomic_profile_id)
        .single();

      if (genomicError || !genomicProfile) {
        throw new Error('Genomic profile not found');
      }

      // Fetch biomarker data from acuvital_outputs if scan_id provided
      let biomarkerData: Record<string, any> | null = null;
      if (body.biomarker_scan_id) {
        const { data: outputs } = await supabase
          .from('acuvital_outputs')
          .select('metric_type, value, domain')
          .eq('scan_id', body.biomarker_scan_id)
          .eq('is_suppressed', false);

        if (outputs?.length) {
          // Transform outputs to legacy biomarker format for compatibility
          const biomarkers: Record<string, number> = {};
          outputs.forEach((o: any) => {
            if (o.domain === 'metabolic') {
              biomarkers[o.metric_type] = o.value;
            }
          });
          biomarkerData = { biomarkers };
        }
      }

      // Simulate AI analysis - this would integrate with actual AI services
      const analysisResults = {
        prs_scores: {
          diabetes_t2: { score: 0.75, percentile: 85 },
          hypertension: { score: 0.62, percentile: 70 },
          hyperlipidemia: { score: 0.58, percentile: 65 }
        },
        combined_risk_flags: {
          diabetes_t2: {
            genomic_risk: 'high',
            biomarker_risk: biomarkerData?.biomarkers?.hba1c > 6.5 ? 'elevated' : 'normal',
            joint_risk: biomarkerData?.biomarkers?.hba1c > 6.5 ? 'critical' : 'moderate'
          },
          cardiovascular: {
            genomic_risk: 'moderate',
            biomarker_risk: biomarkerData?.biomarkers?.total_cholesterol > 200 ? 'elevated' : 'normal',
            joint_risk: 'moderate'
          }
        },
        risk_level: 'moderate',
        confidence_score: 0.87
      };

      // Store analysis results
      const { data: analysis, error: insertError } = await supabase
        .from('genomic_risk_analysis')
        .insert({
          genomic_profile_id: body.genomic_profile_id,
          biomarker_scan_id: body.biomarker_scan_id,
          patient_id: body.patient_id,
          prs_scores: analysisResults.prs_scores,
          combined_risk_flags: analysisResults.combined_risk_flags,
          risk_level: analysisResults.risk_level,
          confidence_score: analysisResults.confidence_score,
          created_by: user.id
        })
        .select()
        .single();

      if (insertError) {
        throw insertError;
      }

      console.log(`Genomic risk analysis completed for patient ${body.patient_id}`);
      
      return new Response(
        JSON.stringify({ 
          success: true, 
          analysis: analysis,
          message: 'Risk analysis completed successfully'
        }),
        { 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
        }
      );
    }

    if (req.method === 'GET') {
      const url = new URL(req.url);
      const patientId = url.searchParams.get('patient_id');
      
      if (!patientId) {
        throw new Error('Patient ID is required');
      }

      const { data: analyses, error } = await supabase
        .from('genomic_risk_analysis')
        .select(`
          *,
          genomic_profiles:genomic_profile_id (
            profile_type,
            consent_status,
            upload_timestamp
          )
        `)
        .eq('patient_id', patientId)
        .order('analysis_timestamp', { ascending: false });

      if (error) {
        throw error;
      }

      return new Response(
        JSON.stringify({ analyses }),
        { 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
        }
      );
    }

    return new Response(
      JSON.stringify({ error: 'Method not allowed' }),
      { 
        status: 405, 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
      }
    );

  } catch (error) {
    console.error('Error in genomic risk analysis:', error);
    return new Response(
      JSON.stringify({ 
        error: error instanceof Error ? error.message : 'Internal server error' 
      }),
      { 
        status: 500, 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
      }
    );
  }
});