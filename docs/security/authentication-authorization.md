# Authentication & Authorization

## Overview

The medical data platform implements a comprehensive authentication and authorization system designed to securely manage user access to sensitive healthcare information while maintaining usability and compliance with medical data regulations.

## Authentication Framework

### Multi-Factor Authentication (MFA)
```typescript
interface AuthenticationFactors {
  // Primary factors
  knowledge: 'password' | 'passphrase';
  possession: 'phone' | 'hardware_token' | 'mobile_app';
  inherence: 'biometric' | 'behavioral_pattern';
  
  // Authentication flow
  requireMFA: boolean;
  mfaMethods: string[];
  fallbackOptions: string[];
}
```

### Supported Authentication Methods

#### Primary Authentication
- **Email/Password**: Strong password policy enforcement
- **OAuth Integration**: Google, Microsoft, Apple sign-in
- **SSO Integration**: Enterprise SAML/OIDC providers
- **Magic Links**: Passwordless email authentication

#### Secondary Authentication
- **TOTP Apps**: Google Authenticator, Authy, 1Password
- **SMS Verification**: Fallback option with rate limiting
- **Hardware Tokens**: FIDO2/WebAuthn support
- **Biometric**: Platform-native biometric authentication

### Password Security Policy
```typescript
interface PasswordPolicy {
  minLength: 12;
  requireUppercase: true;
  requireLowercase: true;
  requireNumbers: true;
  requireSpecialChars: true;
  preventCommonPasswords: true;
  preventPersonalInfo: true;
  maxAge: 90; // days
  historySize: 12; // previous passwords
}
```

### Session Management
```typescript
interface SessionSecurity {
  // Session configuration
  sessionTimeout: 8; // hours for medical users
  idleTimeout: 30; // minutes of inactivity
  refreshTokenRotation: true;
  concurrentSessions: 3; // maximum per user
  
  // Security features
  deviceFingerprinting: true;
  geoLocationTracking: true;
  sessionFixationProtection: true;
  secureCookies: true;
}
```

## Authorization System

### Role-Based Access Control (RBAC)

#### User Roles Hierarchy
```typescript
enum UserRole {
  // Administrative roles
  SUPER_USER = 'super_user',
  ORG_ADMIN = 'org_admin',
  
  // Medical professionals
  MEDICAL_PROVIDER = 'medical_provider',
  NURSE = 'nurse',
  THERAPIST = 'therapist',
  
  // Patients and trial users
  PATIENT = 'patient',
  TRIAL_USER = 'trial_user',
  
  // Support roles
  SUPPORT_STAFF = 'support_staff',
  RESEARCHER = 'researcher'
}
```

#### Role Permissions Matrix
| Role | Patient Data | Admin Functions | AI Services | Reports | Settings |
|------|-------------|----------------|-------------|---------|----------|
| **Super User** | Full Access | Full Access | Full Access | Full Access | Full Access |
| **Org Admin** | With Consent | Organization | Full Access | Organization | Organization |
| **Medical Provider** | With Consent | Limited | Full Access | Patient Reports | Limited |
| **Patient** | Own Data Only | None | Limited | Own Reports | Personal |
| **Trial User** | Own Data Only | None | Trial Access | Own Reports | Personal |

### Medical Consent Framework

#### Consent Types
```typescript
interface ConsentTypes {
  // Scope definitions
  FULL_ACCESS: 'complete_medical_record';
  VITALS_ONLY: 'vital_signs_biomarkers';
  NOTES_ONLY: 'clinical_notes_assessments';
  LIMITED_TIME: 'emergency_access_24h';
  CUSTOM_SCOPE: 'patient_defined_permissions';
}
```

#### Consent Validation Process
```sql
-- Medical data access validation
CREATE OR REPLACE FUNCTION validate_medical_consent(
  patient_id UUID,
  requesting_user_id UUID
) RETURNS BOOLEAN AS $$
BEGIN
  -- Patient can always access their own data
  IF patient_id = requesting_user_id THEN
    RETURN TRUE;
  END IF;
  
  -- Check for valid medical consent
  RETURN EXISTS (
    SELECT 1 FROM patient_consents
    WHERE patient_id = validate_medical_consent.patient_id
    AND granted_to_user_id = requesting_user_id
    AND status = 'active'
    AND (valid_until IS NULL OR valid_until > now())
    AND (
      scope = 'full' OR
      scope = 'emergency' OR
      custom_scope ? 'requested_data_type'
    )
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;
```

#### Consent Management Features
- **Granular Permissions**: Page-level and feature-level access control
- **Time-Based Expiration**: Automatic consent expiration
- **Emergency Access**: Override mechanisms with full audit trails
- **Consent Withdrawal**: Immediate revocation capabilities
- **Audit Trail**: Complete consent change history

### Dynamic Authorization Engine

#### Permission Evaluation Flow
```mermaid
graph TD
    A[Access Request] --> B[User Authentication]
    B --> C[Role Verification]
    C --> D{Resource Type}
    
    D -->|Personal Data| E[Owner Check]
    D -->|Medical Data| F[Consent Validation]
    D -->|Admin Function| G[Role Permission Check]
    
    E --> H[Grant Access]
    F --> I{Valid Consent?}
    G --> J{Has Permission?}
    
    I -->|Yes| H
    I -->|No| K[Deny Access]
    J -->|Yes| H
    J -->|No| K
    
    H --> L[Log Success]
    K --> M[Log Failure]
```

#### Context-Aware Access Control
```typescript
interface AccessContext {
  // User context
  userId: string;
  userRole: UserRole;
  deviceId: string;
  locationInfo: GeoLocation;
  
  // Request context
  resourceType: string;
  resourceId: string;
  operation: 'read' | 'write' | 'delete';
  
  // Security context
  riskScore: number;
  authenticatedAt: Date;
  mfaVerified: boolean;
  
  // Medical context
  patientId?: string;
  consentRequired: boolean;
  emergencyAccess: boolean;
}
```

## Security Functions

### Server-Side Validation Functions

#### User Role Validation
```sql
-- Secure role checking function
CREATE OR REPLACE FUNCTION has_role(
  p_user_id UUID,
  p_role user_role
) RETURNS BOOLEAN AS $$
  SELECT EXISTS (
    SELECT 1 FROM user_roles 
    WHERE user_id = p_user_id AND role = p_role
  );
$$ LANGUAGE SQL STABLE SECURITY DEFINER SET search_path = public;
```

#### Administrative Access Functions
```sql
-- Admin user verification
CREATE OR REPLACE FUNCTION is_admin_or_super_user()
RETURNS BOOLEAN AS $$
BEGIN
  RETURN (
    has_role(auth.uid(), 'super_user') OR
    has_role(auth.uid(), 'org_admin')
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

-- Medical professional verification
CREATE OR REPLACE FUNCTION is_medical_professional()
RETURNS BOOLEAN AS $$
BEGIN
  RETURN (
    has_role(auth.uid(), 'medical_provider') OR
    has_role(auth.uid(), 'nurse') OR
    has_role(auth.uid(), 'therapist')
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;
```

### Client-Side Security Hooks

#### Secure Permissions Hook
```typescript
interface UseSecurePermissions {
  // User roles and permissions
  roles: UserRole[];
  hasRole: (role: UserRole) => boolean;
  isAdmin: boolean;
  isMedicalProvider: boolean;
  
  // Loading and error states
  loading: boolean;
  error: string | null;
  
  // Permission validation methods
  canAccessResource: (resourceType: string, resourceId: string) => boolean;
  canPerformAction: (action: string, context: AccessContext) => boolean;
}
```

#### Route Protection Component
```typescript
interface SecureRouteProps {
  children: React.ReactNode;
  requiredRole?: UserRole;
  requiredPermission?: string;
  consentRequired?: boolean;
  fallback?: React.ComponentType;
}

const SecureRoute: React.FC<SecureRouteProps> = ({
  children,
  requiredRole,
  requiredPermission,
  consentRequired,
  fallback: Fallback = UnauthorizedPage
}) => {
  const { hasRole, loading, error } = useSecurePermissions();
  
  if (loading) return <LoadingSpinner />;
  if (error) return <ErrorPage error={error} />;
  
  if (requiredRole && !hasRole(requiredRole)) {
    return <Fallback />;
  }
  
  return <>{children}</>;
};
```

## Access Control Patterns

### Pattern 1: User-Owned Data Access
```sql
-- Standard pattern for personal data
CREATE POLICY "users_own_data" ON user_data
FOR ALL USING (auth.uid() = user_id)
WITH CHECK (auth.uid() = user_id);
```

### Pattern 2: Medical Consent-Based Access
```sql
-- Medical data with consent validation
CREATE POLICY "medical_data_consent" ON medical_records
FOR SELECT USING (
  auth.uid() = patient_id OR
  validate_medical_consent(patient_id, auth.uid())
);
```

### Pattern 3: Role-Based Administrative Access
```sql
-- Administrative functions
CREATE POLICY "admin_access" ON admin_functions
FOR ALL USING (is_admin_or_super_user())
WITH CHECK (is_admin_or_super_user());
```

### Pattern 4: Emergency Access Override
```sql
-- Emergency access with full audit trail
CREATE POLICY "emergency_access" ON critical_patient_data
FOR SELECT USING (
  auth.uid() = patient_id OR
  validate_medical_consent(patient_id, auth.uid()) OR
  (
    is_emergency_responder() AND
    log_emergency_access(patient_id, 'critical_data_access')
  )
);
```

## Security Monitoring & Audit

### Authentication Events
```typescript
interface AuthEvents {
  // Login events
  LOGIN_SUCCESS: 'user_login_success';
  LOGIN_FAILURE: 'user_login_failure';
  MFA_CHALLENGE: 'mfa_challenge_sent';
  MFA_SUCCESS: 'mfa_verification_success';
  MFA_FAILURE: 'mfa_verification_failure';
  
  // Session events
  SESSION_CREATED: 'session_created';
  SESSION_EXPIRED: 'session_expired';
  SESSION_TERMINATED: 'session_terminated';
  
  // Security events
  SUSPICIOUS_LOGIN: 'suspicious_login_attempt';
  ACCOUNT_LOCKED: 'account_locked';
  PASSWORD_CHANGED: 'password_changed';
}
```

### Authorization Audit Trail
```sql
-- Audit log for authorization events
CREATE TABLE authorization_audit_log (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID,
  action TEXT NOT NULL,
  resource_type TEXT NOT NULL,
  resource_id TEXT,
  permission_granted BOOLEAN NOT NULL,
  context JSONB DEFAULT '{}',
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);
```

## Rate Limiting & Brute Force Protection

### Rate Limiting Configuration
```typescript
interface RateLimits {
  // Authentication attempts
  LOGIN_ATTEMPTS: { limit: 5, window: 900 }; // 5 attempts per 15 minutes
  MFA_ATTEMPTS: { limit: 3, window: 300 };   // 3 attempts per 5 minutes
  PASSWORD_RESET: { limit: 3, window: 3600 }; // 3 resets per hour
  
  // API rate limits
  API_CALLS: { limit: 1000, window: 60 };   // 1000 calls per minute
  SENSITIVE_API: { limit: 100, window: 60 }; // 100 sensitive calls per minute
}
```

### Brute Force Protection
```sql
-- Enhanced rate limiting with security events
CREATE OR REPLACE FUNCTION check_rate_limit_enhanced(
  p_key TEXT,
  p_limit INTEGER DEFAULT 100,
  p_window_seconds INTEGER DEFAULT 60,
  p_action TEXT DEFAULT 'api_call'
) RETURNS BOOLEAN AS $$
DECLARE
  current_count INTEGER;
  reset_time TIMESTAMP WITH TIME ZONE;
BEGIN
  reset_time := now() + (p_window_seconds || ' seconds')::interval;
  
  -- Update rate limit counter
  INSERT INTO rate_limits (key, count, reset_time)
  VALUES (p_key, 1, reset_time)
  ON CONFLICT (key) DO UPDATE SET
    count = CASE 
      WHEN rate_limits.reset_time < now() THEN 1
      ELSE rate_limits.count + 1
    END,
    reset_time = CASE
      WHEN rate_limits.reset_time < now() THEN reset_time
      ELSE rate_limits.reset_time
    END,
    updated_at = now()
  RETURNING count INTO current_count;
  
  -- Log rate limiting events
  IF current_count > p_limit THEN
    PERFORM log_security_event(
      'rate_limit_exceeded',
      'security_control',
      p_key,
      jsonb_build_object(
        'limit', p_limit,
        'current_count', current_count,
        'action_type', p_action
      )
    );
  END IF;
  
  RETURN current_count > p_limit;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;
```

## Security Best Practices

### Implementation Guidelines
1. **Always Validate Server-Side**: Never trust client-side authorization
2. **Use Principle of Least Privilege**: Grant minimum necessary permissions
3. **Implement Defense in Depth**: Multiple authorization layers
4. **Audit Everything**: Log all authorization decisions
5. **Regular Access Reviews**: Periodic permission audits

### Common Security Pitfalls to Avoid
- ❌ Client-side role checking without server validation
- ❌ Hardcoded credentials or permissions
- ❌ Insufficient session timeout configurations
- ❌ Missing audit trails for sensitive operations
- ❌ Over-privileged service accounts

### Security Testing Checklist
- ✅ Test role-based access controls
- ✅ Verify consent-based data access
- ✅ Validate session management
- ✅ Test rate limiting effectiveness
- ✅ Verify audit trail completeness
- ✅ Test emergency access procedures

---

*This authentication and authorization documentation is reviewed quarterly and updated to reflect the latest security measures and compliance requirements.*