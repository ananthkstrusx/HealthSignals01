import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.49.5';
import { getSecureCorsHeaders } from '../_shared/corsSecure.ts';

/**
 * Auth Hook for Password Recovery (user-initiated password changes)
 * This webhook is called by Supabase Auth when a user changes their password
 * via password recovery flow
 */

interface AuthHookPayload {
  event: string;
  user: {
    id: string;
    email: string;
    aud: string;
    role: string;
    created_at: string;
    updated_at: string;
  };
}

const handler = async (req: Request): Promise<Response> => {
  const origin = req.headers.get('origin');
  const corsHeaders = getSecureCorsHeaders(origin || undefined);
  
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    // Verify webhook secret for security
    const webhookSecret = Deno.env.get('AUTH_WEBHOOK_SECRET');
    const providedSecret = req.headers.get('webhook-secret');
    
    if (webhookSecret && providedSecret !== webhookSecret) {
      console.error('Invalid webhook secret');
      return new Response(
        JSON.stringify({ error: 'Unauthorized' }),
        {
          status: 401,
          headers: { "Content-Type": "application/json", ...corsHeaders },
        }
      );
    }

    const payload: AuthHookPayload = await req.json();
    
    console.log('Auth webhook received:', {
      event: payload.event,
      userId: payload.user?.id,
      email: payload.user?.email
    });

    // Only process password recovery events
    if (payload.event === 'user.updated' && payload.user?.email) {
      const { user } = payload;
      
      // Send password change notification
      const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
      
      try {
        const emailResponse = await fetch(`${supabaseUrl}/functions/v1/send-password-change-email`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${Deno.env.get('SUPABASE_ANON_KEY')}`
          },
          body: JSON.stringify({
            email: user.email,
            user_id: user.id,
            changed_at: user.updated_at || new Date().toISOString(),
            ip_address: req.headers.get('cf-connecting-ip') || req.headers.get('x-forwarded-for') || 'unknown',
            user_agent: req.headers.get('user-agent') || 'User password recovery'
          })
        });

        if (!emailResponse.ok) {
          const errorText = await emailResponse.text();
          console.error('Failed to send password change email:', errorText);
        } else {
          console.log('Password change notification sent successfully to:', user.email);
        }
      } catch (emailError) {
        console.error('Error sending password change email:', emailError);
      }
    }

    // Always return success to Supabase
    return new Response(
      JSON.stringify({ success: true }),
      {
        status: 200,
        headers: { "Content-Type": "application/json", ...corsHeaders },
      }
    );

  } catch (error: any) {
    console.error("Error in auth webhook:", error);
    
    // Return success anyway to avoid blocking auth flow
    return new Response(
      JSON.stringify({ success: true, error: error.message }),
      {
        status: 200,
        headers: { "Content-Type": "application/json", ...corsHeaders },
      }
    );
  }
};

serve(handler);
