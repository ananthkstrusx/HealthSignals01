# Deployment Architecture

## Overview

The Forecura platform uses a serverless architecture with Supabase as the backend-as-a-service provider. This document covers infrastructure, CI/CD, scaling, and operational considerations.

---

## Infrastructure Overview

```
┌─────────────────────────────────────────────────────────────────────┐
│                         PRODUCTION ENVIRONMENT                       │
├─────────────────────────────────────────────────────────────────────┤
│                                                                      │
│   ┌─────────────────────────────────────────────────────────────┐   │
│   │                      CDN (Lovable)                           │   │
│   │                   Static Assets Delivery                     │   │
│   └────────────────────────────┬────────────────────────────────┘   │
│                                │                                     │
│   ┌────────────────────────────▼────────────────────────────────┐   │
│   │                    SUPABASE PLATFORM                         │   │
│   │                                                              │   │
│   │   ┌─────────────┐  ┌─────────────┐  ┌─────────────┐         │   │
│   │   │   GoTrue    │  │  PostgREST  │  │  Realtime   │         │   │
│   │   │   (Auth)    │  │   (API)     │  │ (WebSocket) │         │   │
│   │   └─────────────┘  └─────────────┘  └─────────────┘         │   │
│   │                                                              │   │
│   │   ┌─────────────┐  ┌─────────────┐  ┌─────────────┐         │   │
│   │   │   Storage   │  │    Edge     │  │  PostgreSQL │         │   │
│   │   │   (S3)      │  │  Functions  │  │     15      │         │   │
│   │   └─────────────┘  └─────────────┘  └─────────────┘         │   │
│   │                                                              │   │
│   └─────────────────────────────────────────────────────────────┘   │
│                                                                      │
└─────────────────────────────────────────────────────────────────────┘
```

---

## Supabase Configuration

### Project Details

| Setting | Value |
|---------|-------|
| Project ID | `zoqyxfvwyxeufqeiltad` |
| Region | Configured in Supabase dashboard |
| Database Version | PostgreSQL 15 |
| Edge Runtime | Deno |

### Environment Configuration

```toml
# supabase/config.toml
[api]
enabled = true
port = 54321
schemas = ["public", "graphql_public"]
extra_search_path = ["public", "extensions"]
max_rows = 1000

[db]
port = 54322
major_version = 15

[auth]
enabled = true
site_url = "https://your-domain.com"
additional_redirect_urls = ["capacitor://localhost"]
jwt_expiry = 3600
enable_refresh_token_rotation = true

[auth.external.azure]
enabled = true
```

---

## Edge Functions Deployment

### Function Organization

```
supabase/functions/
├── _shared/                    # Shared utilities
│   ├── cors.ts
│   ├── supabase-client.ts
│   └── types.ts
├── vitalfusion-fusion-engine/  # AI processing
├── ecg-ai-analysis/            # ECG analysis
├── secure-auth/                # Authentication
├── send-email/                 # Notifications
└── ...                         # 130+ functions
```

### Deployment Process

```bash
# Deploy all functions
supabase functions deploy

# Deploy specific function
supabase functions deploy vitalfusion-fusion-engine

# Deploy with secrets
supabase secrets set OPENAI_API_KEY=sk-xxx
```

### Function Configuration

```typescript
// Function with CORS and auth
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { corsHeaders } from "../_shared/cors.ts";

serve(async (req) => {
  // Handle CORS preflight
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  // Verify authentication
  const authHeader = req.headers.get("Authorization");
  if (!authHeader) {
    return new Response(JSON.stringify({ error: "Unauthorized" }), {
      status: 401,
      headers: { ...corsHeaders, "Content-Type": "application/json" }
    });
  }

  // Function logic...
});
```

---

## Mobile App Deployment

### iOS Deployment

```bash
# Sync web assets
npx cap sync ios

# Open in Xcode
npx cap open ios

# Build settings
# - Bundle ID: com.forecura.app
# - Deployment Target: iOS 14.0+
# - Capabilities: Face ID, Push Notifications
```

### Android Deployment

```bash
# Sync web assets
npx cap sync android

# Open in Android Studio
npx cap open android

# Build settings
# - Package: com.forecura.app
# - Min SDK: 24
# - Target SDK: 34
```

### Capacitor Configuration

```json
// capacitor.config.json
{
  "appId": "com.forecura.app",
  "appName": "Forecura",
  "webDir": "dist",
  "bundledWebRuntime": false,
  "plugins": {
    "SplashScreen": {
      "launchAutoHide": false
    },
    "PushNotifications": {
      "presentationOptions": ["badge", "sound", "alert"]
    }
  }
}
```

---

## CI/CD Pipeline

### Build Process

```yaml
# Lovable handles CI/CD automatically
# Manual builds for mobile:

name: Mobile Build

on:
  push:
    branches: [main]

jobs:
  build-ios:
    runs-on: macos-latest
    steps:
      - uses: actions/checkout@v3
      - name: Setup Node
        uses: actions/setup-node@v3
        with:
          node-version: '18'
      - run: npm ci
      - run: npm run build
      - run: npx cap sync ios
      - name: Build iOS
        run: xcodebuild -workspace ios/App/App.xcworkspace -scheme App

  build-android:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      - name: Setup Node
        uses: actions/setup-node@v3
      - name: Setup Java
        uses: actions/setup-java@v3
        with:
          java-version: '17'
          distribution: 'temurin'
      - run: npm ci
      - run: npm run build
      - run: npx cap sync android
      - name: Build Android
        run: cd android && ./gradlew assembleRelease
```

---

## Scaling Considerations

### Database Scaling

| Metric | Threshold | Action |
|--------|-----------|--------|
| Connections | > 80% | Enable connection pooling |
| Storage | > 80% | Upgrade plan |
| CPU | > 70% | Upgrade plan |
| IOPS | > 80% | Enable read replicas |

### Edge Function Scaling

- Auto-scaled by Supabase
- Cold start: ~500ms
- Warm execution: <100ms
- Max concurrent: Plan-dependent

### Client-Side Optimization

```typescript
// Query pagination
const { data } = await supabase
  .from('vitalfusion_results')
  .select('*')
  .range(0, 49)  // 50 items per page
  .order('timestamp', { ascending: false });

// Selective field loading
const { data } = await supabase
  .from('profiles')
  .select('id, full_name, avatar_url')  // Only needed fields
  .eq('organization_id', orgId);
```

---

## Monitoring & Observability

### Supabase Dashboard Metrics

- API request rates
- Database connections
- Storage usage
- Edge function invocations

### Custom Monitoring

```typescript
// Performance tracking
const trackApiCall = async (
  endpoint: string,
  startTime: number,
  success: boolean
) => {
  const duration = Date.now() - startTime;
  await supabase.from('api_metrics').insert({
    endpoint,
    duration_ms: duration,
    success,
    timestamp: new Date().toISOString()
  });
};
```

### Alerting

| Condition | Severity | Action |
|-----------|----------|--------|
| API error rate > 5% | Warning | Slack notification |
| Database connection errors | Critical | PagerDuty alert |
| Edge function failures > 10% | Warning | Email notification |
| Storage quota > 90% | Warning | Email notification |

---

## Backup & Recovery

### Database Backups

- **Automatic**: Daily by Supabase (Plan-dependent retention)
- **Point-in-time**: Enabled (Pro plan and above)
- **Manual**: Via pg_dump for critical migrations

### Recovery Procedures

```bash
# Point-in-time recovery (via Supabase dashboard)
# 1. Navigate to Database > Backups
# 2. Select recovery point
# 3. Restore to new project or overwrite

# Manual restore
pg_restore -h db.xxx.supabase.co -U postgres -d postgres backup.dump
```

---

## Environment Management

### Environment Separation

| Environment | Purpose | URL |
|-------------|---------|-----|
| Development | Local development | localhost:8080 |
| Preview | PR previews | preview-xxx.lovable.app |
| Staging | Pre-production | staging.forecura.com |
| Production | Live | app.forecura.com |

### Configuration Management

```typescript
// Environment detection
const getEnvironment = (): 'development' | 'staging' | 'production' => {
  const hostname = window.location.hostname;
  if (hostname === 'localhost') return 'development';
  if (hostname.includes('staging')) return 'staging';
  return 'production';
};

// Feature flags per environment
const FEATURE_FLAGS = {
  development: {
    debugMode: true,
    experimentalFeatures: true
  },
  staging: {
    debugMode: true,
    experimentalFeatures: true
  },
  production: {
    debugMode: false,
    experimentalFeatures: false
  }
};
```

---

## Security Deployment

### Secrets Management

```bash
# Set Supabase secrets
supabase secrets set \
  OPENAI_API_KEY=sk-xxx \
  RESEND_API_KEY=re_xxx \
  TWILIO_AUTH_TOKEN=xxx

# List secrets
supabase secrets list
```

### SSL/TLS Configuration

- Supabase handles SSL termination
- All connections use TLS 1.3
- Certificate auto-renewal

---

## Disaster Recovery

### RTO/RPO Targets

| Metric | Target | Current |
|--------|--------|---------|
| RPO (Data loss) | < 1 hour | ~15 min |
| RTO (Downtime) | < 4 hours | ~2 hours |

### Failover Procedures

1. **Database failure**: Supabase handles automatic failover
2. **Edge function failure**: Automatic retry with circuit breaker
3. **Complete outage**: Manual failover to backup project

---

## Related Documentation

- [System Architecture](./system-architecture.md)
- [Security Architecture](./security-architecture.md)
- [Edge Functions Catalog](../09-edge-functions/)
