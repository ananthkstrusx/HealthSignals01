# Authentication Rate Limiting

## Overview

This application implements comprehensive authentication rate limiting to prevent brute force attacks and credential stuffing. The system provides progressive rate limiting that balances security with user experience.

## Features

### Progressive Rate Limiting

- **5 failed attempts**: 30-second delay applied
- **10 failed attempts**: 15-minute lockout
- **20 failed attempts from same IP**: 15-minute IP-based lockout

### Tracking Mechanisms

1. **Email-based tracking**: Prevents targeted attacks on specific accounts
2. **IP-based tracking**: Prevents distributed brute force attacks
3. **Combined approach**: Maximum security without false positives

## Architecture

### Database Layer

#### `auth_attempts` Table
Tracks all authentication attempts with:
- Email address
- IP address
- Attempt type (login, signup, password_reset)
- Status (success, failed, rate_limited)
- Failure reason
- User agent
- Metadata (JSON)
- Timestamp

#### Database Functions

**`check_auth_rate_limit(p_email, p_ip_address)`**
- Checks failed attempts in last 15 minutes
- Returns blocking status and retry-after duration
- Implements progressive rate limiting rules

**`log_auth_attempt(...)`**
- Logs authentication attempt to database
- Automatically creates security audit entries for failures
- Returns attempt ID for tracking

**`cleanup_old_auth_attempts()`**
- Removes attempts older than 30 days
- Maintains data retention compliance
- Can be scheduled as a periodic job

### Edge Function

**`secure-auth`** (`supabase/functions/secure-auth/`)
- Public endpoint (no JWT required)
- Validates input and email format
- Checks rate limits BEFORE attempting authentication
- Logs all attempts with IP and user agent
- Returns appropriate HTTP status codes:
  - `200`: Success
  - `401`: Invalid credentials
  - `429`: Rate limited (includes Retry-After header)
  - `400`: Invalid input
  - `503`: Service unavailable

### Client Utilities

**`src/utils/secureAuth.ts`**

Provides type-safe wrappers:

```typescript
import { secureSignIn, secureSignUp, formatRetryAfter } from '@/utils/secureAuth';

// Sign in with rate limiting
const result = await secureSignIn(email, password);

if (result.success) {
  console.log('Authenticated:', result.user);
} else if (result.code === 'RATE_LIMITED') {
  const retryTime = formatRetryAfter(result.retry_after || 0);
  alert(`Too many attempts. Please try again in ${retryTime}`);
} else {
  alert(result.error);
}

// Sign up with rate limiting
const signupResult = await secureSignUp(email, password);
```

## Usage

### Option 1: Using Secure Auth Utilities (Recommended)

```typescript
import { secureSignIn, isRateLimitError } from '@/utils/secureAuth';

const handleLogin = async (email: string, password: string) => {
  const result = await secureSignIn(email, password);
  
  if (result.success) {
    // Handle successful authentication
    console.log('User authenticated:', result.user);
  } else if (isRateLimitError(result)) {
    // Handle rate limiting
    toast({
      title: 'Too many attempts',
      description: `Please wait ${formatRetryAfter(result.retry_after!)} before trying again`,
      variant: 'destructive'
    });
  } else {
    // Handle other errors
    toast({
      title: 'Authentication failed',
      description: result.error,
      variant: 'destructive'
    });
  }
};
```

### Option 2: Direct Supabase Auth (Legacy)

Standard Supabase authentication still works but doesn't include rate limiting:

```typescript
const { data, error } = await supabase.auth.signInWithPassword({
  email,
  password
});
```

⚠️ **Security Note**: Direct Supabase auth bypasses rate limiting. Use secure auth utilities for production applications.

## Monitoring

### View Authentication Attempts

Admins can query authentication attempts:

```sql
-- Recent failed attempts
SELECT 
  email,
  ip_address,
  attempt_type,
  status,
  failure_reason,
  created_at
FROM auth_attempts
WHERE status = 'failed'
  AND created_at > now() - interval '1 hour'
ORDER BY created_at DESC;

-- Rate limited attempts
SELECT 
  email,
  ip_address,
  COUNT(*) as blocked_attempts
FROM auth_attempts
WHERE status = 'rate_limited'
  AND created_at > now() - interval '24 hours'
GROUP BY email, ip_address
ORDER BY blocked_attempts DESC;

-- Top attacking IPs
SELECT 
  ip_address,
  COUNT(*) as failed_attempts,
  COUNT(DISTINCT email) as targeted_emails
FROM auth_attempts
WHERE status = 'failed'
  AND created_at > now() - interval '24 hours'
GROUP BY ip_address
HAVING COUNT(*) > 10
ORDER BY failed_attempts DESC;
```

### Security Audit Integration

All failed and rate-limited attempts are automatically logged to `security_audit_log` table for comprehensive security monitoring.

## Configuration

### Rate Limit Thresholds

Current settings (can be modified in database function):

```sql
-- In check_auth_rate_limit function
IF email_attempts >= 10 THEN
  -- Hard block for 15 minutes
ELSIF ip_attempts >= 20 THEN
  -- IP-based block for 15 minutes  
ELSIF email_attempts >= 5 THEN
  -- Soft delay of 30 seconds
END IF;
```

### Time Windows

- **Rate limit window**: 15 minutes
- **Data retention**: 30 days (automatically cleaned)

## Security Considerations

### Protection Against

✅ **Brute force attacks**: Email-based rate limiting
✅ **Credential stuffing**: Progressive delays and lockouts
✅ **Distributed attacks**: IP-based rate limiting
✅ **Account enumeration**: Same response for valid/invalid emails

### Best Practices

1. **Always use secure auth utilities** in production
2. **Monitor auth_attempts table** for attack patterns
3. **Set up alerts** for high volumes of failed attempts
4. **Review blocked IPs** periodically
5. **Implement CAPTCHA** for repeated failures (future enhancement)

## Testing

### Test Rate Limiting

```typescript
// Test email-based rate limiting
for (let i = 0; i < 6; i++) {
  const result = await secureSignIn('test@example.com', 'wrong-password');
  console.log(`Attempt ${i + 1}:`, result);
}

// Expected behavior:
// Attempts 1-4: Immediate failure
// Attempt 5: 30-second delay
// Attempts 6-10: 30-second delays
// Attempt 11+: 15-minute lockout
```

## Future Enhancements

- [ ] CAPTCHA integration after 3 failed attempts
- [ ] Geolocation-based anomaly detection
- [ ] Temporary account lockout notifications via email
- [ ] Admin dashboard for real-time monitoring
- [ ] Machine learning-based attack detection
- [ ] Configurable rate limit rules per organization

## Support

For questions or issues:
1. Check logs in `auth_attempts` table
2. Review edge function logs: `supabase functions logs secure-auth`
3. Check security audit logs for detailed error information

## API Reference

### `secureSignIn(email, password)`

**Returns**: `Promise<SecureAuthResponse>`

```typescript
interface SecureAuthResponse {
  session: any;        // Supabase session object (if successful)
  user: any;          // User object (if successful)
  success: boolean;   // True if authentication succeeded
  error?: string;     // Error message (if failed)
  code?: string;      // Error code (RATE_LIMITED, AUTH_ERROR, etc.)
  retry_after?: number; // Seconds to wait before retry (if rate limited)
}
```

### `secureSignUp(email, password)`

Same interface as `secureSignIn()` but for user registration.

### `formatRetryAfter(seconds)`

**Parameters**: `seconds: number`
**Returns**: `string` - Human-readable duration (e.g., "5 minutes")

### `isRateLimitError(response)`

**Parameters**: `response: SecureAuthResponse`
**Returns**: `boolean` - True if response indicates rate limiting

## Change Log

### v1.0.0 (2025-11-06)
- Initial implementation
- Progressive rate limiting (5/10 attempts)
- Email and IP-based tracking
- Secure auth edge function
- Client utilities
- Security audit integration
- Comprehensive logging
