# Secure Authentication Integration Guide

## Overview

The application now uses a secure authentication flow with comprehensive rate limiting to prevent brute force attacks and protect user accounts.

## Architecture

### Components

1. **Secure Auth Edge Function** (`supabase/functions/secure-auth/index.ts`)
   - Public endpoint (no JWT required for login attempts)
   - Validates input and checks rate limits *before* authentication
   - Implements progressive rate limiting:
     - **5 failed attempts**: 30-second delay
     - **10 failed attempts**: 5-minute block
     - **15 failed attempts**: 15-minute block
     - **20+ failed attempts**: 1-hour block
   - Tracks attempts by IP address and email
   - Logs all authentication attempts for security monitoring

2. **Secure Auth Utility** (`src/utils/secureAuth.ts`)
   - Client-side wrapper for calling the secure-auth endpoint
   - Provides type-safe interfaces
   - Handles error responses and rate limiting
   - Helper functions for formatting retry times

3. **Auth Service** (`src/contexts/auth/authService.ts`)
   - Integrates secure auth into the application's auth flow
   - Properly sets session tokens after successful authentication
   - Converts rate limit responses into user-friendly error messages

4. **Login Form** (`src/components/auth/LoginForm.tsx`)
   - Uses the auth service for login
   - Displays appropriate error messages for rate limiting
   - Shows retry-after time to users when rate limited

## Authentication Flow

```
User enters credentials
        ↓
LoginForm.handleSubmit()
        ↓
authService.signIn()
        ↓
secureSignIn() → Edge Function
        ↓
Rate limit check (by IP + email)
        ↓
If not rate limited:
  - Supabase auth.signInWithPassword()
  - Log successful attempt
  - Return session + user
        ↓
authService sets session in client
        ↓
AuthProvider updates state
        ↓
User redirected to dashboard
```

## Rate Limiting Details

### Database Table: `auth_attempts`

Tracks all authentication attempts with:
- Email address
- IP address
- Timestamp
- Success/failure status
- Failure reason
- Metadata (user agent, etc.)

### Edge Function: `check_auth_rate_limit`

Database function that:
1. Counts failed attempts in the last hour
2. Returns rate limit status and retry-after time
3. Cleans up old attempts automatically

### Progressive Blocking

The system implements exponential backoff:
- First 5 failures: No delay
- Next 5 failures (6-10): 30 seconds
- Next 5 failures (11-15): 5 minutes
- Next 5 failures (16-20): 15 minutes
- 20+ failures: 1 hour

This prevents both brute force attacks and legitimate users from being locked out permanently.

## Security Benefits

### Brute Force Protection

Rate limiting makes brute force attacks impractical:
- 20 attempts per hour per IP/email combination
- Exponential backoff discourages automated attacks
- Doesn't reveal whether email exists (timing attacks prevented)

### Attack Surface Reduction

- Rate limit checks happen *before* password verification
- Reduces load on auth service during attacks
- Logs all attempts for security monitoring and analysis

### User Experience

- Clear error messages with retry times
- Legitimate users can retry after short delays
- No permanent lockouts (automatic cleanup after 1 hour)

## Monitoring & Analytics

### Security Dashboard

View real-time authentication security metrics at `/security-monitoring`:

1. **Auth Rate Limiting Tab**
   - Failed login attempts over time
   - Rate limited requests
   - Top blocked IP addresses
   - Suspicious authentication patterns

2. **Charts & Visualizations**
   - Line chart: Failed attempts vs rate limits over 24h/7d/30d
   - Table: Recent rate limit violations with IP addresses
   - Metrics cards: Total events, blocks, suspicious activity

### Database Queries

Check recent failed attempts:
```sql
SELECT email, ip_address, created_at, failure_reason
FROM auth_attempts
WHERE status = 'failed'
ORDER BY created_at DESC
LIMIT 20;
```

Check rate limited IPs:
```sql
SELECT ip_address, COUNT(*) as attempt_count
FROM auth_attempts
WHERE created_at > NOW() - INTERVAL '1 hour'
  AND status = 'failed'
GROUP BY ip_address
HAVING COUNT(*) >= 10
ORDER BY attempt_count DESC;
```

## Implementation Details

### Client-Side (secureAuth.ts)

```typescript
import { secureSignIn, isRateLimitError, formatRetryAfter } from '@/utils/secureAuth';

// In your login handler
const response = await secureSignIn(email, password);

if (response.success) {
  // Set session and redirect
} else if (isRateLimitError(response)) {
  const retryTime = formatRetryAfter(response.retry_after!);
  showError(`Too many attempts. Try again in ${retryTime}`);
} else {
  showError(response.error);
}
```

### Server-Side (Edge Function)

The edge function automatically:
1. Validates input (email format, password length)
2. Checks rate limits using database function
3. Attempts authentication if not rate limited
4. Logs the attempt with outcome
5. Returns appropriate response with retry-after header

## Testing

### Test Rate Limiting

1. Attempt to log in with wrong password 11 times
2. Observe 30-second delay message on 11th attempt
3. Wait for delay and try again
4. Repeat to test progressive blocking

### Security Monitoring

1. Navigate to `/security-monitoring`
2. Select "Auth Rate Limiting" tab
3. Verify charts show your test attempts
4. Check "Top Blocked IPs" table

## Maintenance

### Automatic Cleanup

The `cleanup_old_auth_attempts` function runs automatically:
- Removes attempts older than 1 hour
- Keeps database size manageable
- Can be called manually if needed

### Manual Cleanup

```sql
SELECT cleanup_old_auth_attempts();
```

### Adjust Rate Limits

Modify thresholds in `supabase/functions/secure-auth/index.ts`:

```typescript
const RATE_LIMITS = {
  DELAY_THRESHOLD: 5,    // Start delays at 5 attempts
  SOFT_BLOCK: 10,        // 5-minute block at 10 attempts
  MEDIUM_BLOCK: 15,      // 15-minute block at 15 attempts
  HARD_BLOCK: 20         // 1-hour block at 20 attempts
};
```

## Troubleshooting

### Issue: Legitimate users getting blocked

**Solution**: Check the rate limit thresholds. Consider:
- Increasing the delay threshold
- Reducing block durations
- Implementing IP whitelisting for trusted networks

### Issue: Attacks bypassing rate limits

**Solution**: Attackers might be:
- Using distributed IPs (implement CAPTCHA)
- Using valid emails (implement account lockout after X failures)
- Trying different emails (implement IP-based global rate limit)

### Issue: Database growing too large

**Solution**: 
- Verify `cleanup_old_auth_attempts` is running
- Reduce retention period if needed
- Add database indexes for performance

## Best Practices

1. **Monitor Regularly**: Check security dashboard weekly
2. **Alert on Anomalies**: Set up alerts for unusual activity
3. **Review Logs**: Investigate repeated failures from same IP
4. **Adjust Thresholds**: Fine-tune based on your traffic patterns
5. **User Education**: Inform users about security measures
6. **Password Requirements**: Enforce strong passwords to reduce attempts

## Related Documentation

- [Authentication Rate Limiting](./AUTHENTICATION_RATE_LIMITING.md)
- [Security Monitoring Dashboard](../src/pages/SecurityMonitoring.tsx)
- [CORS Security Configuration](../supabase/functions/_shared/corsSecure.ts)
