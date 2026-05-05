import { serve } from 'https://deno.land/std@0.168.0/http/server.ts'
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'
import { getSecureCorsHeaders } from '../_shared/corsSecure.ts'

async function getValidAccessToken(supabase: any, userId: string): Promise<string> {
  const { data: tokenData, error } = await supabase
    .from('teams_tokens')
    .select('*')
    .eq('user_id', userId)
    .single()

  if (error || !tokenData) {
    throw new Error('No Teams tokens found. Please connect Microsoft Teams first.')
  }

  const expiresAt = new Date(tokenData.expires_at)
  const now = new Date()
  
  if (expiresAt <= now) {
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

    const { recordingId, meetingId, appointmentId } = await req.json()

    const supabaseUrl = Deno.env.get('SUPABASE_URL')!
    const supabaseAnonKey = Deno.env.get('SUPABASE_ANON_KEY')!
    const supabase = createClient(supabaseUrl, supabaseAnonKey, {
      global: {
        headers: { Authorization: authHeader },
      },
    })

    const { data: { user }, error: userError } = await supabase.auth.getUser()
    if (userError || !user) {
      throw new Error('Unauthorized')
    }

    // Verify user is physician
    const { data: userRole } = await supabase
      .from('user_roles')
      .select('role')
      .eq('user_id', user.id)
      .single()

    if (!userRole || !['physician', 'nurse', 'org_admin', 'super_user'].includes(userRole.role)) {
      throw new Error('Only physicians can start recordings')
    }

    console.log('Starting recording for meeting:', meetingId)

    const supabaseAdmin = createClient(supabaseUrl, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!)
    const accessToken = await getValidAccessToken(supabaseAdmin, user.id)

    // Update recording status to 'recording'
    const { error: updateError } = await supabase
      .from('teams_consultation_recordings')
      .update({
        recording_status: 'recording',
        recording_started_at: new Date().toISOString(),
      })
      .eq('id', recordingId)

    if (updateError) {
      console.error('Error updating recording status:', updateError)
      throw new Error('Failed to update recording status')
    }

    // Note: Microsoft Teams cloud recording is typically started automatically when enabled
    // in the meeting settings. This function primarily updates the database status.
    // For explicit recording control, you would use:
    // POST https://graph.microsoft.com/v1.0/communications/calls/{call-id}/recordingStatus
    // However, this requires the call ID which is different from the meeting ID

    console.log('Recording started successfully for meeting:', meetingId)

    return new Response(
      JSON.stringify({
        success: true,
        recordingId,
        status: 'recording',
        message: 'Recording started successfully',
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    )
  } catch (error) {
    console.error('Error starting recording:', error)
    return new Response(
      JSON.stringify({ error: error.message }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    )
  }
})
