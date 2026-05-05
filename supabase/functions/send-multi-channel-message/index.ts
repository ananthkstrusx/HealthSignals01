import { serve } from "https://deno.land/std@0.190.0/http/server.ts";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

interface MessageRequest {
  recipient: {
    name: string;
    email: string | null;
    phone: string | null;
  };
  message: {
    subject: string;
    content: string;
    priority: string;
  };
  channels: {
    email: boolean;
    sms: boolean;
    whatsapp: boolean;
  };
}

serve(async (req) => {
  // Handle CORS preflight requests
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { recipient, message, channels }: MessageRequest = await req.json();
    
    console.log('Sending multi-channel message:', { recipient, message, channels });

    const results: { channel: string; success: boolean; error?: string }[] = [];

    // Send Email
    if (channels.email && recipient.email) {
      try {
        // TODO: Integrate with email service (e.g., Resend, SendGrid)
        // For now, log the email details
        console.log('Email would be sent to:', recipient.email);
        console.log('Email subject:', message.subject);
        console.log('Email content:', message.content);
        
        results.push({ channel: 'email', success: true });
      } catch (error: any) {
        console.error('Email error:', error);
        results.push({ channel: 'email', success: false, error: error.message });
      }
    }

    // Send SMS
    if (channels.sms && recipient.phone) {
      try {
        // TODO: Integrate with SMS service (e.g., Twilio, AWS SNS)
        // For now, log the SMS details
        console.log('SMS would be sent to:', recipient.phone);
        console.log('SMS content:', `${message.subject}: ${message.content}`);
        
        results.push({ channel: 'sms', success: true });
      } catch (error: any) {
        console.error('SMS error:', error);
        results.push({ channel: 'sms', success: false, error: error.message });
      }
    }

    // Send WhatsApp
    if (channels.whatsapp && recipient.phone) {
      try {
        // TODO: Integrate with WhatsApp Business API (e.g., Twilio, Meta)
        // For now, log the WhatsApp details
        console.log('WhatsApp would be sent to:', recipient.phone);
        console.log('WhatsApp content:', `*${message.subject}*\n\n${message.content}`);
        
        results.push({ channel: 'whatsapp', success: true });
      } catch (error: any) {
        console.error('WhatsApp error:', error);
        results.push({ channel: 'whatsapp', success: false, error: error.message });
      }
    }

    return new Response(
      JSON.stringify({ success: true, results }),
      { 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 200,
      }
    );
  } catch (error: any) {
    console.error('Error in send-multi-channel-message:', error);
    return new Response(
      JSON.stringify({ error: error.message }),
      { 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 500,
      }
    );
  }
});
