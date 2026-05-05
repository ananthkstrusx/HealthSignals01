import { serve } from 'https://deno.land/std@0.168.0/http/server.ts';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.49.5';
import { getSecureCorsHeaders } from '../_shared/corsSecure.ts';

interface DomainVerificationRequest {
  domainId: string;
}

interface DNSRecord {
  type: string;
  value: string;
}

// DNS lookup using Google's DNS-over-HTTPS API
async function checkDNSRecord(domain: string, recordType: string): Promise<DNSRecord[]> {
  try {
    const url = `https://dns.google/resolve?name=_lovable-verify.${domain}&type=${recordType}`;
    const response = await fetch(url);
    
    if (!response.ok) {
      console.error(`DNS API error: ${response.status}`);
      return [];
    }
    
    const data = await response.json();
    
    if (!data.Answer) {
      console.log(`No ${recordType} records found for ${domain}`);
      return [];
    }
    
    return data.Answer.map((record: any) => ({
      type: record.type === 16 ? 'TXT' : 'CNAME',
      value: record.data.replace(/"/g, '') // Remove quotes from TXT records
    }));
  } catch (error) {
    console.error(`Error checking DNS for ${domain}:`, error);
    return [];
  }
}

serve(async (req) => {
  const origin = req.headers.get('origin');
  const corsHeaders = getSecureCorsHeaders(origin || undefined);
  
  // Handle CORS preflight
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabase = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    );

    // Get auth token from request
    const authHeader = req.headers.get('Authorization');
    if (!authHeader) {
      return new Response(
        JSON.stringify({ error: 'Missing authorization header' }),
        { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Verify user authentication
    const token = authHeader.replace('Bearer ', '');
    const { data: { user }, error: authError } = await supabase.auth.getUser(token);
    
    if (authError || !user) {
      return new Response(
        JSON.stringify({ error: 'Unauthorized' }),
        { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const { domainId } = await req.json() as DomainVerificationRequest;

    if (!domainId) {
      return new Response(
        JSON.stringify({ error: 'Missing domainId' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    console.log(`Verifying domain ID: ${domainId} for user: ${user.id}`);

    // Fetch domain record
    const { data: domain, error: fetchError } = await supabase
      .from('organization_domains')
      .select('*')
      .eq('id', domainId)
      .single();

    if (fetchError || !domain) {
      console.error('Domain fetch error:', fetchError);
      return new Response(
        JSON.stringify({ error: 'Domain not found' }),
        { status: 404, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Verify user has access to this organization
    const { data: profile } = await supabase
      .from('profiles')
      .select('organization_id')
      .eq('id', user.id)
      .single();

    if (profile?.organization_id !== domain.organization_id) {
      return new Response(
        JSON.stringify({ error: 'Unauthorized to verify this domain' }),
        { status: 403, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    console.log(`Checking DNS records for domain: ${domain.domain}`);
    console.log(`Expected verification token: ${domain.verification_token}`);

    // Update status to verifying
    await supabase
      .from('organization_domains')
      .update({ 
        status: 'verifying',
        last_check_at: new Date().toISOString()
      })
      .eq('id', domainId);

    // Check DNS records based on verification method
    let verified = false;
    let failureReason = '';

    if (domain.verification_method === 'TXT') {
      const txtRecords = await checkDNSRecord(domain.domain, 'TXT');
      console.log(`Found ${txtRecords.length} TXT records:`, txtRecords);
      
      verified = txtRecords.some(record => 
        record.value.includes(domain.verification_token)
      );

      if (!verified) {
        failureReason = 'TXT record not found or does not match verification token. Please ensure you have added the TXT record to your DNS settings.';
      }
    }

    // Update domain status
    const updateData: any = {
      status: verified ? 'verified' : 'failed',
      last_check_at: new Date().toISOString(),
      failure_reason: verified ? null : failureReason
    };

    if (verified) {
      updateData.verified_at = new Date().toISOString();
    }

    const { error: updateError } = await supabase
      .from('organization_domains')
      .update(updateData)
      .eq('id', domainId);

    if (updateError) {
      console.error('Error updating domain:', updateError);
      return new Response(
        JSON.stringify({ error: 'Failed to update domain status' }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    console.log(`Domain verification result: ${verified ? 'SUCCESS' : 'FAILED'}`);

    return new Response(
      JSON.stringify({ 
        verified,
        domain: domain.domain,
        status: verified ? 'verified' : 'failed',
        message: verified 
          ? 'Domain verified successfully!' 
          : failureReason
      }),
      { 
        status: 200, 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
      }
    );

  } catch (error) {
    console.error('Unexpected error:', error);
    return new Response(
      JSON.stringify({ 
        error: 'Internal server error',
        details: error instanceof Error ? error.message : 'Unknown error'
      }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
