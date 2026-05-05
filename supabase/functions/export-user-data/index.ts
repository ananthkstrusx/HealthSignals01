import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.39.3";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

serve(async (req) => {
  // Handle CORS preflight
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const authHeader = req.headers.get('authorization');
    if (!authHeader) {
      throw new Error('Authorization header required');
    }

    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseAnonKey = Deno.env.get("SUPABASE_ANON_KEY")!;

    // Create user-scoped client for authentication
    const userClient = createClient(supabaseUrl, supabaseAnonKey, {
      global: { headers: { Authorization: authHeader } }
    });

    // Verify user authentication
    const { data: { user }, error: userError } = await userClient.auth.getUser();
    if (userError || !user) {
      throw new Error('Invalid authentication');
    }

    const { userId, format } = await req.json();

    // Verify user is exporting their own data
    if (userId !== user.id) {
      throw new Error('Cannot export another user\'s data');
    }

    // Fetch all user data from various tables
    const [profile, biomarkers, cognitiveAssessments, consents, appointments] = await Promise.all([
      userClient.from('profiles').select('*').eq('id', userId).single(),
      userClient.from('ai_biomarker_readings').select('*').eq('user_id', userId).order('created_at', { ascending: false }),
      userClient.from('ai_cognitive_assessments').select('*').eq('user_id', userId).order('created_at', { ascending: false }),
      userClient.from('patient_consents').select('*').eq('patient_id', userId).order('created_at', { ascending: false }),
      userClient.from('appointments').select('*').eq('user_id', userId).order('appointment_date', { ascending: false }),
    ]);

    const exportData = {
      export_metadata: {
        user_id: userId,
        export_date: new Date().toISOString(),
        format,
        version: '1.0',
      },
      profile: profile.data,
      health_data: {
        biomarker_readings: biomarkers.data || [],
        cognitive_assessments: cognitiveAssessments.data || [],
      },
      consent_history: consents.data || [],
      appointments: appointments.data || [],
    };

    let content: string;
    let mimeType: string;
    let filename: string;

    // Generate export based on format
    switch (format) {
      case 'json':
        content = JSON.stringify(exportData, null, 2);
        mimeType = 'application/json';
        filename = `forecura-health-data-${userId.slice(0, 8)}-${Date.now()}.json`;
        break;

      case 'csv':
        // Convert biomarkers to CSV format
        const biomarkersCsv = [
          ['Date', 'Scan Type', 'Heart Rate', 'Blood Pressure Systolic', 'Blood Pressure Diastolic', 'Confidence Score'],
          ...(biomarkers.data || []).map(b => [
            new Date(b.scan_date).toLocaleDateString(),
            b.scan_type || '',
            b.vitals?.heart_rate || '',
            b.vitals?.systolic_bp || '',
            b.vitals?.diastolic_bp || '',
            b.confidence_score || '',
          ])
        ].map(row => row.join(',')).join('\n');

        content = biomarkersCsv;
        mimeType = 'text/csv';
        filename = `forecura-biomarkers-${userId.slice(0, 8)}-${Date.now()}.csv`;
        break;

      case 'pdf':
        // For PDF, return JSON with instructions (actual PDF generation would require a library)
        content = JSON.stringify({
          ...exportData,
          note: 'PDF generation requires client-side rendering. Use the JSON export for complete data.',
        }, null, 2);
        mimeType = 'application/json';
        filename = `forecura-health-report-${userId.slice(0, 8)}-${Date.now()}.json`;
        break;

      default:
        throw new Error('Invalid export format');
    }

    // Log export request in database (audit trail)
    await userClient.from('data_export_requests').insert({
      user_id: userId,
      export_format: format,
      status: 'completed',
      file_size_bytes: content.length,
      completed_at: new Date().toISOString(),
    });

    // Log in security audit
    await userClient.from('security_audit_log').insert({
      user_id: userId,
      action: 'data_export_completed',
      resource_type: 'user_data',
      resource_id: userId,
      details: {
        export_format: format,
        file_size_bytes: content.length,
        timestamp: new Date().toISOString(),
      },
    });

    console.log(`Data export completed for user ${userId}, format: ${format}, size: ${content.length} bytes`);

    return new Response(
      JSON.stringify({
        success: true,
        content,
        mimeType,
        filename,
        fileSize: content.length,
      }),
      {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 200,
      }
    );
  } catch (error) {
    console.error('Export error:', error);
    return new Response(
      JSON.stringify({
        error: 'Failed to export data',
        message: error instanceof Error ? error.message : String(error),
      }),
      {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 400,
      }
    );
  }
});
