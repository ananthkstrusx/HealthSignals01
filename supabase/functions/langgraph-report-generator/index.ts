import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.39.3";
import { z } from 'https://deno.land/x/zod@v3.22.4/mod.ts';
import { getSecureCorsHeaders } from '../_shared/corsSecure.ts';
import { userIdSchema, handleValidationError } from '../_shared/inputValidation.ts';

interface AgentContext {
  reportType: string;
  patientId: string;
  templateConfig: any;
  data: any;
  currentAgent: string;
  executionLog: any[];
}

interface AgentResult {
  success: boolean;
  data: any;
  error?: string;
  executionTime: number;
}

// Agent implementations
async function callAI(systemPrompt: string, userPrompt: string): Promise<string> {
  const lovableApiKey = Deno.env.get('LOVABLE_API_KEY');
  
  const response = await fetch('https://ai.gateway.lovable.dev/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${lovableApiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      model: 'google/gemini-2.5-flash',
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: userPrompt }
      ],
      temperature: 0.7,
      max_tokens: 4096,
    }),
  });

  if (!response.ok) {
    const errorText = await response.text();
    console.error('AI API error:', response.status, errorText);
    throw new Error(`AI API error: ${response.status}`);
  }

  const result = await response.json();
  return result.choices[0].message.content;
}

async function dataExtractorAgent(context: AgentContext, supabase: any): Promise<AgentResult> {
  const startTime = Date.now();
  
  try {
    // Extract data from multiple sources
    const { data: biomarkers } = await supabase
      .from('ai_biomarker_readings')
      .select('*')
      .eq('user_id', context.patientId)
      .order('created_at', { ascending: false })
      .limit(5);

    const { data: vitals } = await supabase
      .from('enhanced_vitals')
      .select('*')
      .eq('user_id', context.patientId)
      .order('reading_date', { ascending: false })
      .limit(10);

    const { data: cognitive } = await supabase
      .from('ai_cognitive_assessments')
      .select('*')
      .eq('user_id', context.patientId)
      .order('created_at', { ascending: false })
      .limit(3);

    const { data: wellbeing } = await supabase
      .from('ai_wellbeing_scores')
      .select('*')
      .eq('user_id', context.patientId)
      .order('created_at', { ascending: false })
      .limit(5);

    const { data: profile } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', context.patientId)
      .single();

    return {
      success: true,
      data: {
        biomarkers,
        vitals,
        cognitive,
        wellbeing,
        profile
      },
      executionTime: Date.now() - startTime
    };
  } catch (error) {
    console.error('DataExtractorAgent error:', error);
    return {
      success: false,
      data: null,
      error: error.message,
      executionTime: Date.now() - startTime
    };
  }
}

async function summarizerAgent(context: AgentContext): Promise<AgentResult> {
  const startTime = Date.now();
  
  try {
    const systemPrompt = context.templateConfig.prompts?.system || 
      "You are an AI assistant that summarizes medical data accurately and concisely.";
    
    const userPrompt = `Summarize the following patient data for a ${context.reportType} report:
    
Biomarkers: ${JSON.stringify(context.data.biomarkers?.slice(0, 2))}
Vitals: ${JSON.stringify(context.data.vitals?.slice(0, 3))}
Cognitive: ${JSON.stringify(context.data.cognitive?.slice(0, 1))}
Wellbeing: ${JSON.stringify(context.data.wellbeing?.slice(0, 2))}

Provide a concise, structured summary highlighting key findings.`;

    const summary = await callAI(systemPrompt, userPrompt);

    return {
      success: true,
      data: { summary },
      executionTime: Date.now() - startTime
    };
  } catch (error) {
    console.error('SummarizerAgent error:', error);
    return {
      success: false,
      data: null,
      error: error.message,
      executionTime: Date.now() - startTime
    };
  }
}

async function formatterAgent(context: AgentContext): Promise<AgentResult> {
  const startTime = Date.now();
  
  try {
    const format = context.templateConfig.format || 'standard';
    const sections = context.templateConfig.sections || [];

    const systemPrompt = `You are a medical report formatter. Format the data according to ${format} format.`;
    const userPrompt = `Format this summary into a professional ${context.reportType} report with these sections: ${sections.join(', ')}.

Summary: ${context.data.summary}

Return a well-structured report in markdown format.`;

    const formattedReport = await callAI(systemPrompt, userPrompt);

    return {
      success: true,
      data: { formattedReport, format },
      executionTime: Date.now() - startTime
    };
  } catch (error) {
    console.error('FormatterAgent error:', error);
    return {
      success: false,
      data: null,
      error: error.message,
      executionTime: Date.now() - startTime
    };
  }
}

async function validatorAgent(context: AgentContext): Promise<AgentResult> {
  const startTime = Date.now();
  
  try {
    const complianceRequirements = context.templateConfig.compliance || [];
    
    const systemPrompt = "You are a regulatory compliance validator for medical reports.";
    const userPrompt = `Validate this report for compliance with: ${complianceRequirements.join(', ')}.

Report: ${context.data.formattedReport}

Return: {"compliant": true/false, "issues": [], "recommendations": []}`;

    const validationResult = await callAI(systemPrompt, userPrompt);
    const validation = JSON.parse(validationResult);

    return {
      success: true,
      data: { validation },
      executionTime: Date.now() - startTime
    };
  } catch (error) {
    console.error('ValidatorAgent error:', error);
    return {
      success: false,
      data: null,
      error: error.message,
      executionTime: Date.now() - startTime
    };
  }
}

async function narrativeAgent(context: AgentContext): Promise<AgentResult> {
  const startTime = Date.now();
  
  try {
    if (context.reportType !== 'patient_narrative' && context.reportType !== 'biomarker_narrative') {
      return {
        success: true,
        data: { narrative: null },
        executionTime: Date.now() - startTime
      };
    }

    const tone = context.templateConfig.tone || 'professional';
    const systemPrompt = `You are a patient communication specialist. Use a ${tone} tone.`;
    const userPrompt = `Create a patient-friendly explanation of this report:

${context.data.formattedReport}

Make it easy to understand, reassuring, and actionable.`;

    const narrative = await callAI(systemPrompt, userPrompt);

    return {
      success: true,
      data: { narrative },
      executionTime: Date.now() - startTime
    };
  } catch (error) {
    console.error('NarrativeAgent error:', error);
    return {
      success: false,
      data: null,
      error: error.message,
      executionTime: Date.now() - startTime
    };
  }
}

async function accessControlAgent(context: AgentContext, supabase: any, userId: string): Promise<AgentResult> {
  const startTime = Date.now();
  
  try {
    const { data: permissions } = await supabase
      .rpc('get_user_report_permissions', { p_user_id: userId });

    const canGenerate = permissions?.[0]?.can_generate_reports || false;
    const allowedTypes = permissions?.[0]?.allowed_report_types || [];

    if (!canGenerate || !allowedTypes.includes(context.reportType)) {
      return {
        success: false,
        data: null,
        error: 'Insufficient permissions to generate this report type',
        executionTime: Date.now() - startTime
      };
    }

    return {
      success: true,
      data: { authorized: true, permissions },
      executionTime: Date.now() - startTime
    };
  } catch (error) {
    console.error('AccessControlAgent error:', error);
    return {
      success: false,
      data: null,
      error: error.message,
      executionTime: Date.now() - startTime
    };
  }
}

async function visibilityAuthorizerAgent(context: AgentContext): Promise<AgentResult> {
  const startTime = Date.now();
  
  try {
    // Default visibility based on report type
    const defaultVisibility = context.reportType === 'patient_narrative' || 
                             context.reportType === 'biomarker_narrative';

    return {
      success: true,
      data: { 
        defaultVisibility,
        requiresAuthorization: true 
      },
      executionTime: Date.now() - startTime
    };
  } catch (error) {
    console.error('VisibilityAuthorizerAgent error:', error);
    return {
      success: false,
      data: null,
      error: error.message,
      executionTime: Date.now() - startTime
    };
  }
}

async function auditLoggerAgent(
  context: AgentContext, 
  supabase: any, 
  userId: string,
  reportId: string
): Promise<AgentResult> {
  const startTime = Date.now();
  
  try {
    await supabase
      .from('security_audit_log')
      .insert({
        user_id: userId,
        action: 'report_generation',
        resource_type: 'agentic_report',
        resource_id: reportId,
        details: {
          report_type: context.reportType,
          patient_id: context.patientId,
          execution_log: context.executionLog,
          timestamp: new Date().toISOString()
        }
      });

    return {
      success: true,
      data: { logged: true },
      executionTime: Date.now() - startTime
    };
  } catch (error) {
    console.error('AuditLoggerAgent error:', error);
    return {
      success: false,
      data: null,
      error: error.message,
      executionTime: Date.now() - startTime
    };
  }
}

async function outputDeliveryAgent(
  context: AgentContext,
  supabase: any,
  userId: string,
  reportId: string
): Promise<AgentResult> {
  const startTime = Date.now();
  
  try {
    // Update existing report record with final content
    const { data: report, error: reportError } = await supabase
      .from('agentic_reports')
      .update({
        report_content: {
          summary: context.data.summary,
          formattedReport: context.data.formattedReport,
          narrative: context.data.narrative,
          validation: context.data.validation,
          rawData: {
            biomarkers: context.data.biomarkers?.slice(0, 1),
            vitals: context.data.vitals?.slice(0, 2)
          }
        },
        report_metadata: {
          templateConfig: context.templateConfig,
          generatedAt: new Date().toISOString(),
          agentExecutionLog: context.executionLog,
          status: 'completed'
        },
        visible_to_patient: context.data.defaultVisibility || false
      })
      .eq('id', reportId)
      .select()
      .single();

    if (reportError) throw reportError;

    return {
      success: true,
      data: { report },
      executionTime: Date.now() - startTime
    };
  } catch (error) {
    console.error('OutputDeliveryAgent error:', error);
    return {
      success: false,
      data: null,
      error: error.message,
      executionTime: Date.now() - startTime
    };
  }
}

// Input validation schema
const requestSchema = z.object({
  reportType: z.string().min(1).max(100),
  patientId: userIdSchema,
  templateId: userIdSchema
});

serve(async (req) => {
  const origin = req.headers.get('origin');
  const corsHeaders = getSecureCorsHeaders(origin);

  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    console.log('=== LangGraph Report Generator Started ===');
    
    const authHeader = req.headers.get('Authorization');
    console.log('Auth header present:', !!authHeader);
    
    if (!authHeader) {
      console.error('No authorization header found');
      throw new Error('Unauthorized: No authorization header');
    }

    // Extract JWT token from "Bearer <token>" format
    const jwt = authHeader.replace('Bearer ', '');
    console.log('JWT token extracted, length:', jwt.length);

    const supabaseClient = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_ANON_KEY') ?? '',
      {
        global: {
          headers: { Authorization: `Bearer ${jwt}` },
        },
      }
    );

    // Pass JWT directly to getUser()
    const { data: { user }, error: authError } = await supabaseClient.auth.getUser(jwt);
    
    console.log('Auth check result:', { userId: user?.id, authError });
    
    if (authError) {
      console.error('Auth error:', authError);
      throw new Error(`Authentication failed: ${authError.message}`);
    }
    
    if (!user) {
      console.error('No user found after auth check');
      throw new Error('Unauthorized: Invalid or expired token');
    }
    
    console.log('User authenticated:', user.id);

    const body = await req.json();
    
    // Validate input
    const validationResult = requestSchema.safeParse(body);
    if (!validationResult.success) {
      return handleValidationError(validationResult.error, corsHeaders);
    }
    
    const { reportType, patientId, templateId } = validationResult.data;

    // Get template configuration
    const { data: template } = await supabaseClient
      .from('report_templates')
      .select('*')
      .eq('id', templateId)
      .single();

    if (!template) {
      throw new Error('Template not found');
    }

    // Fetch organization for potential org-level reports
    const { data: profile } = await supabaseClient
      .from('profiles')
      .select('organization_id')
      .eq('id', user.id)
      .maybeSingle();

    const orgId = profile?.organization_id ?? null;

    // Create report record first (status: processing)
    const { data: report, error: reportError } = await supabaseClient
      .from('agentic_reports')
      .insert({
        report_type: reportType,
        patient_id: patientId,
        organization_id: orgId,
        generated_by: user.id,
        report_content: {},
        report_metadata: { status: 'processing', started_at: new Date().toISOString() },
        visible_to_patient: false
      })
      .select()
      .single();

    if (reportError || !report) {
      console.error('Failed to create report:', reportError);
      throw new Error(`Failed to create report: ${reportError?.message || 'Unknown error'}`);
    }

    console.log('Report created:', report.id);

    const context: AgentContext = {
      reportType,
      patientId,
      templateConfig: template.template_config,
      data: {},
      currentAgent: '',
      executionLog: []
    };

    // Execute LangGraph agent pipeline
    const agents = [
      { name: 'AccessControlAgent', fn: () => accessControlAgent(context, supabaseClient, user.id) },
      { name: 'DataExtractorAgent', fn: () => dataExtractorAgent(context, supabaseClient) },
      { name: 'SummarizerAgent', fn: () => summarizerAgent(context) },
      { name: 'FormatterAgent', fn: () => formatterAgent(context) },
      { name: 'ValidatorAgent', fn: () => validatorAgent(context) },
      { name: 'NarrativeAgent', fn: () => narrativeAgent(context) },
      { name: 'VisibilityAuthorizerAgent', fn: () => visibilityAuthorizerAgent(context) },
    ];

    for (const agent of agents) {
      context.currentAgent = agent.name;
      const result = await agent.fn();
      
      context.executionLog.push({
        agent: agent.name,
        success: result.success,
        executionTime: result.executionTime,
        timestamp: new Date().toISOString()
      });

      if (!result.success) {
        await supabaseClient
          .from('agentic_reports')
          .update({
            report_metadata: {
              status: 'failed',
              error: result.error,
              executionLog: context.executionLog
            }
          })
          .eq('id', report.id);

        throw new Error(`${agent.name} failed: ${result.error}`);
      }

      context.data = { ...context.data, ...result.data };
    }

    // Output delivery - update the report with final content
    const deliveryResult = await outputDeliveryAgent(context, supabaseClient, user.id, report.id);
    if (!deliveryResult.success) {
      throw new Error(`OutputDeliveryAgent failed: ${deliveryResult.error}`);
    }

    context.executionLog.push({
      agent: 'OutputDeliveryAgent',
      success: true,
      executionTime: deliveryResult.executionTime,
      timestamp: new Date().toISOString()
    });

    // Persist final execution log on the report
    await supabaseClient
      .from('agentic_reports')
      .update({
        report_metadata: {
          ...(deliveryResult.data.report?.report_metadata || {}),
          status: 'completed',
          executionLog: context.executionLog
        }
      })
      .eq('id', deliveryResult.data.report.id);

    return new Response(
      JSON.stringify({
        success: true,
        report: deliveryResult.data.report,
        executionLog: context.executionLog
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error) {
    console.error('Error:', error);
    return new Response(
      JSON.stringify({ error: error.message }),
      { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
