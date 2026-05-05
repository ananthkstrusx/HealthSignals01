import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.39.3";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

interface NotificationRequest {
  userId: string;
  type: string; // vital_alert, medication_reminder, appointment, ai_anomaly, consent_request, care_message, custom
  title: string;
  body: string;
  severity?: string; // info, warning, critical
  metadata?: Record<string, any>;
  sourceModule?: string; // health_signals, senior_care, cphi, monitoring, etc.
}

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabase = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    );

    const { userId, type, title, body, severity = 'info', metadata = {}, sourceModule = 'system' }: NotificationRequest = await req.json();

    if (!userId || !title || !body) {
      throw new Error('Missing required fields: userId, title, body');
    }

    // Fetch user preferences for this notification type
    const { data: prefs } = await supabase
      .from('notification_preferences')
      .select('*')
      .eq('user_id', userId)
      .eq('notification_type', type)
      .single();

    // Default: in-app always on, external channels off unless preferences exist
    const channels = {
      in_app: prefs?.in_app ?? true,
      email: prefs?.email ?? false,
      sms: prefs?.sms ?? false,
      whatsapp: prefs?.whatsapp ?? false,
    };

    // If user has disabled this notification type entirely, skip
    if (prefs && !prefs.enabled) {
      console.log(`Notification type "${type}" disabled for user ${userId}, skipping.`);
      return new Response(
        JSON.stringify({ success: true, skipped: true, reason: 'disabled_by_user' }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' }, status: 200 }
      );
    }

    const results: { channel: string; success: boolean; error?: string }[] = [];

    // Always create in-app notification
    if (channels.in_app) {
      const { error: insertError } = await supabase
        .from('patient_notifications')
        .insert({
          user_id: userId,
          notification_type: type,
          title,
          body,
          severity,
          channel: 'in_app',
          is_read: false,
          delivered_at: new Date().toISOString(),
          metadata,
          source_module: sourceModule,
        });

      if (insertError) {
        console.error('In-app notification insert error:', insertError);
        results.push({ channel: 'in_app', success: false, error: insertError.message });
      } else {
        results.push({ channel: 'in_app', success: true });
      }
    }

    // Email dispatch (requires RESEND_API_KEY)
    if (channels.email) {
      const resendKey = Deno.env.get('RESEND_API_KEY');
      if (resendKey) {
        try {
          // Fetch user email from profiles or auth
          const { data: userData } = await supabase.auth.admin.getUserById(userId);
          const userEmail = userData?.user?.email;

          if (userEmail) {
            const emailRes = await fetch('https://api.resend.com/emails', {
              method: 'POST',
              headers: {
                'Authorization': `Bearer ${resendKey}`,
                'Content-Type': 'application/json',
              },
              body: JSON.stringify({
                from: 'Forecura Health <notifications@forecura.ai>',
                to: [userEmail],
                subject: title,
                html: `<div style="font-family:sans-serif;max-width:600px;margin:0 auto;padding:20px;">
                  <h2 style="color:#1a1a2e;">${title}</h2>
                  <p style="color:#333;line-height:1.6;">${body}</p>
                  <hr style="border:none;border-top:1px solid #eee;margin:20px 0;">
                  <p style="color:#999;font-size:12px;">Forecura Health Platform — ${sourceModule}</p>
                </div>`,
              }),
            });

            if (emailRes.ok) {
              // Also record the email channel notification
              await supabase.from('patient_notifications').insert({
                user_id: userId, notification_type: type, title, body,
                severity, channel: 'email', delivered_at: new Date().toISOString(),
                metadata, source_module: sourceModule,
              });
              results.push({ channel: 'email', success: true });
            } else {
              const errText = await emailRes.text();
              results.push({ channel: 'email', success: false, error: errText });
            }
          } else {
            results.push({ channel: 'email', success: false, error: 'No email found for user' });
          }
        } catch (e: any) {
          results.push({ channel: 'email', success: false, error: e.message });
        }
      } else {
        console.warn('RESEND_API_KEY not configured, skipping email delivery');
        results.push({ channel: 'email', success: false, error: 'RESEND_API_KEY not configured' });
      }
    }

    // SMS dispatch (requires TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN, TWILIO_PHONE_NUMBER)
    if (channels.sms) {
      const twilioSid = Deno.env.get('TWILIO_ACCOUNT_SID');
      const twilioAuth = Deno.env.get('TWILIO_AUTH_TOKEN');
      const twilioPhone = Deno.env.get('TWILIO_PHONE_NUMBER');

      if (twilioSid && twilioAuth && twilioPhone) {
        try {
          const { data: profile } = await supabase
            .from('profiles')
            .select('phone_number')
            .eq('id', userId)
            .single();

          if (profile?.phone_number) {
            const smsRes = await fetch(
              `https://api.twilio.com/2010-04-01/Accounts/${twilioSid}/Messages.json`,
              {
                method: 'POST',
                headers: {
                  'Authorization': 'Basic ' + btoa(`${twilioSid}:${twilioAuth}`),
                  'Content-Type': 'application/x-www-form-urlencoded',
                },
                body: new URLSearchParams({
                  To: profile.phone_number,
                  From: twilioPhone,
                  Body: `${title}\n${body}`,
                }),
              }
            );

            if (smsRes.ok) {
              await supabase.from('patient_notifications').insert({
                user_id: userId, notification_type: type, title, body,
                severity, channel: 'sms', delivered_at: new Date().toISOString(),
                metadata, source_module: sourceModule,
              });
              results.push({ channel: 'sms', success: true });
            } else {
              const errText = await smsRes.text();
              results.push({ channel: 'sms', success: false, error: errText });
            }
          } else {
            results.push({ channel: 'sms', success: false, error: 'No phone number for user' });
          }
        } catch (e: any) {
          results.push({ channel: 'sms', success: false, error: e.message });
        }
      } else {
        console.warn('Twilio credentials not configured, skipping SMS');
        results.push({ channel: 'sms', success: false, error: 'Twilio not configured' });
      }
    }

    // WhatsApp dispatch (requires TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN, TWILIO_WHATSAPP_NUMBER)
    if (channels.whatsapp) {
      const twilioSid = Deno.env.get('TWILIO_ACCOUNT_SID');
      const twilioAuth = Deno.env.get('TWILIO_AUTH_TOKEN');
      const waNumber = Deno.env.get('TWILIO_WHATSAPP_NUMBER');

      if (twilioSid && twilioAuth && waNumber) {
        try {
          const { data: profile } = await supabase
            .from('profiles')
            .select('phone_number')
            .eq('id', userId)
            .single();

          if (profile?.phone_number) {
            const waRes = await fetch(
              `https://api.twilio.com/2010-04-01/Accounts/${twilioSid}/Messages.json`,
              {
                method: 'POST',
                headers: {
                  'Authorization': 'Basic ' + btoa(`${twilioSid}:${twilioAuth}`),
                  'Content-Type': 'application/x-www-form-urlencoded',
                },
                body: new URLSearchParams({
                  To: `whatsapp:${profile.phone_number}`,
                  From: `whatsapp:${waNumber}`,
                  Body: `*${title}*\n\n${body}`,
                }),
              }
            );

            if (waRes.ok) {
              await supabase.from('patient_notifications').insert({
                user_id: userId, notification_type: type, title, body,
                severity, channel: 'whatsapp', delivered_at: new Date().toISOString(),
                metadata, source_module: sourceModule,
              });
              results.push({ channel: 'whatsapp', success: true });
            } else {
              const errText = await waRes.text();
              results.push({ channel: 'whatsapp', success: false, error: errText });
            }
          } else {
            results.push({ channel: 'whatsapp', success: false, error: 'No phone number for user' });
          }
        } catch (e: any) {
          results.push({ channel: 'whatsapp', success: false, error: e.message });
        }
      } else {
        console.warn('WhatsApp credentials not configured, skipping WhatsApp');
        results.push({ channel: 'whatsapp', success: false, error: 'WhatsApp not configured' });
      }
    }

    return new Response(
      JSON.stringify({ success: true, results }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' }, status: 200 }
    );
  } catch (error: any) {
    console.error('Error in send-patient-notification:', error);
    return new Response(
      JSON.stringify({ error: error.message }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' }, status: 500 }
    );
  }
});
