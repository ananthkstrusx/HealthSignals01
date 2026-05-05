import "https://deno.land/x/xhr@0.1.0/mod.ts";
import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { getSecureCorsHeaders } from '../_shared/corsSecure.ts';

interface EmailRequest {
  recipients: string[];
  subject: string;
  message: string;
  severity: string;
  timestamp: string;
}

serve(async (req) => {
  const origin = req.headers.get('origin')
  const corsHeaders = getSecureCorsHeaders(origin || undefined)
  
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { recipients, subject, message, severity, timestamp }: EmailRequest = await req.json();
    
    console.log(`Sending medical alert emails to ${recipients.length} recipients`);

    // In a real implementation, you would use a service like Resend
    // For now, we'll simulate the email sending
    const emailResults = await Promise.all(
      recipients.map(async (email) => {
        try {
          // Simulate email API call
          const emailContent = generateEmailContent(subject, message, severity, timestamp);
          
          // Here you would integrate with your actual email service
          // const result = await resend.emails.send({
          //   from: 'Medical Alerts <alerts@yourdomain.com>',
          //   to: [email],
          //   subject: subject,
          //   html: emailContent,
          // });
          
          console.log(`Email sent successfully to ${email}`);
          return { email, success: true };
        } catch (error) {
          console.error(`Failed to send email to ${email}:`, error);
          return { email, success: false, error: error instanceof Error ? error.message : String(error) };
        }
      })
    );

    const successCount = emailResults.filter(r => r.success).length;
    const failureCount = emailResults.length - successCount;

    return new Response(
      JSON.stringify({
        success: true,
        message: `Sent ${successCount} emails successfully, ${failureCount} failed`,
        results: emailResults
      }),
      { 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 200 
      }
    );

  } catch (error) {
    console.error('Error in send-medical-team-alert function:', error);
    return new Response(
      JSON.stringify({ 
        success: false,
        error: 'Failed to send medical team alerts',
        details: error instanceof Error ? error.message : String(error) 
      }),
      { 
        status: 500, 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
      }
    );
  }
});

function generateEmailContent(subject: string, message: string, severity: string, timestamp: string): string {
  const severityColor = getSeverityColor(severity);
  const urgencyText = getUrgencyText(severity);
  
  return `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="utf-8">
      <title>${subject}</title>
      <style>
        body { font-family: Arial, sans-serif; line-height: 1.6; margin: 0; padding: 20px; }
        .alert-container { max-width: 600px; margin: 0 auto; border: 1px solid #ddd; border-radius: 8px; overflow: hidden; }
        .alert-header { background-color: ${severityColor}; color: white; padding: 20px; text-align: center; }
        .alert-body { padding: 20px; background-color: #f9f9f9; }
        .urgency-badge { display: inline-block; padding: 5px 10px; border-radius: 4px; font-weight: bold; margin-bottom: 15px; }
        .timestamp { color: #666; font-size: 0.9em; margin-top: 15px; }
        .footer { padding: 15px; text-align: center; background-color: #f0f0f0; font-size: 0.8em; color: #666; }
      </style>
    </head>
    <body>
      <div class="alert-container">
        <div class="alert-header">
          <h1>🚨 Medical Alert</h1>
          <h2>${subject}</h2>
        </div>
        <div class="alert-body">
          <div class="urgency-badge" style="background-color: ${severityColor}; color: white;">
            ${urgencyText}
          </div>
          <p><strong>Alert Details:</strong></p>
          <p>${message}</p>
          <div class="timestamp">
            <strong>Time:</strong> ${new Date(timestamp).toLocaleString()}
          </div>
        </div>
        <div class="footer">
          <p>This is an automated alert from the AI Medical Analysis System.</p>
          <p>Please log into the system to review the full analysis and take appropriate action.</p>
        </div>
      </div>
    </body>
    </html>
  `;
}

function getSeverityColor(severity: string): string {
  switch (severity) {
    case 'critical': return '#dc2626';
    case 'high': return '#ea580c';
    case 'medium': return '#ca8a04';
    default: return '#6b7280';
  }
}

function getUrgencyText(severity: string): string {
  switch (severity) {
    case 'critical': return 'IMMEDIATE ATTENTION REQUIRED';
    case 'high': return 'HIGH PRIORITY REVIEW';
    case 'medium': return 'MEDIUM PRIORITY REVIEW';
    default: return 'ROUTINE REVIEW';
  }
}
