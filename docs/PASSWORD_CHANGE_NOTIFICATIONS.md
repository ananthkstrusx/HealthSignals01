# Password Change Notification System

## Overview
Automatic email notifications sent to users whenever their password is changed, enhancing account security and user awareness.

## How It Works

### Notification Triggers

Password change notifications are sent in **two scenarios**:

1. **Admin Password Changes**
   - When an admin changes a user's password via the admin panel
   - Handled directly by the `update_user_password` edge function
   - Includes admin context in the notification

2. **User-Initiated Password Changes**
   - When users reset their password via "Forgot Password" flow
   - Handled by the `auth-password-change-webhook` via Supabase Auth Hooks
   - Includes recovery context in the notification

## Email Content

The password change notification includes:
- ✅ **Success confirmation** with timestamp
- 📍 **Location information** (IP-based)
- 🖥️ **Device information** (user agent)
- 🌐 **IP address** of the change
- ⚠️ **Security alert** if user didn't initiate the change
- 🔗 **Quick action button** to secure account if unauthorized
- 💡 **Security best practices** and tips
- 📧 **Support contact** information

## Technical Implementation

### Edge Functions

#### 1. `send-password-change-email`
**Purpose**: Sends the actual email notification

**Location**: `supabase/functions/send-password-change-email/index.ts`

**Parameters**:
```typescript
{
  email: string;           // User's email address
  user_id: string;         // User UUID
  changed_at?: string;     // ISO timestamp
  ip_address?: string;     // IP address of change
  user_agent?: string;     // Device/browser info
}
```

**Features**:
- Beautiful HTML email template
- Mobile-responsive design
- Security tips section
- Support contact information
- Logs to security audit trail

#### 2. `update_user_password` (Updated)
**Purpose**: Admin password changes with notification

**Integration**: Automatically calls `send-password-change-email` after successful password update

**Flow**:
```
Admin Changes Password
       ↓
Verify Admin Permissions
       ↓
Update Password in Auth
       ↓
Call Email Notification Function
       ↓
Log Security Event
       ↓
Return Success
```

#### 3. `auth-password-change-webhook`
**Purpose**: Receives Supabase Auth events for user-initiated changes

**Location**: `supabase/functions/auth-password-change-webhook/index.ts`

**Integration**: Set up as Supabase Auth Hook (see Setup section)

## Setup Instructions

### 1. Email Service Configuration

Already configured with Resend:
- ✅ RESEND_API_KEY secret added
- ✅ Edge functions deployed
- ✅ Email templates ready

### 2. Auth Hook Configuration (Important!)

To enable notifications for user-initiated password changes:

1. **Go to Supabase Dashboard**:
   - Navigate to: https://supabase.com/dashboard/project/zoqyxfvwyxeufqeiltad/auth/hooks

2. **Create a new Auth Hook**:
   - Click "Create a new hook"
   - **Hook Type**: Select "User Updated"
   - **Name**: Password Change Notification
   - **Function**: Select `auth-password-change-webhook`
   - **Enable**: Toggle ON

3. **Optional: Add Webhook Secret** (Recommended for production):
   ```bash
   # Add secret in Supabase Dashboard → Settings → Functions
   AUTH_WEBHOOK_SECRET=your_random_secret_here
   ```

4. **Save and Test**:
   - Use "Forgot Password" flow to test
   - Check edge function logs for confirmation

### 3. Domain Configuration (Production)

For production email sending:

1. **Configure Custom Domain** in Resend:
   - Go to: https://resend.com/domains
   - Add your domain (e.g., `mail.forecura.ai`)
   - Add DNS records (SPF, DKIM, DMARC)
   - Verify domain

2. **Update Email "From" Address**:
   - Edit `supabase/functions/send-password-change-email/index.ts`
   - Change: `from: "Security Team <onboarding@resend.dev>"`
   - To: `from: "Security Team <security@forecura.ai>"`

## Security Features

### Email Security
- ✅ **HTML injection prevention**: All content sanitized
- ✅ **Rate limiting**: Built into Resend
- ✅ **CORS protection**: Proper headers
- ✅ **Audit logging**: All changes logged to `security_audit_log`

### User Protection
- 🔔 **Immediate notification**: Sent within seconds of password change
- 🚨 **Clear unauthorized access warning**: Prominent if user didn't initiate
- 🔒 **Quick secure account action**: One-click button to reset password
- 📚 **Security education**: Tips and best practices included

### Privacy
- ✅ No password information included
- ✅ Limited device information
- ✅ Compliant with email best practices

## Testing

### Test Admin Password Change
```typescript
// In admin panel or via API
POST /functions/v1/update_user_password
{
  "userId": "user-uuid-here",
  "password": "newPassword123!",
  "requirePasswordChange": false
}

// User should receive email within seconds
```

### Test User-Initiated Password Change
1. Go to login page
2. Click "Forgot Password"
3. Enter email address
4. Check email for reset link
5. Complete password reset
6. Check email for change notification

### Check Logs
```bash
# Email function logs
https://supabase.com/dashboard/project/zoqyxfvwyxeufqeiltad/functions/send-password-change-email/logs

# Auth webhook logs
https://supabase.com/dashboard/project/zoqyxfvwyxeufqeiltad/functions/auth-password-change-webhook/logs

# Security audit logs
SELECT * FROM security_audit_log 
WHERE action = 'password_change_notification' 
ORDER BY created_at DESC 
LIMIT 10;
```

## Monitoring

### Email Delivery
- **Resend Dashboard**: https://resend.com/emails
- **Delivery rate**: Monitor for bounces/failures
- **Open rate**: Track user engagement

### Edge Function Performance
```bash
# Check function invocations
https://supabase.com/dashboard/project/zoqyxfvwyxeufqeiltad/functions

# Review error rates
# Target: < 1% error rate
```

### Security Audit
```sql
-- Count notifications sent today
SELECT COUNT(*) as notifications_sent
FROM security_audit_log
WHERE action = 'password_change_notification'
  AND created_at >= CURRENT_DATE;

-- Failed email attempts
SELECT COUNT(*) as failed_notifications
FROM security_audit_log
WHERE action = 'password_change_notification'
  AND details->>'notification_sent' = 'false'
  AND created_at >= CURRENT_DATE;
```

## Troubleshooting

### Email Not Received

**Check 1**: Spam folder
- Password change emails may be flagged as security alerts
- Add sender to safe senders list

**Check 2**: Edge function logs
```bash
# Look for errors in logs
https://supabase.com/dashboard/project/zoqyxfvwyxeufqeiltad/functions/send-password-change-email/logs
```

**Check 3**: Resend dashboard
```bash
# Check delivery status
https://resend.com/emails
```

**Check 4**: Auth hook enabled
```bash
# Verify hook is active
https://supabase.com/dashboard/project/zoqyxfvwyxeufqeiltad/auth/hooks
```

### Common Issues

**Issue**: "Function not found" error
- **Solution**: Deploy edge functions: `supabase functions deploy`

**Issue**: Email shows wrong domain
- **Solution**: Update "from" address in function code

**Issue**: No notification for user password reset
- **Solution**: Set up Auth Hook (see Setup section)

**Issue**: Webhook secret validation fails
- **Solution**: Add `AUTH_WEBHOOK_SECRET` to Supabase secrets

## Customization

### Email Template
Edit: `supabase/functions/send-password-change-email/index.ts`

**You can customize**:
- Email styling (colors, fonts, layout)
- Security messages
- Company branding
- Support contact details
- Additional security tips

### Notification Triggers
Edit: `supabase/functions/update_user_password/index.ts`

**You can add**:
- Additional context
- Custom metadata
- User preferences check
- Notification preferences

## Best Practices

1. ✅ **Always send notifications**: Don't skip even for admin changes
2. ✅ **Include context**: Timestamp, location, device info
3. ✅ **Clear call-to-action**: Make it easy to secure account if unauthorized
4. ✅ **Monitor delivery**: Track bounce and failure rates
5. ✅ **Test regularly**: Ensure notifications work for all scenarios
6. ✅ **Keep audit logs**: Track all password changes in security audit
7. ✅ **Use verified domain**: Improves deliverability and trust
8. ✅ **Mobile-friendly**: Ensure emails render well on mobile devices

## Compliance

### GDPR & Privacy
- ✅ Notifications contain only necessary information
- ✅ No sensitive data in emails
- ✅ Clear opt-out not required (security notifications exempt)
- ✅ Audit logs maintained for compliance

### Security Standards
- ✅ Immediate notification (< 60 seconds)
- ✅ Clear unauthorized access warnings
- ✅ Actionable security guidance
- ✅ Support contact provided

## Support

**For issues with**:
- **Email delivery**: Check Resend dashboard and logs
- **Auth hooks**: Verify configuration in Supabase dashboard
- **Function errors**: Review edge function logs
- **General support**: Contact support@forecura.ai

## Related Features

- [Account Lockout System](./ACCOUNT_LOCKOUT.md)
- [Email Unlock Integration](./EMAIL_UNLOCK_INTEGRATION.md)
- [Secure Auth Integration](./SECURE_AUTH_INTEGRATION.md)
