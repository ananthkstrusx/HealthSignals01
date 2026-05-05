import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.4";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

interface LicenseRequest {
  organizationId: string;
  organizationName: string;
  licenseType: 'offline_perpetual' | 'offline_term';
  deploymentMode: 'offline' | 'hybrid';
  securityProfile: 'standard' | 'hipaa' | 'pdpa_malaysia' | 'air_gapped';
  enabledModules: string[];
  maxUsers: number;
  maxConcurrentScans: number;
  validDays: number;
  gracePeriodDays: number;
  hardwareBindings?: string[];
}

interface OfflineLicense {
  version: string;
  licenseId: string;
  organizationId: string;
  organizationName: string;
  licenseType: string;
  deploymentMode: string;
  securityProfile: string;
  enabledModules: string[];
  maxUsers: number;
  maxConcurrentScans: number;
  hardwareBindings: string[];
  issuedAt: string;
  validFrom: string;
  validUntil: string;
  gracePeriodDays: number;
  issuer: string;
  checksum: string;
  signature: string;
}

serve(async (req) => {
  // Handle CORS preflight
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    // Verify caller is a super_user
    const authHeader = req.headers.get('Authorization');
    if (!authHeader) {
      return new Response(JSON.stringify({ error: 'Missing authorization header' }), {
        status: 401,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const token = authHeader.replace('Bearer ', '');
    const { data: { user }, error: authError } = await supabase.auth.getUser(token);
    
    if (authError || !user) {
      return new Response(JSON.stringify({ error: 'Invalid authentication' }), {
        status: 401,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    // Check if user is super_user
    const { data: roleData } = await supabase
      .from('user_roles')
      .select('role')
      .eq('user_id', user.id)
      .eq('role', 'super_user')
      .single();

    if (!roleData) {
      return new Response(JSON.stringify({ error: 'Unauthorized: Super user access required' }), {
        status: 403,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    // Parse request body
    const body: LicenseRequest = await req.json();

    // Validate required fields
    if (!body.organizationId || !body.organizationName || !body.enabledModules) {
      return new Response(JSON.stringify({ error: 'Missing required fields' }), {
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    // Verify organization exists
    const { data: orgData, error: orgError } = await supabase
      .from('organizations')
      .select('id, name')
      .eq('id', body.organizationId)
      .single();

    if (orgError || !orgData) {
      return new Response(JSON.stringify({ error: 'Organization not found' }), {
        status: 404,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    // Generate license
    const now = new Date();
    const validUntil = new Date(now.getTime() + (body.validDays || 365) * 24 * 60 * 60 * 1000);
    const licenseId = crypto.randomUUID();

    const licensePayload: Omit<OfflineLicense, 'checksum' | 'signature'> = {
      version: '1.0',
      licenseId,
      organizationId: body.organizationId,
      organizationName: body.organizationName,
      licenseType: body.licenseType || 'offline_term',
      deploymentMode: body.deploymentMode || 'offline',
      securityProfile: body.securityProfile || 'standard',
      enabledModules: body.enabledModules,
      maxUsers: body.maxUsers || 100,
      maxConcurrentScans: body.maxConcurrentScans || 10,
      hardwareBindings: body.hardwareBindings || [],
      issuedAt: now.toISOString(),
      validFrom: now.toISOString(),
      validUntil: validUntil.toISOString(),
      gracePeriodDays: body.gracePeriodDays || 14,
      issuer: 'Forecura License Authority',
    };

    // Generate checksum
    const payloadStr = JSON.stringify(licensePayload, Object.keys(licensePayload).sort());
    const checksum = await generateChecksum(payloadStr);

    // Generate signature (in production, use Ed25519 with private key)
    // For now, we'll use HMAC-SHA256 with a secret
    const licenseSecret = Deno.env.get('FORECURA_LICENSE_SECRET') || 'forecura-license-secret-2024';
    const signature = await generateSignature(payloadStr + checksum, licenseSecret);

    const license: OfflineLicense = {
      ...licensePayload,
      checksum,
      signature,
    };

    // Encode license as base64
    const licenseKey = btoa(JSON.stringify(license))
      .replace(/\+/g, '-')
      .replace(/\//g, '_')
      .replace(/=+$/, '');

    // Store license in database
    const { error: insertError } = await supabase
      .from('organization_licenses')
      .insert({
        id: licenseId,
        organization_id: body.organizationId,
        license_key: licenseKey,
        license_type: body.licenseType || 'offline_term',
        deployment_mode: body.deploymentMode || 'offline',
        security_profile: body.securityProfile || 'standard',
        enabled_modules: body.enabledModules,
        max_users: body.maxUsers || 100,
        max_concurrent_scans: body.maxConcurrentScans || 10,
        hardware_bindings: body.hardwareBindings,
        valid_from: now.toISOString(),
        valid_until: validUntil.toISOString(),
        grace_period_days: body.gracePeriodDays || 14,
        is_active: true,
      });

    if (insertError) {
      console.error('Failed to store license:', insertError);
      return new Response(JSON.stringify({ error: 'Failed to store license' }), {
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    // Record audit event
    await supabase.from('license_audit_log').insert({
      organization_id: body.organizationId,
      license_id: licenseId,
      user_id: user.id,
      event_type: 'license_activated',
      event_details: {
        licenseType: body.licenseType,
        deploymentMode: body.deploymentMode,
        securityProfile: body.securityProfile,
        enabledModules: body.enabledModules,
        validDays: body.validDays || 365,
      },
      severity: 'info',
    });

    return new Response(JSON.stringify({
      success: true,
      licenseId,
      licenseKey,
      validUntil: validUntil.toISOString(),
      organization: {
        id: body.organizationId,
        name: body.organizationName,
      },
    }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });

  } catch (error) {
    console.error('License generation error:', error);
    return new Response(JSON.stringify({ error: 'Internal server error' }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});

async function generateChecksum(payload: string): Promise<string> {
  const encoder = new TextEncoder();
  const data = encoder.encode(payload);
  const hashBuffer = await crypto.subtle.digest('SHA-256', data);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
}

async function generateSignature(payload: string, secret: string): Promise<string> {
  const encoder = new TextEncoder();
  const keyData = encoder.encode(secret);
  const payloadData = encoder.encode(payload);

  const key = await crypto.subtle.importKey(
    'raw',
    keyData,
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );

  const signature = await crypto.subtle.sign('HMAC', key, payloadData);
  const signatureArray = Array.from(new Uint8Array(signature));
  return signatureArray.map(b => b.toString(16).padStart(2, '0')).join('');
}
