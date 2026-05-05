import { serve } from 'https://deno.land/std@0.168.0/http/server.ts'
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', {
      headers: {
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
      }
    })
  }

  try {
    // Validate webhook notification from Microsoft
    const validationToken = req.headers.get('ValidationToken')
    
    if (validationToken) {
      // Respond to validation request
      console.log('Webhook validation request received')
      return new Response(validationToken, {
        status: 200,
        headers: { 'Content-Type': 'text/plain' }
      })
    }

    const payload = await req.json()
    console.log('Webhook notification received:', JSON.stringify(payload))

    const supabaseUrl = Deno.env.get('SUPABASE_URL')!
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
    const supabase = createClient(supabaseUrl, supabaseServiceKey)

    // Process webhook notifications
    if (payload.value && Array.isArray(payload.value)) {
      for (const notification of payload.value) {
        const changeType = notification.changeType
        const resourceData = notification.resourceData
        
        console.log('Processing notification:', changeType, resourceData)

        // Handle recording status changes
        if (resourceData?.['@odata.type'] === '#microsoft.graph.callRecording') {
          const meetingId = resourceData.meetingId
          
          // Find recording in database
          const { data: recording } = await supabase
            .from('teams_consultation_recordings')
            .select('*')
            .eq('teams_meeting_id', meetingId)
            .single()

          if (recording) {
            if (changeType === 'created') {
              console.log('Recording created for meeting:', meetingId)
              
              // Trigger fetch recording after a delay
              setTimeout(async () => {
                const recordingUrl = `${supabaseUrl}/functions/v1/teams-get-recording`
                await fetch(recordingUrl, {
                  method: 'POST',
                  headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${supabaseServiceKey}`,
                  },
                  body: JSON.stringify({
                    recordingId: recording.id,
                    meetingId,
                  }),
                })
              }, 30000) // Wait 30 seconds for Microsoft to process
            }
          }
        }

        // Handle transcript status changes
        if (resourceData?.['@odata.type'] === '#microsoft.graph.callTranscript') {
          const meetingId = resourceData.meetingId
          
          const { data: recording } = await supabase
            .from('teams_consultation_recordings')
            .select('*')
            .eq('teams_meeting_id', meetingId)
            .single()

          if (recording) {
            if (changeType === 'created') {
              console.log('Transcript created for meeting:', meetingId)
              
              // Trigger fetch transcription
              setTimeout(async () => {
                const transcriptionUrl = `${supabaseUrl}/functions/v1/teams-get-transcription`
                await fetch(transcriptionUrl, {
                  method: 'POST',
                  headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${supabaseServiceKey}`,
                  },
                  body: JSON.stringify({
                    recordingId: recording.id,
                    meetingId,
                  }),
                })
              }, 10000) // Wait 10 seconds
            }
          }
        }

        // Handle meeting end events
        if (resourceData?.['@odata.type'] === '#microsoft.graph.onlineMeeting') {
          if (changeType === 'deleted' || resourceData.state === 'ended') {
            const meetingId = resourceData.id
            
            console.log('Meeting ended:', meetingId)
            
            // Update recording status if not already processed
            await supabase
              .from('teams_consultation_recordings')
              .update({
                recording_status: 'processing',
                recording_ended_at: new Date().toISOString(),
              })
              .eq('teams_meeting_id', meetingId)
              .eq('recording_status', 'recording')
          }
        }
      }
    }

    return new Response(
      JSON.stringify({ success: true, processed: payload.value?.length || 0 }),
      {
        status: 200,
        headers: { 'Content-Type': 'application/json' }
      }
    )
  } catch (error) {
    console.error('Webhook handler error:', error)
    return new Response(
      JSON.stringify({ error: error.message }),
      {
        status: 500,
        headers: { 'Content-Type': 'application/json' }
      }
    )
  }
})
