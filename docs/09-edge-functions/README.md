# Edge Functions Catalog

## Overview

The Forecura platform includes 130+ Supabase Edge Functions for AI processing, integrations, security, and backend operations. All functions are written in Deno/TypeScript.

---

## Function Categories

| Category | Count | Description |
|----------|-------|-------------|
| AI/ML Processing | ~40 | VitalFusion, diagnostics, predictions |
| Security | ~15 | Auth, monitoring, compliance |
| Notifications | ~10 | Email, push, SMS |
| Integrations | ~20 | Teams, wearables, EMR |
| Reports | ~10 | Document generation |
| Data Processing | ~15 | ETL, synchronization |
| Agentic Workflows | ~20 | Multi-agent orchestration |

---

## AI/ML Functions

### VitalFusion

| Function | Purpose | Input | Output |
|----------|---------|-------|--------|
| `vitalfusion-fusion-engine` | Main processing | Signals, userId | Vitals, biomarkers |
| `vfse-stabilize-signals` | Signal enhancement | Raw signals | Enhanced signals |
| `abse-stabilize-biomarkers` | Biomarker stabilization | Raw biomarkers | Stabilized values |
| `vitalfusion-circadian` | Time-of-day adjustments | Timestamp, timezone | Adjustment factors |

### Diagnostics

| Function | Purpose |
|----------|---------|
| `ecg-ai-analysis` | ECG interpretation |
| `ecg-rppg-fusion` | rPPG-ECG fusion |
| `dermatology-ai-analysis` | Skin condition analysis |
| `skingpt-inference` | Conversational dermatology |
| `symptoms-orchestrator` | Symptom analysis |
| `neuro-diagnosis-engine` | Neuropsychiatry analysis |
| `cognitive-assessment-scoring` | Cognitive test scoring |

### Predictions

| Function | Purpose |
|----------|---------|
| `twinsphere-engine` | Digital twin processing |
| `twinsphere-predictions` | Health trajectory |
| `disease-progression-api` | Disease modeling |
| `cancer-imaging-analysis` | Cancer risk assessment |

---

## Security Functions

| Function | Purpose |
|----------|---------|
| `secure-auth` | Enhanced authentication |
| `security-monitor` | Threat detection |
| `security-compliance-scan` | Compliance checks |
| `auto-secure-tables` | RLS automation |
| `suicide-risk-assessment` | Critical risk detection |

---

## Notification Functions

| Function | Purpose |
|----------|---------|
| `send-email` | Email delivery |
| `send-push-notification` | Push notifications |
| `send-multi-channel-message` | Multi-channel dispatch |
| `send-appointment-reminder` | Appointment alerts |
| `send-medication-reminder` | Medication alerts |

---

## Integration Functions

### Microsoft Teams

| Function | Purpose |
|----------|---------|
| `teams-create-meeting` | Create video meeting |
| `teams-get-recording` | Retrieve recordings |
| `teams-sync-calendar` | Calendar sync |
| `teams-webhook` | Incoming webhooks |

### Wearables

| Function | Purpose |
|----------|---------|
| `wearable-oauth` | Device authorization |
| `wearable-sync-data` | Data synchronization |
| `wearable-process-health` | Health data processing |

### EMR

| Function | Purpose |
|----------|---------|
| `hl7-fhir-transform` | FHIR transformation |
| `emr-push-data` | Send data to EMR |
| `emr-pull-records` | Retrieve records |

---

## Report Functions

| Function | Purpose |
|----------|---------|
| `langgraph-report-generator` | AI-powered reports |
| `generate-pdf-report` | PDF generation |
| `asd-360-llm-reports` | ASD assessment reports |
| `cancer-llm-training` | Cancer report training |

---

## Agentic Functions

| Function | Purpose |
|----------|---------|
| `agentic-ecg-orchestrator` | ECG multi-agent workflow |
| `agentic-dermatology-ml` | Dermatology workflow |
| `agentic-senior-nudge` | Senior care nudging |
| `agentic-symptom-workflow` | Symptom analysis workflow |

---

## Function Structure

### Standard Template

```typescript
// supabase/functions/function-name/index.ts
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

serve(async (req) => {
  // Handle CORS preflight
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    // Initialize Supabase client
    const supabaseClient = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_ANON_KEY') ?? '',
      {
        auth: {
          autoRefreshToken: false,
          persistSession: false
        }
      }
    );

    // Get request body
    const { param1, param2 } = await req.json();

    // Validate auth (if required)
    const authHeader = req.headers.get('Authorization');
    if (!authHeader) {
      return new Response(
        JSON.stringify({ error: 'Unauthorized' }),
        { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Process request
    console.log('[function-name] Processing request:', { param1, param2 });
    
    const result = await processData(param1, param2);

    console.log('[function-name] Success');

    return new Response(
      JSON.stringify(result),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error) {
    console.error('[function-name] Error:', error);
    
    return new Response(
      JSON.stringify({ error: error.message }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
```

---

## Configuration

### supabase/config.toml

```toml
project_id = "zoqyxfvwyxeufqeiltad"

[api]
enabled = true
port = 54321
schemas = ["public", "graphql_public"]
extra_search_path = ["public", "extensions"]
max_rows = 1000

[functions.vitalfusion-fusion-engine]
verify_jwt = true

[functions.send-email]
verify_jwt = true

[functions.send-push-notification]
verify_jwt = true

# Public functions (no auth required)
[functions.health-check]
verify_jwt = false
```

---

## Secrets Management

```bash
# Set secrets
supabase secrets set OPENAI_API_KEY=sk-xxx
supabase secrets set RESEND_API_KEY=re_xxx
supabase secrets set TWILIO_AUTH_TOKEN=xxx

# List secrets
supabase secrets list
```

---

## Deployment

```bash
# Deploy all functions
supabase functions deploy

# Deploy specific function
supabase functions deploy vitalfusion-fusion-engine

# Deploy with import map
supabase functions deploy --import-map ./import_map.json
```

---

## Logging

```typescript
// Standard logging pattern
console.log('[function-name] Info:', data);
console.warn('[function-name] Warning:', message);
console.error('[function-name] Error:', error);

// PHI-safe logging (sanitize sensitive data)
const sanitizedData = {
  ...data,
  email: '[REDACTED]',
  phone: '[REDACTED]'
};
console.log('[function-name] Request:', sanitizedData);
```

---

## Error Handling

```typescript
// Standard error response
const handleError = (error: Error, status = 500) => {
  console.error('[function-name] Error:', error);
  
  return new Response(
    JSON.stringify({ 
      error: error.message,
      code: error.name 
    }),
    { 
      status, 
      headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
    }
  );
};

// Usage
try {
  // ... processing
} catch (error) {
  return handleError(error);
}
```

---

## Performance Considerations

- Cold start: ~500ms
- Warm execution: <100ms
- Max execution time: 60s (configurable)
- Memory limit: 512MB (configurable)

---

## Related Documentation

- [System Architecture](../01-architecture/system-architecture.md)
- [VitalFusion AI](../03-ai-services/vitalfusion-ai.md)
- [Deployment Architecture](../01-architecture/deployment-architecture.md)
