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
    const authHeader = req.headers.get('Authorization')
    if (!authHeader) {
      throw new Error('Missing authorization header')
    }

    // Initialize Supabase client
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!
    const supabaseAnonKey = Deno.env.get('SUPABASE_ANON_KEY')!
    const supabase = createClient(supabaseUrl, supabaseAnonKey, {
      global: {
        headers: { Authorization: authHeader },
      },
    })

    // Get current user
    const { data: { user }, error: userError } = await supabase.auth.getUser()
    if (userError || !user) {
      throw new Error('Unauthorized')
    }

    console.log('Refreshing token for user:', user.id)

    // Get current tokens from database
    const supabaseAdmin = createClient(supabaseUrl, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!)
    const { data: tokenData, error: tokenError } = await supabaseAdmin
      .from('teams_tokens')
      .select('refresh_token')
      .eq('user_id', user.id)
      .single()

    if (tokenError || !tokenData?.refresh_token) {
      throw new Error('No refresh token found. Please reconnect Microsoft Teams.')
    }

    // Get Microsoft OAuth credentials
    const clientId = Deno.env.get('MICROSOFT_CLIENT_ID')
    const clientSecret = Deno.env.get('MICROSOFT_CLIENT_SECRET')
    const tenantId = Deno.env.get('MICROSOFT_TENANT_ID')

    if (!clientId || !clientSecret || !tenantId) {
      throw new Error('Missing Microsoft OAuth credentials')
    }

    // Refresh the access token
    const tokenEndpoint = `https://login.microsoftonline.com/${tenantId}/oauth2/v2.0/token`
    
    const tokenParams = new URLSearchParams({
      client_id: clientId,
      client_secret: clientSecret,
      refresh_token: tokenData.refresh_token,
      grant_type: 'refresh_token',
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
      console.error('Token refresh failed:', errorData)
      throw new Error(`Failed to refresh token: ${errorData}`)
    }

    const newTokenData = await tokenResponse.json()

    // Calculate expiration time
    const expiresAt = new Date(Date.now() + newTokenData.expires_in * 1000).toISOString()

    // Update tokens in database
    const { error: updateError } = await supabaseAdmin
      .from('teams_tokens')
      .update({
        access_token: newTokenData.access_token,
        refresh_token: newTokenData.refresh_token || tokenData.refresh_token, // Use new refresh token if provided
        expires_at: expiresAt,
        updated_at: new Date().toISOString(),
      })
      .eq('user_id', user.id)

    if (updateError) {
      console.error('Failed to update tokens:', updateError)
      throw updateError
    }

    console.log('Token refreshed successfully for user:', user.id)

    return new Response(
      JSON.stringify({ success: true, access_token: newTokenData.access_token }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    )
  } catch (error) {
    console.error('Error in teams-refresh-token:', error)
    return new Response(
      JSON.stringify({ error: error.message }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    )
  }
})
