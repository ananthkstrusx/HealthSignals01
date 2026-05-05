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

    console.log('Stopping recording for meeting:', meetingId)

    // Get recording details
    const { data: recording, error: fetchError } = await supabase
      .from('teams_consultation_recordings')
      .select('*')
      .eq('id', recordingId)
      .single()

    if (fetchError || !recording) {
      throw new Error('Recording not found')
    }

    // Calculate duration
    const startTime = new Date(recording.recording_started_at)
    const endTime = new Date()
    const durationSeconds = Math.floor((endTime.getTime() - startTime.getTime()) / 1000)

    // Update recording status to 'processing'
    const { error: updateError } = await supabase
      .from('teams_consultation_recordings')
      .update({
        recording_status: 'processing',
        recording_ended_at: endTime.toISOString(),
        recording_duration_seconds: durationSeconds,
        transcription_status: 'processing',
      })
      .eq('id', recordingId)

    if (updateError) {
      console.error('Error updating recording status:', updateError)
      throw new Error('Failed to update recording status')
    }

    console.log('Recording stopped successfully, status set to processing')

    // Trigger async processing to fetch recording and transcription
    // This would typically call teams-get-recording and teams-get-transcription
    // after a delay to allow Microsoft to process the recording

    return new Response(
      JSON.stringify({
        success: true,
        recordingId,
        status: 'processing',
        durationSeconds,
        message: 'Recording stopped, processing started',
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    )
  } catch (error) {
    console.error('Error stopping recording:', error)
    return new Response(
      JSON.stringify({ error: error.message }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    )
  }
})
