/**
 * SECURITY: Edge function to check biometric enrollment status
 * Uses service role to bypass RLS for pre-authentication checks
 * Rate-limited and does NOT expose sensitive data
 * 
 * Supports all platforms: iOS, Android, browsers (mobile & desktop)
 */

import { serve } from 'https://deno.land/std@0.177.0/http/server.ts';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.14.0';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

// Simple in-memory rate limiter
const rateLimitMap = new Map<string, { count: number; resetTime: number }>();
const RATE_LIMIT = 20; // requests per window (increased for mobile apps)
const RATE_WINDOW = 60000; // 1 minute

function isRateLimited(identifier: string): boolean {
  const now = Date.now();
  const record = rateLimitMap.get(identifier);
  
  if (!record || now > record.resetTime) {
    rateLimitMap.set(identifier, { count: 1, resetTime: now + RATE_WINDOW });
    return false;
  }
  
  if (record.count >= RATE_LIMIT) {
    return true;
  }
  
  record.count++;
  return false;
}

serve(async (req) => {
  // Handle CORS preflight
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    // Rate limiting by IP
    const clientIP = req.headers.get('x-forwarded-for') || 'unknown';
    if (isRateLimited(clientIP)) {
      console.warn('[check-biometric-enrollment] Rate limited:', clientIP);
      return new Response(
        JSON.stringify({ error: 'Rate limit exceeded', hasEnrollment: false }),
        { status: 429, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const { email, deviceFingerprint, deviceId, platform, diagnostics } = await req.json();

    console.log('[check-biometric-enrollment] Request:', {
      hasEmail: !!email,
      hasFingerprint: !!deviceFingerprint,
      hasDeviceId: !!deviceId,
      platform: platform || 'unknown',
      diagnostics: !!diagnostics
    });

    if (!email && !deviceFingerprint && !deviceId) {
      return new Response(
        JSON.stringify({ 
          error: 'Email, device fingerprint, or device ID required', 
          hasEnrollment: false 
        }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Create admin client with service role to bypass RLS
    const supabaseAdmin = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '',
      { auth: { persistSession: false } }
    );

    let hasEnrollment = false;
    let foundDeviceId: string | null = null;
    let enrollmentInfo: any = null;

    // Check 1: Device ID match (most reliable for native apps)
    if (deviceId) {
      console.log('[check-biometric-enrollment] Checking device ID:', deviceId.substring(0, 8) + '...');
      
      const { data: deviceIdDevice, error: deviceIdError } = await supabaseAdmin
        .from('biometric_devices')
        .select('device_identifier, is_active, platform, biometric_type, last_used_at')
        .eq('device_identifier', deviceId)
        .eq('is_active', true)
        .maybeSingle();

      if (!deviceIdError && deviceIdDevice) {
        console.log('[check-biometric-enrollment] Found device via device ID');
        hasEnrollment = true;
        foundDeviceId = deviceIdDevice.device_identifier;
        enrollmentInfo = {
          platform: deviceIdDevice.platform,
          biometricType: deviceIdDevice.biometric_type,
          lastUsed: deviceIdDevice.last_used_at
        };
      }
    }

    // Check 2: Device fingerprint match
    if (!hasEnrollment && deviceFingerprint) {
      console.log('[check-biometric-enrollment] Checking fingerprint:', deviceFingerprint.substring(0, 8) + '...');
      
      const { data: fpDevice, error: fpError } = await supabaseAdmin
        .from('biometric_devices')
        .select('device_identifier, is_active, platform, biometric_type, last_used_at')
        .eq('device_fingerprint', deviceFingerprint)
        .eq('is_active', true)
        .maybeSingle();

      if (!fpError && fpDevice) {
        console.log('[check-biometric-enrollment] Found device via fingerprint');
        hasEnrollment = true;
        foundDeviceId = fpDevice.device_identifier;
        enrollmentInfo = {
          platform: fpDevice.platform,
          biometricType: fpDevice.biometric_type,
          lastUsed: fpDevice.last_used_at
        };
      }
    }

    // Check 3: Email-based lookup (if no fingerprint match)
    if (!hasEnrollment && email) {
      console.log('[check-biometric-enrollment] Checking email:', email.substring(0, 3) + '***');
      
      // Get user ID from profiles by email
      const { data: profile, error: profileError } = await supabaseAdmin
        .from('profiles')
        .select('id')
        .eq('contact_email', email.toLowerCase())
        .maybeSingle();

      if (!profileError && profile) {
        // Check if user has any active biometric devices
        const { data: devices, error: devicesError } = await supabaseAdmin
          .from('biometric_devices')
          .select('device_identifier, is_active, platform, biometric_type, last_used_at')
          .eq('user_id', profile.id)
          .eq('is_active', true)
          .order('last_used_at', { ascending: false })
          .limit(1);

        if (!devicesError && devices && devices.length > 0) {
          console.log('[check-biometric-enrollment] Found device via email lookup');
          hasEnrollment = true;
          foundDeviceId = devices[0].device_identifier;
          enrollmentInfo = {
            platform: devices[0].platform,
            biometricType: devices[0].biometric_type,
            lastUsed: devices[0].last_used_at
          };
        }
      }
    }

    console.log('[check-biometric-enrollment] Result:', { 
      hasEnrollment, 
      hasDeviceId: !!foundDeviceId,
      platform: enrollmentInfo?.platform 
    });

    const response: any = { 
      hasEnrollment, 
      deviceId: hasEnrollment ? foundDeviceId : null 
    };

    // Include diagnostics if requested (for debugging native apps)
    if (diagnostics && hasEnrollment) {
      response.diagnostics = {
        enrolledPlatform: enrollmentInfo?.platform,
        biometricType: enrollmentInfo?.biometricType,
        lastUsed: enrollmentInfo?.lastUsed
      };
    }

    return new Response(
      JSON.stringify(response),
      { 
        status: 200, 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
      }
    );

  } catch (error) {
    console.error('[check-biometric-enrollment] Error:', error);
    return new Response(
      JSON.stringify({ error: 'Internal server error', hasEnrollment: false }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
