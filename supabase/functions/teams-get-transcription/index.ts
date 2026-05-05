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

    console.log('Fetching transcription for meeting:', meetingId)

    const supabaseAdmin = createClient(supabaseUrl, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!)
    const accessToken = await getValidAccessToken(supabaseAdmin, user.id)

    // Fetch transcripts from Microsoft Graph API
    // GET /users/{user-id}/onlineMeetings/{meeting-id}/transcripts
    const graphUrl = `https://graph.microsoft.com/v1.0/me/onlineMeetings/${meetingId}/transcripts`
    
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
      
      if (graphResponse.status === 404) {
        return new Response(
          JSON.stringify({
            success: false,
            message: 'Transcription not ready yet',
            status: 'processing',
          }),
          { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        )
      }
      
      throw new Error(`Failed to fetch transcription: ${errorData}`)
    }

    const transcriptsData = await graphResponse.json()
    
    if (!transcriptsData.value || transcriptsData.value.length === 0) {
      return new Response(
        JSON.stringify({
          success: false,
          message: 'No transcripts found',
          status: 'processing',
        }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    const transcript = transcriptsData.value[0]

    // Fetch transcript content
    const contentUrl = `https://graph.microsoft.com/v1.0/me/onlineMeetings/${meetingId}/transcripts/${transcript.id}/content?$format=text/vtt`
    
    const contentResponse = await fetch(contentUrl, {
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${accessToken}`,
      },
    })

    let transcriptionText = ''
    let transcriptionVtt = ''
    
    if (contentResponse.ok) {
      transcriptionVtt = await contentResponse.text()
      
      // Parse VTT to extract plain text
      transcriptionText = transcriptionVtt
        .split('\n')
        .filter(line => !line.startsWith('WEBVTT') && !line.includes('-->') && line.trim() !== '')
        .join(' ')
        .trim()
    }

    // Update database
    const { error: updateError } = await supabase
      .from('teams_consultation_recordings')
      .update({
        transcription_text: transcriptionText,
        transcription_status: 'completed',
        transcription_vtt_url: contentUrl,
        metadata: {
          transcriptId: transcript.id,
          createdDateTime: transcript.createdDateTime,
        },
      })
      .eq('id', recordingId)

    if (updateError) {
      console.error('Error updating transcription:', updateError)
      throw new Error('Failed to update transcription')
    }

    // Parse and store segments
    const segments = parseVTTSegments(transcriptionVtt)
    
    for (const segment of segments) {
      await supabase
        .from('teams_transcription_segments')
        .insert({
          recording_id: recordingId,
          speaker_name: segment.speaker,
          segment_text: segment.text,
          start_time_seconds: segment.startTime,
          end_time_seconds: segment.endTime,
          confidence_score: segment.confidence,
        })
    }

    console.log('Transcription fetched and saved successfully')

    return new Response(
      JSON.stringify({
        success: true,
        recordingId,
        transcriptionText,
        segmentsCount: segments.length,
        status: 'completed',
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    )
  } catch (error) {
    console.error('Error fetching transcription:', error)
    return new Response(
      JSON.stringify({ error: error.message }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    )
  }
})

function parseVTTSegments(vtt: string): Array<{
  speaker: string
  text: string
  startTime: number
  endTime: number
  confidence: number | null
}> {
  const segments: Array<any> = []
  const lines = vtt.split('\n')
  
  let currentSegment: any = null
  
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i].trim()
    
    if (line.includes('-->')) {
      const times = line.split('-->')
      const startTime = parseVTTTime(times[0].trim())
      const endTime = parseVTTTime(times[1].trim().split(' ')[0])
      
      currentSegment = {
        startTime,
        endTime,
        speaker: 'Unknown',
        text: '',
        confidence: null,
      }
    } else if (currentSegment && line && !line.startsWith('WEBVTT')) {
      if (line.includes(':')) {
        const parts = line.split(':')
        currentSegment.speaker = parts[0].trim()
        currentSegment.text = parts.slice(1).join(':').trim()
      } else {
        currentSegment.text += ' ' + line
      }
      
      if (i === lines.length - 1 || lines[i + 1].trim() === '') {
        segments.push(currentSegment)
        currentSegment = null
      }
    }
  }
  
  return segments
}

function parseVTTTime(timeStr: string): number {
  const parts = timeStr.split(':')
  const seconds = parts.length === 3
    ? parseInt(parts[0]) * 3600 + parseInt(parts[1]) * 60 + parseFloat(parts[2])
    : parseInt(parts[0]) * 60 + parseFloat(parts[1])
  return seconds
}
