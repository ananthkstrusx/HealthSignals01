import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { Resend } from "npm:resend@2.0.0";

const resend = new Resend(Deno.env.get("RESEND_API_KEY"));

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { email, firstName, resetLink } = await req.json();

    const emailResponse = await resend.emails.send({
      from: "Forecura <onboarding@resend.dev>",
      to: [email],
      subject: "Welcome to Forecura - Set Up Your Password",
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <h1 style="color: #333;">Welcome to Forecura!</h1>
          <p>Hi ${firstName},</p>
          <p>Your account has been created. Click the button below to set up your password and access your account:</p>
          <a href="${resetLink}" 
             style="display: inline-block; background-color: #0070f3; color: white; padding: 12px 24px; 
                    text-decoration: none; border-radius: 5px; margin: 20px 0;">
            Set Up Password
          </a>
          <p style="color: #666; font-size: 14px;">
            This link will expire in 24 hours. If you didn't request this account, please ignore this email.
          </p>
          <p style="color: #666; font-size: 14px; margin-top: 30px;">
            Best regards,<br>
            The Forecura Team
          </p>
        </div>
      `,
    });

    return new Response(JSON.stringify(emailResponse), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
      status: 200,
    });
  } catch (error) {
    console.error("Send welcome email error:", error);
    return new Response(
      JSON.stringify({ error: error.message }),
      {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
        status: 500,
      }
    );
  }
});
