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
    throw new Error('No Teams tokens found.')
  }

  const expiresAt = new Date(tokenData.expires_at)
  if (expiresAt <= new Date()) {
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!
    const response = await fetch(`${supabaseUrl}/functions/v1/teams-refresh-token`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${tokenData.access_token}`,
        'Content-Type': 'application/json',
      },
    })

    if (!response.ok) throw new Error('Failed to refresh token')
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

    const { recordingId, meetingId } = await req.json()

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

    console.log('Fetching recording for meeting:', meetingId)

    const supabaseAdmin = createClient(supabaseUrl, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!)
    const accessToken = await getValidAccessToken(supabaseAdmin, user.id)

    // Fetch recording from Microsoft Graph API
    // GET /users/{user-id}/onlineMeetings/{meeting-id}/recordings
    const graphUrl = `https://graph.microsoft.com/v1.0/me/onlineMeetings/${meetingId}/recordings`
    
    const graphResponse = await fetch(graphUrl, {
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
    })

    if (!graphResponse.ok) {
      const errorData = await graphResponse.text()
      console.error('Graph API error:', errorData)
      
      // Recording might not be ready yet
      if (graphResponse.status === 404) {
        return new Response(
          JSON.stringify({
            success: false,
            message: 'Recording not ready yet, please try again later',
            status: 'processing',
          }),
          { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        )
      }
      
      throw new Error(`Failed to fetch recording: ${errorData}`)
    }

    const recordingsData = await graphResponse.json()
    
    if (!recordingsData.value || recordingsData.value.length === 0) {
      return new Response(
        JSON.stringify({
          success: false,
          message: 'No recordings found for this meeting',
          status: 'processing',
        }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    // Get the most recent recording
    const recording = recordingsData.value[0]

    // Update database with recording URL
    const { error: updateError } = await supabase
      .from('teams_consultation_recordings')
      .update({
        recording_url: recording.content?.['@odata.mediaReadUrl'] || recording.recordingContentUrl,
        recording_status: 'available',
        file_size_bytes: recording.content?.sizeInBytes || null,
        metadata: {
          recordingId: recording.id,
          createdDateTime: recording.createdDateTime,
        },
      })
      .eq('id', recordingId)

    if (updateError) {
      console.error('Error updating recording:', updateError)
      throw new Error('Failed to update recording')
    }

    console.log('Recording fetched and saved successfully')

    return new Response(
      JSON.stringify({
        success: true,
        recordingId,
        recordingUrl: recording.content?.['@odata.mediaReadUrl'] || recording.recordingContentUrl,
        status: 'available',
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    )
  } catch (error) {
    console.error('Error fetching recording:', error)
    return new Response(
      JSON.stringify({ error: error.message }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    )
  }
})
