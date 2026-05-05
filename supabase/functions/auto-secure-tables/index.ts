import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.49.5'
import { getSecureCorsHeaders } from '../_shared/corsSecure.ts';
import { SecurityHeadersMiddleware } from '../_shared/securityHeaders.ts';

Deno.serve(async (req) => {
  const origin = req.headers.get('origin');
  const corsHeaders = getSecureCorsHeaders(origin || undefined);
  
  // Handle CORS preflight requests
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    
    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    const { action, table_name } = await req.json();

    let result = {};

    switch (action) {
      case 'enable_rls_all':
        // Enable RLS on all tables that don't have it
        const { data: unsecuredTables } = await supabase
          .rpc('get_tables_without_rls');

        const secured = [];
        for (const table of unsecuredTables || []) {
          try {
            await supabase
              .rpc('enable_rls_on_table', { table_name: table.table_name });
            secured.push(table.table_name);
          } catch (error) {
            console.error(`Failed to secure ${table.table_name}:`, error);
          }
        }

        result = {
          action: 'enable_rls_all',
          tables_secured: secured,
          count: secured.length
        };
        break;

      case 'apply_default_policies':
        // Apply default security policies to a specific table
        if (!table_name) {
          throw new Error('table_name is required for apply_default_policies action');
        }

        await supabase
          .rpc('apply_security_template', { target_table: table_name });

        result = {
          action: 'apply_default_policies',
          table: table_name,
          status: 'completed'
        };
        break;

      case 'emergency_lockdown':
        // Emergency action: Enable RLS on ALL public tables immediately
        const { data: allTables } = await supabase
          .rpc('get_all_public_tables');

        const lockdownResults = [];
        for (const table of allTables || []) {
          try {
            await supabase
              .rpc('enable_rls_on_table', { table_name: table.table_name });
            
            // Apply basic security policy
            await supabase
              .rpc('apply_basic_security_policy', { table_name: table.table_name });
            
            lockdownResults.push({
              table: table.table_name,
              status: 'secured'
            });
          } catch (error) {
            lockdownResults.push({
              table: table.table_name,
              status: 'failed',
              error: (error instanceof Error ? error.message : String(error))
            });
          }
        }

        // Log emergency lockdown
        await supabase
          .from('security_audit_log')
          .insert({
            user_id: null,
            action: 'EMERGENCY_SECURITY_LOCKDOWN',
            resource_type: 'database_security',
            resource_id: 'all_tables',
            details: {
              trigger: 'Recurring 395+ table vulnerability',
              tables_affected: lockdownResults.length,
              lockdown_results: lockdownResults,
              timestamp: new Date().toISOString()
            }
          });

        result = {
          action: 'emergency_lockdown',
          tables_processed: lockdownResults.length,
          results: lockdownResults
        };
        break;

      default:
        throw new Error(`Unknown action: ${action}`);
    }

    return new Response(
      JSON.stringify({
        success: true,
        result: result
      }),
      {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      }
    );

  } catch (error) {
    console.error('Auto-secure tables error:', error);
    return new Response(
      JSON.stringify({
        success: false,
        error: 'Auto-secure operation failed',
        details: (error instanceof Error ? error.message : String(error))
      }),
      {
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      }
    );
  }
});