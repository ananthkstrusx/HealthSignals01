import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.4";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type, x-runtime-key',
};

interface RuntimeKeyValidation {
  valid: boolean;
  mode: string;
  licenseType: string;
  organizationId: string;
  organizationName?: string;
  enabledModules: string[];
  restrictions: {
    maxUsers: number;
    maxConcurrentScans: number;
  };
  securityProfile: string;
  expiresAt: string;
  daysRemaining: number;
  inGracePeriod: boolean;
  quotaStatus?: {
    dailyUsed: number;
    dailyLimit: number;
    monthlyUsed: number;
    monthlyLimit: number;
  };
  errors: string[];
  warnings: string[];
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

    // Get runtime key from header
    const runtimeKey = req.headers.get('x-runtime-key');
    
    // Parse body for actions
    let body: { action?: string; keyId?: string; endpoint?: string; metadata?: any } = {};
    try {
      body = await req.json();
    } catch {
      // No body or invalid JSON - proceed with validation
    }

    // Handle different actions
    if (body.action === 'check_quota') {
      return await handleQuotaCheck(supabase, body.keyId || '');
    }

    if (body.action === 'record_usage' && runtimeKey) {
      return await handleRecordUsage(supabase, runtimeKey, body.endpoint || '', body.metadata);
    }

    // Validate runtime key
    if (!runtimeKey) {
      return new Response(JSON.stringify({
        valid: false,
        mode: 'online',
        licenseType: 'runtime_subscription',
        organizationId: '',
        enabledModules: [],
        restrictions: { maxUsers: 0, maxConcurrentScans: 0 },
        securityProfile: 'standard',
        expiresAt: '',
        daysRemaining: 0,
        inGracePeriod: false,
        errors: ['Missing runtime key header (X-Runtime-Key)'],
        warnings: [],
      }), {
        status: 401,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    // Hash the key for lookup
    const keyHash = await hashKey(runtimeKey);

    // Look up the key
    const { data: keyData, error: keyError } = await supabase
      .from('runtime_keys')
      .select(`
        *,
        organizations:organization_id (
          id,
          name
        )
      `)
      .eq('key_hash', keyHash)
      .is('revoked_at', null)
      .single();

    if (keyError || !keyData) {
      // Record failed attempt
      await supabase.from('license_audit_log').insert({
        event_type: 'compliance_check',
        event_details: { reason: 'invalid_key', keyPrefix: runtimeKey.substring(0, 12) },
        severity: 'warning',
      });

      return new Response(JSON.stringify({
        valid: false,
        mode: 'online',
        licenseType: 'runtime_subscription',
        organizationId: '',
        enabledModules: [],
        restrictions: { maxUsers: 0, maxConcurrentScans: 0 },
        securityProfile: 'standard',
        expiresAt: '',
        daysRemaining: 0,
        inGracePeriod: false,
        errors: ['Invalid or revoked runtime key'],
        warnings: [],
      }), {
        status: 401,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    // Check expiration
    const now = new Date();
    const expiresAt = keyData.expires_at ? new Date(keyData.expires_at) : null;
    const isExpired = expiresAt && expiresAt < now;

    if (isExpired) {
      return new Response(JSON.stringify({
        valid: false,
        mode: 'online',
        licenseType: 'runtime_subscription',
        organizationId: keyData.organization_id,
        enabledModules: [],
        restrictions: { maxUsers: 0, maxConcurrentScans: 0 },
        securityProfile: 'standard',
        expiresAt: keyData.expires_at,
        daysRemaining: 0,
        inGracePeriod: false,
        errors: ['Runtime key has expired'],
        warnings: [],
      }), {
        status: 403,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    // Check rate limit
    const rateLimitResult = await checkRateLimit(supabase, keyData.id, keyData.rate_limit_per_minute);
    if (!rateLimitResult.allowed) {
      await supabase.from('license_audit_log').insert({
        organization_id: keyData.organization_id,
        runtime_key_id: keyData.id,
        event_type: 'key_rate_limited',
        event_details: { remaining: rateLimitResult.remaining },
        severity: 'warning',
      });

      return new Response(JSON.stringify({
        valid: false,
        mode: 'online',
        licenseType: 'runtime_subscription',
        organizationId: keyData.organization_id,
        enabledModules: [],
        restrictions: { maxUsers: 0, maxConcurrentScans: 0 },
        securityProfile: 'standard',
        expiresAt: keyData.expires_at || '',
        daysRemaining: 0,
        inGracePeriod: false,
        errors: ['Rate limit exceeded. Please wait before retrying.'],
        warnings: [],
      }), {
        status: 429,
        headers: { 
          ...corsHeaders, 
          'Content-Type': 'application/json',
          'Retry-After': '60',
        },
      });
    }

    // Get organization license for full details
    const { data: licenseData } = await supabase
      .from('organization_licenses')
      .select('*')
      .eq('organization_id', keyData.organization_id)
      .eq('is_active', true)
      .order('valid_until', { ascending: false })
      .limit(1)
      .single();

    // Calculate days remaining
    const daysRemaining = expiresAt 
      ? Math.ceil((expiresAt.getTime() - now.getTime()) / (24 * 60 * 60 * 1000))
      : 365;

    // Get usage stats
    const usage = keyData.current_usage || { daily: 0, monthly: 0 };

    // Update last_used
    await supabase
      .from('runtime_keys')
      .update({ last_used: now.toISOString() })
      .eq('id', keyData.id);

    // Record successful validation
    await supabase.from('license_audit_log').insert({
      organization_id: keyData.organization_id,
      runtime_key_id: keyData.id,
      event_type: 'license_validated',
      event_details: { environment: keyData.environment },
      severity: 'info',
    });

    const response: RuntimeKeyValidation = {
      valid: true,
      mode: 'online',
      licenseType: 'runtime_subscription',
      organizationId: keyData.organization_id,
      organizationName: keyData.organizations?.name,
      enabledModules: keyData.permissions || licenseData?.enabled_modules || [],
      restrictions: {
        maxUsers: licenseData?.max_users || 100,
        maxConcurrentScans: licenseData?.max_concurrent_scans || 10,
      },
      securityProfile: licenseData?.security_profile || 'standard',
      expiresAt: keyData.expires_at || '',
      daysRemaining: Math.max(0, daysRemaining),
      inGracePeriod: false,
      quotaStatus: {
        dailyUsed: usage.daily || 0,
        dailyLimit: keyData.daily_quota,
        monthlyUsed: usage.monthly || 0,
        monthlyLimit: keyData.monthly_quota,
      },
      errors: [],
      warnings: daysRemaining <= 30 ? [`Key expires in ${daysRemaining} days`] : [],
    };

    return new Response(JSON.stringify(response), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });

  } catch (error) {
    console.error('Runtime key validation error:', error);
    return new Response(JSON.stringify({
      valid: false,
      mode: 'online',
      licenseType: 'runtime_subscription',
      organizationId: '',
      enabledModules: [],
      restrictions: { maxUsers: 0, maxConcurrentScans: 0 },
      securityProfile: 'standard',
      expiresAt: '',
      daysRemaining: 0,
      inGracePeriod: false,
      errors: ['Internal server error during validation'],
      warnings: [],
    }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});

async function hashKey(key: string): Promise<string> {
  const encoder = new TextEncoder();
  const data = encoder.encode(key);
  const hashBuffer = await crypto.subtle.digest('SHA-256', data);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
}

async function checkRateLimit(
  supabase: any,
  keyId: string,
  limitPerMinute: number
): Promise<{ allowed: boolean; remaining: number }> {
  // Simple in-memory rate limiting - in production, use Redis or similar
  // For now, we'll check the audit log for recent requests
  const oneMinuteAgo = new Date(Date.now() - 60 * 1000).toISOString();
  
  const { count } = await supabase
    .from('license_audit_log')
    .select('*', { count: 'exact', head: true })
    .eq('runtime_key_id', keyId)
    .eq('event_type', 'license_validated')
    .gte('created_at', oneMinuteAgo);

  const used = count || 0;
  const remaining = Math.max(0, limitPerMinute - used);
  
  return {
    allowed: used < limitPerMinute,
    remaining,
  };
}

async function handleQuotaCheck(supabase: any, keyId: string) {
  const { data: keyData } = await supabase
    .from('runtime_keys')
    .select('*')
    .eq('id', keyId)
    .single();

  if (!keyData) {
    return new Response(JSON.stringify({ error: 'Key not found' }), {
      status: 404,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }

  const usage = keyData.current_usage || { daily: 0, monthly: 0 };
  const rateLimitResult = await checkRateLimit(supabase, keyId, keyData.rate_limit_per_minute);

  return new Response(JSON.stringify({
    allowed: true,
    dailyRemaining: keyData.daily_quota - (usage.daily || 0),
    monthlyRemaining: keyData.monthly_quota - (usage.monthly || 0),
    rateLimitRemaining: rateLimitResult.remaining,
    resetAt: new Date(Date.now() + 60 * 1000).toISOString(),
  }), {
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  });
}

async function handleRecordUsage(
  supabase: any,
  runtimeKey: string,
  endpoint: string,
  metadata?: any
) {
  const keyHash = await hashKey(runtimeKey);

  const { data: keyData } = await supabase
    .from('runtime_keys')
    .select('id, organization_id, current_usage')
    .eq('key_hash', keyHash)
    .single();

  if (!keyData) {
    return new Response(JSON.stringify({ error: 'Key not found' }), {
      status: 404,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }

  // Update usage counters
  const usage = keyData.current_usage || { daily: 0, monthly: 0 };
  const now = new Date();
  const lastReset = usage.last_reset ? new Date(usage.last_reset) : null;
  
  // Reset daily counter if new day
  if (!lastReset || lastReset.toDateString() !== now.toDateString()) {
    usage.daily = 0;
  }
  
  // Reset monthly counter if new month
  if (!lastReset || lastReset.getMonth() !== now.getMonth()) {
    usage.monthly = 0;
  }

  usage.daily = (usage.daily || 0) + 1;
  usage.monthly = (usage.monthly || 0) + 1;
  usage.last_reset = now.toISOString();

  await supabase
    .from('runtime_keys')
    .update({ current_usage: usage })
    .eq('id', keyData.id);

  // Record in audit log
  await supabase.from('license_audit_log').insert({
    organization_id: keyData.organization_id,
    runtime_key_id: keyData.id,
    event_type: 'compliance_check',
    event_details: { endpoint, ...metadata },
    severity: 'info',
  });

  return new Response(JSON.stringify({ success: true }), {
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  });
}
