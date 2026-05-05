import { serve } from "https://deno.land/std@0.131.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.20.0";

// SECURITY: Secure CORS headers with allowlist
const getAllowedOrigins = (): string[] => {
  return [
    'http://localhost:3000',
    'http://localhost:5173',
    'http://127.0.0.1:3000',
    'http://127.0.0.1:5173',
    'https://zoqyxfvwyxeufqeiltad.supabase.co',
    'https://lovable.dev'
  ];
};

const getSecureCorsHeaders = (requestOrigin?: string) => {
  const allowedOrigins = getAllowedOrigins();
  const isOriginAllowed = requestOrigin && allowedOrigins.includes(requestOrigin);
  
  // SECURITY: Reject unrecognized origins by omitting Access-Control-Allow-Origin
  const headers: Record<string, string> = {
    'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Content-Security-Policy': "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: https:; connect-src 'self' https://zoqyxfvwyxeufqeiltad.supabase.co;",
    'X-Content-Type-Options': 'nosniff',
    'Referrer-Policy': 'strict-origin-when-cross-origin'
  };
  
  // Only set Access-Control-Allow-Origin for recognized origins
  if (isOriginAllowed && requestOrigin) {
    headers['Access-Control-Allow-Origin'] = requestOrigin;
  }
  
  return headers;
};

serve(async (req) => {
  const corsHeaders = getSecureCorsHeaders(req.headers.get('origin') || undefined);
  
  // Handle CORS preflight requests
  if (req.method === 'OPTIONS') {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    // SECURITY: Require authentication
    const authHeader = req.headers.get('authorization');
    if (!authHeader) {
      throw new Error('Authorization header required');
    }

    // Create user-scoped client for authorization check
    const supabaseUrl = Deno.env.get("SUPABASE_URL") ?? "";
    const supabaseAnonKey = Deno.env.get("SUPABASE_ANON_KEY") ?? "";
    
    const userSupabase = createClient(supabaseUrl, supabaseAnonKey, {
      global: { headers: { Authorization: authHeader } }
    });

    // Get authenticated user
    const { data: { user }, error: userError } = await userSupabase.auth.getUser();
    if (userError || !user) {
      throw new Error('Invalid authentication');
    }

    // SECURITY: Check if user is admin using secure function
    const { data: isAdmin, error: adminError } = await userSupabase.rpc('is_admin_secure');
    if (adminError || !isAdmin) {
      throw new Error('Insufficient privileges - admin access required');
    }

    // Get the request body containing the email to delete
    const { email } = await req.json();

    if (!email) {
      throw new Error("Email is required");
    }

    // Create service role client only for the actual deletion
    const supabaseServiceClient = createClient(
      supabaseUrl,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? ""
    );

    // First, get the user by email
    const { data: userData, error: userListError } = await supabaseServiceClient.auth.admin.listUsers();
    
    if (userListError) {
      throw userListError;
    }

    const targetUser = userData.users.find(u => u.email === email);
    
    if (!targetUser) {
      throw new Error(`User with email ${email} not found`);
    }

    // Log the admin action
    console.log(`Admin ${user.email} (${user.id}) deleting user ${email} (${targetUser.id})`);

    // Before deletion, clean up related records
    try {
      // Clean up user-related data
      await supabaseServiceClient
        .from('user_home_preferences')
        .delete()
        .eq('user_id', targetUser.id);
        
      await supabaseServiceClient
        .from('profiles')
        .delete()
        .eq('id', targetUser.id);
        
    } catch (cleanupError) {
      console.error('Error in cleanup before user deletion:', cleanupError);
      // Continue with deletion attempt even if cleanup fails
    }

    // Delete the user using the admin API
    const { error: deleteError } = await supabaseServiceClient.auth.admin.deleteUser(
      targetUser.id
    );

    if (deleteError) {
      throw deleteError;
    }

    // Log successful deletion
    console.log(`Successfully deleted user ${email} by admin ${user.email}`);

    return new Response(JSON.stringify({ 
      success: true, 
      message: `User ${email} deleted successfully`,
      deletedBy: user.email,
      timestamp: new Date().toISOString()
    }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
      status: 200,
    });
  } catch (error) {
    console.error('User deletion error:', error instanceof Error ? error.message : String(error));
    return new Response(JSON.stringify({ 
      error: 'User deletion failed',
      message: error instanceof Error ? error.message : String(error)
    }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
      status: 403,
    });
  }
});