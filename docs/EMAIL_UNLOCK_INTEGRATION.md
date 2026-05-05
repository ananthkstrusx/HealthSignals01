# Email Unlock Integration

## Overview
Automatic email notifications are sent when accounts are locked due to failed login attempts.

## How It Works

### Account Lockout Trigger
When a user has **10 failed login attempts** within one hour:
1. The `secure-auth` edge function locks the account
2. A unique unlock token is generated
3. An email is automatically sent to the user's email address

### Email Content
The unlock email includes:
- **Security alert** notification
- Number of failed attempts
- Lockout expiration time
- **One-click unlock link** with token
- Security tips for the user
- Contact information for support

### Email Service
- **Provider**: Resend (resend.com)
- **API Key**: Stored in Supabase secrets as `RESEND_API_KEY`
- **From Address**: `Security Team <onboarding@resend.dev>`

## Technical Implementation

### Edge Function: `send-unlock-email`
Located at: `supabase/functions/send-unlock-email/index.ts`

**Purpose**: Sends formatted HTML emails with unlock instructions

**Parameters**:
- `email`: User's email address
- `unlock_token`: Unique token for account unlock
- `failed_attempts`: Number of failed login attempts
- `locked_until`: ISO timestamp when lockout expires

**Features**:
- Beautiful HTML email template
- Mobile-responsive design
- Security warnings if user didn't initiate attempts
- Support contact information
- 24-hour token expiration notice

### Integration Flow

```
Failed Login Attempt
       ↓
Check Failed Count
       ↓
10+ Failures? → Lock Account
       ↓
Generate Unlock Token
       ↓
Call send-unlock-email
       ↓
Email Sent to User
```

### Unlock Process

Users can unlock their account via:

1. **Email Link** (Recommended)
   - Click the unlock button in email
   - Redirects to `/unlock-account?token=xxx`
   - Token is validated and account is unlocked
   - User can immediately log in

2. **Admin Override**
   - Admin can manually unlock via Security Dashboard
   - Located in Security Monitoring → Account Lockouts tab

## Security Features

### Email Security
- ✅ HTML injection prevention
- ✅ Rate limiting on email sending
- ✅ Token expiration (24 hours)
- ✅ One-time use tokens
- ✅ CORS protection

### User Protection
- Clear indication if attempts weren't user-initiated
- Guidance on password reset
- 2FA recommendations
- Support contact information

## Configuration

### Required Secrets
Add these via Supabase Dashboard → Settings → Functions:

```
RESEND_API_KEY=re_xxxxxxxxxxxxx
```

### Email Template Customization
Edit: `supabase/functions/send-unlock-email/index.ts`

You can customize:
- Email branding
- HTML styling
- Security messages
- Support contact details
- Logo and colors

### Domain Configuration
For production, configure your domain in Resend:
1. Go to https://resend.com/domains
2. Add your domain
3. Add DNS records (SPF, DKIM)
4. Verify domain
5. Update `from` address in edge function

## Testing

### Development Testing
```bash
# Trigger account lockout (10 failed attempts)
# Then check email logs in Supabase Dashboard

# Edge Function Logs:
https://supabase.com/dashboard/project/zoqyxfvwyxeufqeiltad/functions/send-unlock-email/logs
```

### Email Preview
The email includes:
- Security alert header (red gradient)
- Failed attempts count
- Lockout expiration time
- Prominent unlock button
- Copy-paste link fallback
- Security tips section
- Support contact footer

## Error Handling

### Email Sending Failures
- Logged to edge function console
- **Does not prevent account lockout** (security first)
- User can still request admin unlock
- Retry mechanism built into Resend

### Common Issues

**Email not received:**
- Check spam folder
- Verify domain is configured in Resend
- Check edge function logs for errors
- Ensure RESEND_API_KEY is set correctly

**Token expired:**
- Tokens expire after 24 hours
- User must contact admin for manual unlock
- Or wait for automatic cleanup (runs daily)

## Monitoring

### Check Email Status
- **Resend Dashboard**: https://resend.com/emails
- **Edge Function Logs**: Security Monitoring → Edge Functions
- **Account Lockouts**: Security Monitoring → Account Lockouts tab

### Metrics to Track
- Email delivery rate
- Unlock success rate
- Token expiration rate
- Support ticket volume

## Best Practices

1. **Keep tokens short-lived** (24 hours is recommended)
2. **Monitor delivery rates** in Resend dashboard
3. **Test regularly** with real email addresses
4. **Update branding** to match your application
5. **Configure SPF/DKIM** for better deliverability
6. **Use verified domain** in production (not resend.dev)

## Support

For issues with:
- **Email delivery**: Check Resend dashboard and DNS settings
- **Token validation**: Check account_lockouts table
- **Account lockouts**: Use Security Monitoring dashboard
- **General support**: Contact support@forecura.ai
