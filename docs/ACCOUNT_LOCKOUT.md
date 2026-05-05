# Account Lockout System Documentation

## Overview

The account lockout system provides comprehensive protection against brute force attacks by temporarily disabling accounts after 10 failed login attempts within one hour. Locked accounts can be unlocked through email verification or by an administrator.

## Key Features

### Automatic Lockout
- **Trigger**: 10 failed login attempts within 1 hour
- **Duration**: Locked until manually unlocked (auto-expires after 7 days)
- **Notification**: Users receive an email with unlock instructions (when implemented)
- **Token**: 24-hour expiration on email unlock tokens

### Unlock Methods

1. **Email Verification**
   - User receives email with unique unlock link
   - Token expires after 24 hours
   - Public endpoint (no authentication required)
   - Automatic audit logging

2. **Admin Unlock**
   - Admins can unlock any account via Security Admin page
   - Requires admin privileges (super_user or org_admin)
   - All admin actions are logged
   - Real-time dashboard refresh

3. **Auto-Expire**
   - Lockouts automatically expire after 7 days
   - Cleanup function runs periodically
   - Can be manually triggered if needed

## Database Schema

### `account_lockouts` Table

```sql
CREATE TABLE account_lockouts (
  id UUID PRIMARY KEY,
  email TEXT NOT NULL,
  user_id UUID,
  locked_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  locked_reason TEXT NOT NULL,
  unlock_token TEXT UNIQUE,
  unlock_token_expires_at TIMESTAMPTZ,
  unlocked_at TIMESTAMPTZ,
  unlocked_by UUID,
  unlock_method TEXT CHECK (unlock_method IN ('admin', 'email_verification', 'auto_expire')),
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  failed_attempts_count INTEGER NOT NULL DEFAULT 0,
  last_attempt_at TIMESTAMPTZ,
  ip_addresses TEXT[],
  user_agents TEXT[],
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
```

### Key Columns

- **is_active**: Only one active lockout per email
- **unlock_token**: Unique token for email verification
- **unlock_method**: Tracks how account was unlocked
- **ip_addresses**: Array of IPs involved in failed attempts
- **user_agents**: Array of user agents for forensic analysis

## Integration Flow

### Authentication Process

```
1. User submits credentials
         ↓
2. secure-auth edge function
         ↓
3. Check account lockout status
   - If locked → Return 403 with lockout info
   - If not locked → Continue
         ↓
4. Check rate limits
   - If rate limited → Return 429
   - If OK → Continue
         ↓
5. Attempt authentication
   - Success → Return session
   - Failure → Log attempt and check count
         ↓
6. If 10+ failures in 1 hour
   - Lock account
   - Generate unlock token
   - Send unlock email
   - Return 403 with lockout message
```

### Unlock Process (Email Verification)

```
1. User clicks unlock link in email
         ↓
2. /unlock-account?token=xxx page loads
         ↓
3. Call unlock_account_by_token(token)
         ↓
4. Verify token is valid and not expired
         ↓
5. Deactivate lockout record
         ↓
6. Log unlock action
         ↓
7. Show success message
         ↓
8. Redirect to login
```

### Unlock Process (Admin)

```
1. Admin navigates to /security-admin
         ↓
2. Views AccountLockoutManagement component
         ↓
3. Clicks "Unlock" on locked account
         ↓
4. Call admin_unlock_account(email, admin_id)
         ↓
5. Verify admin privileges
         ↓
6. Deactivate lockout record
         ↓
7. Log admin action with admin ID
         ↓
8. Refresh locked accounts list
```

## Security Considerations

### Protection Against Account Enumeration

The system returns consistent error messages whether:
- Account exists but is locked
- Account doesn't exist
- Password is incorrect

This prevents attackers from discovering valid email addresses.

### Token Security

- Unlock tokens are 32-character random strings
- Tokens are single-use (lockout is deactivated on use)
- 24-hour expiration window
- Cryptographically secure generation using `gen_random_bytes()`

### Audit Trail

Every lockout-related action is logged:
- Account lockouts with reason and attempt count
- Email unlock attempts (success and failure)
- Admin unlock actions with admin ID
- Auto-expiration events

### RLS Policies

- Users can view their own lockouts
- Only admins can manually update lockouts
- System (service role) can insert lockouts
- Prevents unauthorized access to lockout data

## Admin Interface

### Location
Navigate to `/security-admin` to access the Account Lockout Management interface.

### Features

1. **View Locked Accounts**
   - List all currently locked accounts
   - See failed attempt count
   - View lock timestamp
   - Check token expiration status

2. **Search Functionality**
   - Search by email address
   - Real-time filtering
   - Case-insensitive search

3. **Unlock Accounts**
   - One-click unlock for admins
   - Immediate feedback
   - Automatic list refresh
   - Loading states during unlock

4. **Token Status**
   - Visual indicator for token validity
   - Shows expired vs valid tokens
   - Helps admins decide on action needed

## Monitoring

### Security Dashboard Integration

View lockout metrics at `/security-monitoring`:

1. **Authentication Activity Tab**
   - Failed login attempts leading to lockouts
   - Rate limit vs account lockout comparison
   - Trend analysis over time

2. **Recent Events**
   - Account locked events
   - Account unlocked events
   - Unlock method tracking

### Database Queries

**View all active lockouts:**
```sql
SELECT 
  email,
  locked_at,
  failed_attempts_count,
  unlock_token_expires_at
FROM account_lockouts
WHERE is_active = TRUE
ORDER BY locked_at DESC;
```

**Check lockout history for email:**
```sql
SELECT *
FROM account_lockouts
WHERE email = 'user@example.com'
ORDER BY locked_at DESC;
```

**View unlock statistics:**
```sql
SELECT 
  unlock_method,
  COUNT(*) as unlock_count
FROM account_lockouts
WHERE unlocked_at IS NOT NULL
GROUP BY unlock_method;
```

## Configuration

### Lockout Threshold

To change the failure threshold from 10 attempts, modify:

**secure-auth edge function** (`supabase/functions/secure-auth/index.ts`):
```typescript
const failedCount = (recentAttempts as any) || 0;

// Change this value to adjust threshold
if (failedCount >= 10) {  // ← Change this number
  // Lock account logic
}
```

**Lock account function** (database):
```sql
-- Default value in function signature
CREATE OR REPLACE FUNCTION lock_account(
  p_failed_attempts INTEGER DEFAULT 10  -- ← Change this number
)
```

### Auto-Expire Duration

To change from 7 days, modify `cleanup_expired_lockouts` function:

```sql
WHERE 
  is_active = TRUE
  AND locked_at < NOW() - INTERVAL '7 days'  -- ← Change interval
```

### Token Expiration

To change from 24 hours, modify `lock_account` function:

```sql
unlock_token_expires_at,
NOW() + INTERVAL '24 hours',  -- ← Change interval
```

## Email Integration

### Sending Unlock Emails

When an account is locked, the system generates an unlock token and URL. To send emails:

1. **Add Email Service**
   - Set up Supabase Edge Function for sending emails
   - Use Resend, SendGrid, or similar service
   - Add email template with unlock link

2. **Update secure-auth Function**
   ```typescript
   // After locking account
   if (lockoutInfo) {
     const unlockUrl = `${origin}/unlock-account?token=${lockoutInfo.unlock_token}`;
     
     // Send email via your email service
     await sendUnlockEmail(email, unlockUrl);
   }
   ```

3. **Email Template Should Include**
   - Clear explanation of lockout reason
   - Unlock link with token
   - Token expiration time (24 hours)
   - Alternative contact methods (admin support)
   - Security tips for protecting account

## Testing

### Test Account Lockout

1. Attempt to log in with wrong password 10 times
2. On 10th attempt, account should be locked
3. Subsequent attempts should return "Account Locked" error
4. Check `account_lockouts` table for new entry

### Test Email Unlock

1. Get unlock token from database:
   ```sql
   SELECT unlock_token FROM account_lockouts 
   WHERE email = 'test@example.com' 
   AND is_active = TRUE;
   ```
2. Navigate to `/unlock-account?token=<token>`
3. Verify account is unlocked
4. Attempt to log in successfully

### Test Admin Unlock

1. Log in as admin user
2. Navigate to `/security-admin`
3. Find locked account in table
4. Click "Unlock" button
5. Verify success message
6. Confirm account can log in

## Troubleshooting

### Issue: Legitimate user locked out

**Solution:**
- Admin can unlock via `/security-admin`
- Check `auth_attempts` table to verify failure count
- Consider if password reset is needed
- Investigate if account is compromised

### Issue: Unlock email not received

**Solution:**
- Check email service logs
- Verify unlock token in database
- Provide admin unlock as backup
- Check email spam folder

### Issue: Token expired

**Solution:**
- Admin manual unlock
- Generate new token (requires new lockout)
- Consider extending token expiration time

### Issue: Account keeps getting locked

**Solution:**
- Investigate IP addresses in lockout record
- Check for compromised credentials
- Force password reset
- Enable MFA for the account

## Security Best Practices

1. **Monitor Lockout Patterns**
   - High lockout rates may indicate attack
   - Review IP addresses for distributed attacks
   - Set up alerts for unusual lockout patterns

2. **Educate Users**
   - Inform about lockout policy
   - Encourage strong passwords
   - Provide clear unlock instructions
   - Offer support contact information

3. **Regular Audits**
   - Review unlock methods used
   - Investigate frequent lockouts
   - Check for automated attack patterns
   - Verify admin unlock justifications

4. **Incident Response**
   - Document lockout incidents
   - Investigate multiple lockouts from same IP
   - Consider additional security measures (MFA, IP blocks)
   - Review access logs for compromised accounts

## API Reference

### Database Functions

#### `check_account_lockout(p_email TEXT)`
Returns lockout status for an email address.

**Returns:**
```typescript
{
  is_locked: boolean;
  locked_at: timestamp;
  locked_reason: string;
  failed_attempts: number;
  unlock_token: string;
}
```

#### `lock_account(p_email, p_user_id, p_ip_address, p_user_agent, p_failed_attempts)`
Locks an account and generates unlock token.

**Returns:** UUID of lockout record

#### `unlock_account_by_token(p_unlock_token TEXT)`
Unlocks account using email verification token.

**Returns:** boolean (success/failure)

#### `admin_unlock_account(p_email TEXT, p_admin_user_id UUID)`
Unlocks account via admin action.

**Returns:** boolean (success/failure)

#### `cleanup_expired_lockouts()`
Cleans up lockouts older than 7 days.

**Returns:** integer (number of expired lockouts)

## Related Documentation

- [Secure Auth Integration](./SECURE_AUTH_INTEGRATION.md)
- [Authentication Rate Limiting](./AUTHENTICATION_RATE_LIMITING.md)
- [Security Monitoring Dashboard](../src/pages/SecurityMonitoring.tsx)
