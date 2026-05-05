import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { Resend } from "npm:resend@2.0.0";
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.49.5';
import { getSecureCorsHeaders } from '../_shared/corsSecure.ts';

const resend = new Resend(Deno.env.get("RESEND_API_KEY"));

interface PasswordChangeRequest {
  email: string;
  user_id: string;
  changed_at?: string;
  ip_address?: string;
  user_agent?: string;
}

/**
 * Extract client IP from request headers
 */
function getClientIP(request: Request): string {
  const headers = [
    'cf-connecting-ip',
    'x-forwarded-for',
    'x-real-ip',
    'x-client-ip'
  ];

  for (const header of headers) {
    const value = request.headers.get(header);
    if (value) {
      return value.split(',')[0].trim();
    }
  }

  return 'unknown';
}

/**
 * Get location from IP (placeholder - integrate with IP geolocation service if needed)
 */
function getLocationFromIP(ip: string): string {
  if (ip === 'unknown') return 'Unknown location';
  // In production, integrate with a service like ipapi.co or ipgeolocation.io
  return `IP: ${ip}`;
}

const handler = async (req: Request): Promise<Response> => {
  const origin = req.headers.get('origin');
  const corsHeaders = getSecureCorsHeaders(origin || undefined);
  
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const body = await req.json() as PasswordChangeRequest;
    const { email, user_id, changed_at, ip_address, user_agent } = body;

    if (!email) {
      return new Response(
        JSON.stringify({ error: "Email is required" }),
        {
          status: 400,
          headers: { "Content-Type": "application/json", ...corsHeaders },
        }
      );
    }

    console.log('Sending password change notification to:', email);

    // Get additional context
    const clientIP = ip_address || getClientIP(req);
    const location = getLocationFromIP(clientIP);
    const changeTime = changed_at ? new Date(changed_at).toLocaleString() : new Date().toLocaleString();
    const device = user_agent || req.headers.get('user-agent') || 'Unknown device';

    // Log security event
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    await supabase.from('security_audit_log').insert({
      user_id: user_id || null,
      action: 'password_change_notification',
      resource_type: 'auth',
      resource_id: user_id,
      details: {
        email,
        ip_address: clientIP,
        user_agent: device,
        notification_sent: true
      }
    });

    const emailResponse = await resend.emails.send({
      from: "Security Team <onboarding@resend.dev>",
      to: [email],
      subject: "Password Changed - Security Alert",
      html: `
        <!DOCTYPE html>
        <html>
          <head>
            <meta charset="utf-8">
            <meta name="viewport" content="width=device-width, initial-scale=1.0">
            <style>
              body { 
                font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif; 
                line-height: 1.6; 
                color: #333;
                margin: 0;
                padding: 0;
              }
              .container { 
                max-width: 600px; 
                margin: 0 auto; 
                padding: 20px; 
              }
              .header { 
                background: linear-gradient(135deg, #10b981 0%, #059669 100%); 
                color: white; 
                padding: 30px; 
                text-align: center; 
                border-radius: 8px 8px 0 0; 
              }
              .content { 
                background: #ffffff; 
                padding: 30px; 
                border: 1px solid #e5e7eb; 
                border-top: none; 
                border-radius: 0 0 8px 8px;
              }
              .success-box { 
                background: #d1fae5; 
                border-left: 4px solid #10b981; 
                padding: 15px; 
                margin: 20px 0; 
                border-radius: 4px;
              }
              .alert-box { 
                background: #fef2f2; 
                border-left: 4px solid #ef4444; 
                padding: 15px; 
                margin: 20px 0; 
                border-radius: 4px;
              }
              .info-item { 
                margin: 10px 0; 
                padding: 12px; 
                background: #f9fafb; 
                border-radius: 4px; 
                display: flex;
                justify-content: space-between;
                align-items: center;
              }
              .info-label {
                font-weight: 600;
                color: #6b7280;
                font-size: 14px;
              }
              .info-value {
                color: #111827;
                font-size: 14px;
              }
              .button { 
                display: inline-block; 
                background: #ef4444; 
                color: white; 
                padding: 12px 30px; 
                text-decoration: none; 
                border-radius: 6px; 
                margin: 20px 0;
                font-weight: 600;
              }
              .button:hover {
                background: #dc2626;
              }
              .footer { 
                text-align: center; 
                margin-top: 20px; 
                padding: 20px; 
                color: #6b7280; 
                font-size: 14px; 
              }
              .icon {
                font-size: 48px;
                margin-bottom: 10px;
              }
            </style>
          </head>
          <body>
            <div class="container">
              <div class="header">
                <div class="icon">✓</div>
                <h1 style="margin: 0; font-size: 28px;">Password Changed Successfully</h1>
              </div>
              <div class="content">
                <div class="success-box">
                  <strong>✓ Security Update:</strong> Your password was successfully changed.
                </div>
                
                <h2 style="color: #111827; margin-top: 20px;">Change Details</h2>
                <p>Your account password was recently changed. Here are the details of this security action:</p>
                
                <div class="info-item">
                  <span class="info-label">Changed At:</span>
                  <span class="info-value">${changeTime}</span>
                </div>
                
                <div class="info-item">
                  <span class="info-label">Location:</span>
                  <span class="info-value">${location}</span>
                </div>
                
                <div class="info-item">
                  <span class="info-label">Device:</span>
                  <span class="info-value">${device.substring(0, 60)}${device.length > 60 ? '...' : ''}</span>
                </div>
                
                <div class="info-item">
                  <span class="info-label">IP Address:</span>
                  <span class="info-value">${clientIP}</span>
                </div>
                
                <h2 style="color: #111827; margin-top: 30px;">What's Next?</h2>
                <p>Your new password is now active. You can use it to log in to your account.</p>
                
                <div class="alert-box">
                  <strong>⚠️ Didn't change your password?</strong><br><br>
                  If you didn't initiate this password change, your account may be compromised. Take action immediately:
                  <ul style="margin: 10px 0;">
                    <li><strong>Reset your password</strong> using the forgot password option</li>
                    <li><strong>Review recent activity</strong> in your account settings</li>
                    <li><strong>Enable two-factor authentication</strong> for added security</li>
                    <li><strong>Contact support</strong> if you suspect unauthorized access</li>
                  </ul>
                  
                  <div style="text-align: center; margin-top: 20px;">
                    <a href="${supabaseUrl?.replace('//', '//app.')}/login" class="button">Secure My Account</a>
                  </div>
                </div>
                
                <h3 style="color: #111827; margin-top: 30px;">Security Best Practices</h3>
                <ul style="color: #4b5563;">
                  <li>Use a unique, strong password for your account</li>
                  <li>Enable two-factor authentication (2FA) when available</li>
                  <li>Never share your password with anyone</li>
                  <li>Use a password manager to generate and store passwords</li>
                  <li>Change your password if you suspect it may be compromised</li>
                  <li>Review your account activity regularly</li>
                </ul>
                
                <div style="background: #f0fdf4; padding: 15px; border-radius: 4px; margin-top: 20px;">
                  <p style="margin: 0; color: #166534;">
                    <strong>💡 Tip:</strong> Consider enabling biometric authentication (fingerprint or face recognition) for faster and more secure access on supported devices.
                  </p>
                </div>
              </div>
              <div class="footer">
                <p>This is an automated security notification sent whenever your password changes.</p>
                <p>If you have questions or need assistance, contact our support team at <strong>support@forecura.ai</strong></p>
                <p style="font-size: 12px; margin-top: 20px;">© 2025 Forecura.ai - All rights reserved</p>
              </div>
            </div>
          </body>
        </html>
      `,
    });

    console.log("Password change email sent successfully:", emailResponse);

    return new Response(
      JSON.stringify({ 
        success: true, 
        messageId: emailResponse.id 
      }),
      {
        status: 200,
        headers: {
          "Content-Type": "application/json",
          ...corsHeaders,
        },
      }
    );
  } catch (error: any) {
    console.error("Error sending password change email:", error);
    return new Response(
      JSON.stringify({ error: error.message }),
      {
        status: 500,
        headers: { "Content-Type": "application/json", ...corsHeaders },
      }
    );
  }
};

serve(handler);
