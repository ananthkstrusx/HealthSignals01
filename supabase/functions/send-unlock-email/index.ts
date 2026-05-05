import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { Resend } from "npm:resend@2.0.0";
import { getSecureCorsHeaders } from '../_shared/corsSecure.ts';

const resend = new Resend(Deno.env.get("RESEND_API_KEY"));

interface UnlockEmailRequest {
  email: string;
  unlock_token: string;
  failed_attempts: number;
  locked_until: string;
}

const handler = async (req: Request): Promise<Response> => {
  const origin = req.headers.get('origin');
  const corsHeaders = getSecureCorsHeaders(origin || undefined);
  
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { email, unlock_token, failed_attempts, locked_until }: UnlockEmailRequest = await req.json();
    
    console.log('Sending unlock email to:', email);

    const unlockUrl = `${Deno.env.get("SUPABASE_URL")?.replace('//', '//app.')}/unlock-account?token=${unlock_token}`;
    const lockedUntilDate = new Date(locked_until).toLocaleString();

    const emailResponse = await resend.emails.send({
      from: "Security Team <onboarding@resend.dev>",
      to: [email],
      subject: "Account Locked - Security Alert",
      html: `
        <!DOCTYPE html>
        <html>
          <head>
            <meta charset="utf-8">
            <meta name="viewport" content="width=device-width, initial-scale=1.0">
            <style>
              body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif; line-height: 1.6; color: #333; }
              .container { max-width: 600px; margin: 0 auto; padding: 20px; }
              .header { background: linear-gradient(135deg, #ef4444 0%, #dc2626 100%); color: white; padding: 30px; text-align: center; border-radius: 8px 8px 0 0; }
              .content { background: #ffffff; padding: 30px; border: 1px solid #e5e7eb; border-top: none; }
              .alert-box { background: #fef2f2; border-left: 4px solid #ef4444; padding: 15px; margin: 20px 0; }
              .button { display: inline-block; background: #ef4444; color: white; padding: 12px 30px; text-decoration: none; border-radius: 6px; margin: 20px 0; }
              .footer { text-align: center; margin-top: 20px; padding: 20px; color: #6b7280; font-size: 14px; }
              .info-item { margin: 10px 0; padding: 10px; background: #f9fafb; border-radius: 4px; }
            </style>
          </head>
          <body>
            <div class="container">
              <div class="header">
                <h1 style="margin: 0; font-size: 28px;">🔒 Account Locked</h1>
              </div>
              <div class="content">
                <div class="alert-box">
                  <strong>Security Alert:</strong> Your account has been temporarily locked due to multiple failed login attempts.
                </div>
                
                <h2>What Happened?</h2>
                <p>We detected ${failed_attempts} failed login attempts on your account. As a security measure, your account has been temporarily locked to protect it from unauthorized access.</p>
                
                <div class="info-item">
                  <strong>Account locked until:</strong> ${lockedUntilDate}
                </div>
                
                <h2>Unlock Your Account</h2>
                <p>If this was you, click the button below to immediately unlock your account:</p>
                
                <div style="text-align: center;">
                  <a href="${unlockUrl}" class="button">Unlock My Account</a>
                </div>
                
                <p style="font-size: 14px; color: #6b7280;">
                  Or copy and paste this link into your browser:<br>
                  <code style="background: #f3f4f6; padding: 5px; display: block; margin-top: 5px; word-break: break-all;">${unlockUrl}</code>
                </p>
                
                <div class="alert-box" style="background: #fffbeb; border-left-color: #f59e0b;">
                  <strong>Didn't try to log in?</strong><br>
                  If you didn't attempt to access your account, your credentials may be compromised. Please:
                  <ul>
                    <li>Change your password immediately after unlocking</li>
                    <li>Enable two-factor authentication if available</li>
                    <li>Contact our support team if you need assistance</li>
                  </ul>
                </div>
                
                <h3>Security Tips</h3>
                <ul>
                  <li>Use a strong, unique password</li>
                  <li>Never share your login credentials</li>
                  <li>Be cautious of phishing attempts</li>
                  <li>Keep your contact information up to date</li>
                </ul>
              </div>
              <div class="footer">
                <p>This unlock link will expire in 24 hours for security reasons.</p>
                <p>If you need assistance, contact our support team at <strong>support@forecura.ai</strong></p>
                <p style="font-size: 12px; margin-top: 20px;">© 2025 Forecura.ai - All rights reserved</p>
              </div>
            </div>
          </body>
        </html>
      `,
    });

    console.log("Unlock email sent successfully:", emailResponse);

    return new Response(JSON.stringify({ success: true, messageId: emailResponse.id }), {
      status: 200,
      headers: {
        "Content-Type": "application/json",
        ...corsHeaders,
      },
    });
  } catch (error: any) {
    console.error("Error sending unlock email:", error);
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
