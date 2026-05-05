# Security Architecture

## Overview

The Forecura platform implements defense-in-depth security aligned with HIPAA, PDPA (Malaysia), and healthcare industry best practices. This document covers authentication, authorization, data protection, and compliance controls.

---

## Security Principles

1. **Zero Trust**: Verify every request, never trust by default
2. **Least Privilege**: Minimum necessary access for each role
3. **Defense in Depth**: Multiple layers of security controls
4. **PHI Protection**: Special handling for Protected Health Information
5. **Audit Everything**: Comprehensive logging for compliance

---

## Authentication Architecture

### Authentication Methods

| Method | Use Case | Security Level |
|--------|----------|----------------|
| Email/Password | Primary login | Standard |
| Microsoft SSO | Enterprise users | High |
| MFA (TOTP) | Admin/Provider roles | High |
| Biometric | Mobile app | High |
| Device Trust | Returning devices | Enhanced |

### Authentication Flow

```
┌─────────────┐    ┌─────────────┐    ┌─────────────┐
│   Login     │───▶│   Supabase  │───▶│   Verify    │
│   Request   │    │   GoTrue    │    │ Credentials │
└─────────────┘    └─────────────┘    └──────┬──────┘
                                              │
                                              ▼
┌─────────────┐    ┌─────────────┐    ┌─────────────┐
│   Success   │◀───│   Issue     │◀───│   MFA       │
│   Response  │    │   Tokens    │    │   Check     │
└─────────────┘    └─────────────┘    └─────────────┘
```

### MFA Implementation

```typescript
// MFA enrollment check
const requiresMFA = (role: string): boolean => {
  const mfaRequiredRoles = ['physician', 'nurse', 'pa_admin', 'org_admin', 'super_user'];
  return mfaRequiredRoles.includes(role);
};

// MFA verification
const verifyMFA = async (userId: string, code: string): Promise<boolean> => {
  const { data, error } = await supabase.auth.mfa.verify({
    factorId: factorId,
    code: code
  });
  return !error;
};
```

### Biometric Authentication (Mobile)

```typescript
// iOS Face ID / Touch ID
import { BiometricAuth } from '@aparajita/capacitor-biometric-auth';

const authenticateWithBiometrics = async (): Promise<boolean> => {
  const result = await BiometricAuth.authenticate({
    reason: 'Authenticate to access your health data',
    allowDeviceCredential: true
  });
  return result.success;
};
```

---

## Authorization Model

### Role-Based Access Control (RBAC)

| Role | Description | Access Level |
|------|-------------|--------------|
| `patient` | End user/patient | Own data only |
| `caregiver` | Family caregiver | Assigned patient data |
| `nurse` | Clinical nurse | Org patients (read) |
| `physician` | Doctor | Org patients (read/write) |
| `pa_admin` | Practice admin | Org management |
| `org_admin` | Organization admin | Full org access |
| `super_user` | Platform admin | System-wide access |

### Permission Matrix

```typescript
const ROLE_PERMISSIONS = {
  patient: {
    'profile:read': true,
    'profile:write': true,
    'vitals:read': true,
    'vitals:write': true,
    'reports:read': true,
    'admin:*': false
  },
  physician: {
    'profile:read': true,
    'profile:write': false,
    'vitals:read': true,
    'vitals:write': true,
    'reports:read': true,
    'reports:write': true,
    'patients:read': true,
    'admin:*': false
  },
  org_admin: {
    'profile:read': true,
    'profile:write': true,
    'vitals:read': true,
    'admin:org': true,
    'admin:users': true,
    'admin:*': false
  }
};
```

### Row-Level Security Implementation

```sql
-- Example: Patients can only see their own data
CREATE POLICY "patient_own_data" ON vitalfusion_results
  FOR ALL
  USING (auth.uid() = user_id);

-- Example: Physicians can see org patients
CREATE POLICY "physician_org_patients" ON vitalfusion_results
  FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM user_roles ur
      JOIN profiles p ON p.organization_id = ur.organization_id
      WHERE ur.user_id = auth.uid()
      AND ur.role_name = 'physician'
      AND p.id = vitalfusion_results.user_id
    )
  );

-- Example: Medical team access
CREATE POLICY "medical_team_access" ON health_vault_entries
  FOR SELECT
  USING (
    user_id = auth.uid()
    OR EXISTS (
      SELECT 1 FROM medical_team_members
      WHERE patient_id = user_id
      AND provider_id = auth.uid()
      AND status = 'active'
    )
  );
```

---

## Data Protection

### Encryption Standards

| Data State | Encryption | Algorithm |
|------------|------------|-----------|
| At Rest | Supabase managed | AES-256 |
| In Transit | TLS | TLS 1.3 |
| Client Storage | Native keychain | Platform-specific |
| Biometric Data | Secure Enclave | Hardware-backed |

### PHI Handling

```typescript
// Secure logging (PHI sanitization)
export const secureLog = {
  log: (message: string, data?: any) => {
    const sanitized = sanitizePHI(data);
    console.log(message, sanitized);
  },
  error: (message: string, error?: any) => {
    const sanitized = sanitizeError(error);
    console.error(message, sanitized);
  }
};

const sanitizePHI = (data: any): any => {
  if (!data) return data;
  const sensitive = ['ssn', 'dob', 'email', 'phone', 'address'];
  return Object.keys(data).reduce((acc, key) => {
    acc[key] = sensitive.includes(key.toLowerCase()) 
      ? '[REDACTED]' 
      : data[key];
    return acc;
  }, {});
};
```

### Data Classification

| Classification | Examples | Handling |
|----------------|----------|----------|
| PHI | Health records, vitals | Encrypted, audited, consent-based |
| PII | Name, email, DOB | Encrypted, access-controlled |
| Sensitive | Passwords, tokens | Never logged, secure storage |
| Internal | Config, settings | Standard protection |
| Public | Static content | No restrictions |

---

## Session Management

### Session Security

```typescript
// Session configuration
const SESSION_CONFIG = {
  accessTokenLifetime: 3600,      // 1 hour
  refreshTokenLifetime: 604800,   // 7 days
  maxSessions: 5,                 // Per user
  sessionTimeout: 1800,           // 30 min inactivity
};

// Session validation
const validateSession = async (): Promise<boolean> => {
  const { data: { session } } = await supabase.auth.getSession();
  if (!session) return false;
  
  // Check device trust
  const deviceTrusted = await checkDeviceTrust(session.user.id);
  if (!deviceTrusted) {
    await supabase.auth.signOut();
    return false;
  }
  
  return true;
};
```

### Device Trust

```typescript
// Device fingerprinting
const getDeviceFingerprint = async (): Promise<string> => {
  const components = [
    navigator.userAgent,
    navigator.language,
    screen.width,
    screen.height,
    new Date().getTimezoneOffset()
  ];
  
  const hash = await crypto.subtle.digest(
    'SHA-256',
    new TextEncoder().encode(components.join('|'))
  );
  
  return Array.from(new Uint8Array(hash))
    .map(b => b.toString(16).padStart(2, '0'))
    .join('');
};
```

---

## Security Monitoring

### Threat Detection

```sql
-- Account lockout after failed attempts
CREATE TABLE account_lockouts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email TEXT NOT NULL,
  failed_attempts_count INTEGER DEFAULT 0,
  locked_at TIMESTAMPTZ,
  is_active BOOLEAN DEFAULT false,
  ip_addresses TEXT[],
  created_at TIMESTAMPTZ DEFAULT now()
);

-- Lockout trigger
CREATE OR REPLACE FUNCTION check_failed_login()
RETURNS TRIGGER AS $$
BEGIN
  IF NEW.failed_attempts_count >= 5 THEN
    NEW.is_active := true;
    NEW.locked_at := now();
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;
```

### Security Events

| Event Type | Severity | Action |
|------------|----------|--------|
| Failed login | Info | Log |
| Account lockout | Warning | Alert admin |
| Privilege escalation | Critical | Block + alert |
| Data export | Info | Audit log |
| PHI access | Info | Audit log |

### Audit Logging

```typescript
// Comprehensive audit logging
const auditLog = async (action: string, details: AuditDetails) => {
  await supabase.from('audit_logs').insert({
    user_id: details.userId,
    action: action,
    resource_type: details.resourceType,
    resource_id: details.resourceId,
    old_values: details.oldValues,
    new_values: details.newValues,
    ip_address: details.ipAddress,
    user_agent: details.userAgent,
    created_at: new Date().toISOString()
  });
};
```

---

## Compliance Controls

### HIPAA Compliance

| Requirement | Implementation |
|-------------|----------------|
| Access Controls | RBAC + RLS |
| Audit Controls | Comprehensive logging |
| Integrity Controls | Data validation, checksums |
| Transmission Security | TLS 1.3 |
| Authentication | MFA for providers |

### PDPA Malaysia Compliance

| Principle | Implementation |
|-----------|----------------|
| General | Consent management |
| Notice & Choice | Privacy policy, opt-in |
| Disclosure | Data sharing consent |
| Security | Encryption, access control |
| Retention | Data retention policies |
| Data Integrity | Validation, audit trails |
| Access | User data export |

### Consent Management

```typescript
// Consent types
type ConsentType = 
  | 'phi_storage'
  | 'ai_analysis'
  | 'data_sharing'
  | 'marketing'
  | 'research';

// Record consent
const recordConsent = async (
  userId: string,
  consentType: ConsentType,
  granted: boolean
) => {
  await supabase.from('consent_records').insert({
    user_id: userId,
    consent_type: consentType,
    consent_given: granted,
    consent_date: new Date().toISOString(),
    ip_address: await getClientIP(),
    user_agent: navigator.userAgent
  });
};
```

---

## Security Headers

```typescript
// Recommended security headers (for deployment)
const SECURITY_HEADERS = {
  'Strict-Transport-Security': 'max-age=31536000; includeSubDomains',
  'X-Content-Type-Options': 'nosniff',
  'X-Frame-Options': 'DENY',
  'X-XSS-Protection': '1; mode=block',
  'Content-Security-Policy': "default-src 'self'; script-src 'self' 'unsafe-inline'",
  'Referrer-Policy': 'strict-origin-when-cross-origin'
};
```

---

## Incident Response

### Response Procedures

1. **Detection**: Automated monitoring + alerts
2. **Containment**: Automatic session termination
3. **Investigation**: Audit log analysis
4. **Recovery**: Password reset, key rotation
5. **Notification**: Per regulatory requirements

### Breach Notification

| Jurisdiction | Timeframe | Authority |
|--------------|-----------|-----------|
| HIPAA (US) | 60 days | HHS |
| PDPA (MY) | 72 hours | JPDP |
| GDPR (EU) | 72 hours | DPA |

---

## Security Testing

### Testing Checklist

- [ ] SQL injection testing
- [ ] XSS vulnerability scanning
- [ ] Authentication bypass testing
- [ ] RLS policy verification
- [ ] Session management testing
- [ ] API security testing
- [ ] Mobile app security testing

---

## Related Documentation

- [System Architecture](./system-architecture.md)
- [Database Schema](./database-schema.md)
- [Core Modules - Authentication](../02-core-modules/authentication-authorization.md)
- [Security Docs](../security/)
