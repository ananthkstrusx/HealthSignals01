import { serve } from 'https://deno.land/std@0.168.0/http/server.ts'
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'
import { z } from 'https://deno.land/x/zod@v3.22.4/mod.ts';
import { getSecureCorsHeaders } from '../_shared/corsSecure.ts';
import { userIdSchema, handleValidationError } from '../_shared/inputValidation.ts';

// Input validation schema
const requestSchema = z.object({
  providerId: userIdSchema,
  startDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  endDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  startTime: z.string().regex(/^\d{2}:\d{2}$/),
  endTime: z.string().regex(/^\d{2}:\d{2}$/),
  breakStart: z.string().regex(/^\d{2}:\d{2}$/).optional(),
  breakEnd: z.string().regex(/^\d{2}:\d{2}$/).optional(),
  slotDuration: z.number().int().min(15).max(240),
  consultationType: z.string().min(1).max(100),
  consultationFee: z.number().min(0)
});

serve(async (req) => {
  const origin = req.headers.get('origin');
  const corsHeaders = getSecureCorsHeaders(origin);

  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  try {
    const supabaseClient = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_ANON_KEY') ?? '',
      { global: { headers: { Authorization: req.headers.get('Authorization')! } } }
    )

    const body = await req.json();
    
    // Validate input
    const validationResult = requestSchema.safeParse(body);
    if (!validationResult.success) {
      return handleValidationError(validationResult.error, corsHeaders);
    }
    
    const {
      providerId,
      startDate,
      endDate,
      startTime,
      endTime,
      breakStart,
      breakEnd,
      slotDuration,
      consultationType,
      consultationFee,
    } = validationResult.data;

    // Generate slots for each day in the range
    const slots = []
    const start = new Date(startDate)
    const end = new Date(endDate)

    for (let date = start; date <= end; date.setDate(date.getDate() + 1)) {
      const dateStr = date.toISOString().split('T')[0]
      
      // Generate time slots for this day
      let currentTime = startTime
      const endTimeNum = timeToMinutes(endTime)
      
      while (timeToMinutes(currentTime) < endTimeNum) {
        const slotEndTime = addMinutes(currentTime, slotDuration)
        
        // Skip if slot falls in break time
        if (breakStart && breakEnd) {
          const slotStartNum = timeToMinutes(currentTime)
          const breakStartNum = timeToMinutes(breakStart)
          const breakEndNum = timeToMinutes(breakEnd)
          
          if (slotStartNum >= breakStartNum && slotStartNum < breakEndNum) {
            currentTime = addMinutes(currentTime, slotDuration)
            continue
          }
        }
        
        slots.push({
          provider_id: providerId,
          slot_date: dateStr,
          slot_time: currentTime,
          slot_end_time: slotEndTime,
          is_booked: false,
          consultation_type: consultationType,
          consultation_fee: consultationFee,
          max_participants: 1,
          current_participants: 0,
        })
        
        currentTime = addMinutes(currentTime, slotDuration)
      }
    }

    // Insert slots into database
    const { data, error } = await supabaseClient
      .from('provider_availability_slots')
      .insert(slots)
      .select()

    if (error) throw error

    return new Response(
      JSON.stringify({ success: true, count: data.length }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    )
  } catch (error) {
    console.error('Error generating slots:', error)
    return new Response(
      JSON.stringify({ error: error.message }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    )
  }
})

function timeToMinutes(time: string): number {
  const [hours, minutes] = time.split(':').map(Number)
  return hours * 60 + minutes
}

function addMinutes(time: string, minutes: number): string {
  const totalMinutes = timeToMinutes(time) + minutes
  const hours = Math.floor(totalMinutes / 60)
  const mins = totalMinutes % 60
  return `${String(hours).padStart(2, '0')}:${String(mins).padStart(2, '0')}`
}
