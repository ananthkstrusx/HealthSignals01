import { serve } from 'https://deno.land/std@0.177.0/http/server.ts'
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.49.1'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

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
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  try {
    const authHeader = req.headers.get('Authorization')
    if (!authHeader) {
      throw new Error('Missing authorization header')
    }

    const { providerId } = await req.json()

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

    console.log('Syncing calendar for user:', user.id)

    const supabaseAdmin = createClient(supabaseUrl, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!)
    const accessToken = await getValidAccessToken(supabaseAdmin, user.id)

    // Fetch calendar events from Microsoft Graph
    const startDate = new Date().toISOString()
    const endDate = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString() // 30 days ahead
    
    const graphUrl = `https://graph.microsoft.com/v1.0/me/calendarView?startDateTime=${startDate}&endDateTime=${endDate}`

    const graphResponse = await fetch(graphUrl, {
      headers: {
        'Authorization': `Bearer ${accessToken}`,
        'Prefer': 'outlook.timezone="UTC"'
      },
    })

    if (!graphResponse.ok) {
      const errorData = await graphResponse.text()
      console.error('Graph API error:', errorData)
      throw new Error(`Failed to fetch calendar: ${errorData}`)
    }

    const calendarData = await graphResponse.json()
    const events = calendarData.value || []

    console.log(`Found ${events.length} calendar events`)

    // Sync events to appointments table
    let syncedCount = 0
    for (const event of events) {
      try {
        // Check if appointment already exists
        const { data: existingAppointment } = await supabaseAdmin
          .from('appointments')
          .select('id')
          .eq('teams_event_id', event.id)
          .single()

        if (!existingAppointment && event.onlineMeeting) {
          // Create new appointment from calendar event
          await supabaseAdmin
            .from('appointments')
            .insert({
              provider_id: providerId || user.id,
              patient_id: user.id,
              appointment_date: event.start.dateTime,
              appointment_time: new Date(event.start.dateTime).toTimeString().slice(0, 5),
              duration: Math.round((new Date(event.end.dateTime).getTime() - new Date(event.start.dateTime).getTime()) / 60000),
              status: 'scheduled',
              teams_join_url: event.onlineMeeting.joinUrl,
              teams_event_id: event.id,
              is_synced_to_teams: true,
              reason: event.subject || 'Teams meeting',
            })
          
          syncedCount++
        }
      } catch (error) {
        console.error('Error syncing event:', event.id, error)
      }
    }

    // Update last sync time
    await supabaseAdmin
      .from('teams_integration_settings')
      .upsert({
        user_id: user.id,
        is_active: true,
        last_sync_at: new Date().toISOString(),
      }, {
        onConflict: 'user_id'
      })

    console.log(`Successfully synced ${syncedCount} events`)

    return new Response(
      JSON.stringify({ 
        success: true, 
        syncedCount,
        totalEvents: events.length 
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    )
  } catch (error) {
    console.error('Error syncing calendar:', error)
    return new Response(
      JSON.stringify({ error: error.message }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    )
  }
})
