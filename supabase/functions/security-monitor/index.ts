import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.49.5'
import { getRequestCorsHeaders, handleCorsPreflightRequest } from '../_shared/applySecureCors.ts';

interface SecurityMonitoringRequest {
  action: 'generate_report' | 'check_violations' | 'get_status';
  startDate?: string;
  endDate?: string;
}

Deno.serve(async (req) => {
  console.log('🔒 Security Monitor function called')

  // SECURITY FIX: Handle CORS with secure validation
  const corsPreflightResponse = handleCorsPreflightRequest(req);
  if (corsPreflightResponse) return corsPreflightResponse;
  
  const corsHeaders = getRequestCorsHeaders(req);

  try {
    // Initialize Supabase client
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!
    const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
    
    const supabase = createClient(supabaseUrl, supabaseKey, {
      auth: {
        autoRefreshToken: false,
        persistSession: false
      }
    })

    // Get the authorization header
    const authHeader = req.headers.get('Authorization')
    if (!authHeader) {
      console.error('❌ No authorization header')
      return new Response(
        JSON.stringify({ error: 'Authentication required' }),
        { 
          status: 401, 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
        }
      )
    }

    // Verify user authentication
    const { data: { user }, error: userError } = await supabase.auth.getUser(
      authHeader.replace('Bearer ', '')
    )

    if (userError || !user) {
      console.error('❌ Authentication failed:', userError)
      return new Response(
        JSON.stringify({ error: 'Invalid authentication' }),
        { 
          status: 401, 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
        }
      )
    }

    // Check if user has admin permissions
    const { data: userRoles, error: roleError } = await supabase
      .from('user_roles')
      .select('role')
      .eq('user_id', user.id)
      .in('role', ['super_user', 'org_admin'])

    if (roleError || !userRoles || userRoles.length === 0) {
      console.error('❌ Insufficient permissions')
      return new Response(
        JSON.stringify({ error: 'Admin permissions required' }),
        { 
          status: 403, 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
        }
      )
    }

    // Parse request body
    let requestData: SecurityMonitoringRequest = { action: 'get_status' }
    
    if (req.method === 'POST') {
      const body = await req.text()
      if (body) {
        requestData = JSON.parse(body)
      }
    }

    console.log('🔍 Processing security monitoring request:', requestData.action)

    let responseData: any = {}

    switch (requestData.action) {
      case 'generate_report': {
        const startDate = requestData.startDate || new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString()
        const endDate = requestData.endDate || new Date().toISOString()

        console.log('📊 Generating security report for period:', startDate, 'to', endDate)

        // Call the security report function
        const { data: reportData, error: reportError } = await supabase
          .rpc('generate_security_report', {
            start_date: startDate,
            end_date: endDate
          })

        if (reportError) {
          console.error('❌ Error generating security report:', reportError)
          throw reportError
        }

        responseData = {
          report: reportData,
          period: { start: startDate, end: endDate },
          generated_at: new Date().toISOString()
        }
        break
      }

      case 'check_violations': {
        console.log('🚨 Running security violation detection')

        // Run security violation detection
        const { error: violationError } = await supabase
          .rpc('detect_security_violations')

        if (violationError) {
          console.error('❌ Error checking violations:', violationError)
          throw violationError
        }

        // Get recent violations
        const { data: violations, error: violationsQueryError } = await supabase
          .from('security_audit_log')
          .select('*')
          .eq('action', 'security_violation_detected')
          .gte('created_at', new Date(Date.now() - 60 * 60 * 1000).toISOString()) // Last hour
          .order('created_at', { ascending: false })

        if (violationsQueryError) {
          console.error('❌ Error querying violations:', violationsQueryError)
          throw violationsQueryError
        }

        responseData = {
          violations_checked: true,
          recent_violations: violations || [],
          check_time: new Date().toISOString()
        }
        break
      }

      case 'get_status': {
        console.log('📈 Getting security status')

        // Get database security status
        const { data: securityStatus, error: statusError } = await supabase
          .rpc('check_database_security_status')

        if (statusError) {
          console.error('❌ Error getting security status:', statusError)
          throw statusError
        }

        // Get recent audit log count
        const { count: auditCount, error: countError } = await supabase
          .from('security_audit_log')
          .select('*', { count: 'exact', head: true })
          .gte('created_at', new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString())

        if (countError) {
          console.error('❌ Error getting audit count:', countError)
        }

        responseData = {
          security_checks: securityStatus || [],
          audit_events_24h: auditCount || 0,
          status_time: new Date().toISOString(),
          system_health: 'operational'
        }
        break
      }

      default:
        throw new Error(`Unknown action: ${requestData.action}`)
    }

    console.log('✅ Security monitoring request completed successfully')

    // Log the security monitoring access
    await supabase
      .from('security_audit_log')
      .insert({
        user_id: user.id,
        action: 'security_monitoring_access',
        resource_type: 'security_dashboard',
        details: {
          action: requestData.action,
          timestamp: new Date().toISOString(),
          user_agent: req.headers.get('user-agent')
        }
      })

    return new Response(
      JSON.stringify({
        success: true,
        data: responseData
      }),
      { 
        headers: { 
          ...corsHeaders, 
          'Content-Type': 'application/json' 
        } 
      }
    )

  } catch (error) {
    console.error('❌ Security monitoring error:', error)
    
    return new Response(
      JSON.stringify({ 
        success: false,
        error: (error instanceof Error ? error.message : String(error)) || 'Internal server error',
        timestamp: new Date().toISOString()
      }),
      { 
        status: 500, 
        headers: { 
          ...corsHeaders, 
          'Content-Type': 'application/json' 
        } 
      }
    )
  }
})