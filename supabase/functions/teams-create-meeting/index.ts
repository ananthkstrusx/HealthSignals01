import { serve } from 'https://deno.land/std@0.168.0/http/server.ts'
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'
import { getSecureCorsHeaders } from '../_shared/corsSecure.ts'

async function getValidAccessToken(supabase: any, userId: string): Promise<string> {
  // Get tokens from database
  const { data: tokenData, error } = await supabase
    .from('teams_tokens')
    .select('*')
    .eq('user_id', userId)
    .single()

  if (error || !tokenData) {
    throw new Error('No Teams tokens found. Please connect Microsoft Teams first.')
  }

  // Check if token is expired
  const expiresAt = new Date(tokenData.expires_at)
  const now = new Date()
  
  if (expiresAt <= now) {
    console.log('Token expired, refreshing...')
    // Token is expired, refresh it
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!
    const response = await fetch(`${supabaseUrl}/functions/v1/teams-refresh-token`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${tokenData.access_token}`,
        'Content-Type': 'application/json',
      },
    })

    if (!response.ok) {
      throw new Error('Failed to refresh token')
    }

    const { access_token } = await response.json()
    return access_token
  }

  return tokenData.access_token
}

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

    const { appointmentId, subject, startDateTime, endDateTime, patientEmail } = await req.json()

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

    console.log('Creating Teams meeting for user:', user.id)

    // Get valid access token (will refresh if needed)
    const supabaseAdmin = createClient(supabaseUrl, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!)
    const accessToken = await getValidAccessToken(supabaseAdmin, user.id)

    // Create online meeting using Microsoft Graph API
    const graphUrl = 'https://graph.microsoft.com/v1.0/me/onlineMeetings'
    
    const meetingPayload = {
      subject: subject || 'Health Consultation',
      startDateTime: startDateTime,
      endDateTime: endDateTime,
      participants: {
        attendees: patientEmail ? [{
          upn: patientEmail,
          role: 'attendee'
        }] : []
      }
    }

    console.log('Creating meeting with payload:', meetingPayload)

    const graphResponse = await fetch(graphUrl, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(meetingPayload)
    })

    if (!graphResponse.ok) {
      const errorData = await graphResponse.text()
      console.error('Graph API error:', errorData)
      throw new Error(`Failed to create meeting: ${errorData}`)
    }

    const meetingData = await graphResponse.json()

    console.log('Teams meeting created successfully:', meetingData.id)

    return new Response(
      JSON.stringify({
        joinUrl: meetingData.joinUrl,
        eventId: meetingData.id,
        onlineMeetingId: meetingData.id,
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    )
  } catch (error) {
    console.error('Error creating Teams meeting:', error)
    return new Response(
      JSON.stringify({ error: error.message }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    )
  }
})
