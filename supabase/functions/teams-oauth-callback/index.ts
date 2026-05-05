import { serve } from 'https://deno.land/std@0.168.0/http/server.ts'
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'
import { getSecureCorsHeaders } from '../_shared/corsSecure.ts'

serve(async (req) => {
  const origin = req.headers.get('origin')
  const corsHeaders = getSecureCorsHeaders(origin || undefined)
  
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  try {
    // SECURITY FIX: Validate caller identity before binding tokens
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!
    const supabaseAnonKey = Deno.env.get('SUPABASE_ANON_KEY')!
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!

    const authHeader = req.headers.get('Authorization')
    if (!authHeader) {
      return new Response(
        JSON.stringify({ error: 'Unauthorized' }),
        { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    const supabaseUser = createClient(supabaseUrl, supabaseAnonKey, {
      global: { headers: { Authorization: authHeader } }
    })
    const { data: { user: callerUser }, error: authError } = await supabaseUser.auth.getUser()

    if (authError || !callerUser) {
      return new Response(
        JSON.stringify({ error: 'Unauthorized' }),
        { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    const { code, userId } = await req.json()

    if (!code || !userId) {
      throw new Error('Missing code or userId')
    }

    // Verify the caller is binding tokens to their own account
    if (callerUser.id !== userId) {
      return new Response(
        JSON.stringify({ error: 'Forbidden — cannot bind tokens to another user' }),
        { status: 403, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    console.log('Processing OAuth callback for user:', userId)

    // Get Microsoft OAuth credentials from environment
    const clientId = Deno.env.get('MICROSOFT_CLIENT_ID')
    const clientSecret = Deno.env.get('MICROSOFT_CLIENT_SECRET')
    const tenantId = Deno.env.get('MICROSOFT_TENANT_ID')

    if (!clientId || !clientSecret || !tenantId) {
      throw new Error('Missing Microsoft OAuth credentials')
    }

    // Exchange authorization code for access token
    const tokenEndpoint = `https://login.microsoftonline.com/${tenantId}/oauth2/v2.0/token`
    
    const tokenParams = new URLSearchParams({
      client_id: clientId,
      client_secret: clientSecret,
      code: code,
      redirect_uri: `${req.headers.get('origin')}/auth/microsoft/callback`,
      grant_type: 'authorization_code',
      scope: 'User.Read OnlineMeetings.ReadWrite Calendars.ReadWrite offline_access'
    })

    const tokenResponse = await fetch(tokenEndpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: tokenParams.toString(),
    })

    if (!tokenResponse.ok) {
      const errorData = await tokenResponse.text()
      console.error('Token exchange failed')
      throw new Error('Failed to exchange code for token')
    }

    const tokenData = await tokenResponse.json()

    // Calculate expiration time
    const expiresAt = new Date(Date.now() + tokenData.expires_in * 1000).toISOString()

    // Use service role to store tokens
    const supabase = createClient(supabaseUrl, supabaseServiceKey)

    // Store tokens in database
    const { error: upsertError } = await supabase
      .from('teams_tokens')
      .upsert({
        user_id: userId,
        access_token: tokenData.access_token,
        refresh_token: tokenData.refresh_token,
        token_type: tokenData.token_type,
        expires_at: expiresAt,
        scope: tokenData.scope,
      }, {
        onConflict: 'user_id'
      })

    if (upsertError) {
      console.error('Failed to store tokens')
      throw new Error('Failed to store tokens')
    }

    // Update teams_integration_settings to mark as connected
    const { error: settingsError } = await supabase
      .from('teams_integration_settings')
      .upsert({
        user_id: userId,
        is_active: true,
        last_sync_at: new Date().toISOString(),
      }, {
        onConflict: 'user_id'
      })

    if (settingsError) {
      console.warn('Failed to update integration settings')
    }

    console.log('OAuth callback processed successfully for user:', userId)

    return new Response(
      JSON.stringify({ success: true, message: 'Microsoft Teams connected successfully' }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    )
  } catch (error) {
    console.error('Error in teams-oauth-callback')
    return new Response(
      JSON.stringify({ error: 'An error occurred processing the OAuth callback' }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    )
  }
})
