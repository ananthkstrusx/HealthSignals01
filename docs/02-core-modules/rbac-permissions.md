# RBAC & Permissions

## Overview

The Forecura platform implements Role-Based Access Control (RBAC) to manage user permissions across the application. This system controls access to features, data, and administrative functions based on user roles.

---

## Role Hierarchy

```
                    ┌─────────────────┐
                    │   super_user    │
                    │  (Platform Admin)│
                    └────────┬────────┘
                             │
                    ┌────────▼────────┐
                    │    org_admin    │
                    │ (Org Administrator)│
                    └────────┬────────┘
                             │
              ┌──────────────┼──────────────┐
              │              │              │
     ┌────────▼────────┐ ┌───▼───┐ ┌───────▼───────┐
     │    pa_admin     │ │physician│ │    nurse     │
     │(Practice Admin) │ │        │ │              │
     └─────────────────┘ └───┬───┘ └──────────────┘
                             │
              ┌──────────────┼──────────────┐
              │              │              │
     ┌────────▼────────┐ ┌───▼───┐ ┌───────▼───────┐
     │   caregiver     │ │patient│ │   family      │
     │                 │ │       │ │               │
     └─────────────────┘ └───────┘ └───────────────┘
```

---

## Role Definitions

| Role | Description | Access Level |
|------|-------------|--------------|
| `patient` | End user receiving care | Own data only |
| `family` | Family member with delegated access | Assigned patient data (read) |
| `caregiver` | Non-clinical caregiver | Assigned patient data (read/limited write) |
| `nurse` | Clinical nurse | Organization patients (read/write clinical) |
| `physician` | Licensed doctor | Organization patients (full clinical) |
| `pa_admin` | Practice administrator | Practice management + patients |
| `org_admin` | Organization administrator | Full organization access |
| `super_user` | Platform administrator | System-wide access |

---

## Permission Matrix

### Feature Permissions

```typescript
// src/config/permissions.ts
export const ROLE_PERMISSIONS = {
  patient: {
    // Profile
    'profile:read': true,
    'profile:write': true,
    
    // Health Data
    'vitals:read': true,
    'vitals:write': true,
    'biomarkers:read': true,
    'health_vault:read': true,
    'health_vault:write': true,
    
    // AI Features
    'vitalfusion:use': true,
    'twinsphere:view': true,
    'reports:read': true,
    
    // Admin
    'admin:*': false,
    'patients:*': false
  },
  
  physician: {
    // Profile
    'profile:read': true,
    'profile:write': false,
    
    // Health Data
    'vitals:read': true,
    'vitals:write': true,
    'biomarkers:read': true,
    'health_vault:read': true,
    'health_vault:write': true,
    
    // Patient Access
    'patients:read': true,
    'patients:write': true,
    'patients:assign': true,
    
    // AI Features
    'vitalfusion:use': true,
    'vitalfusion:interpret': true,
    'twinsphere:view': true,
    'twinsphere:configure': true,
    'reports:read': true,
    'reports:write': true,
    'reports:authorize': true,
    
    // Clinical
    'diagnoses:write': true,
    'prescriptions:write': true,
    'referrals:write': true,
    
    // Admin
    'admin:*': false
  },
  
  org_admin: {
    // All physician permissions plus:
    'admin:org': true,
    'admin:users': true,
    'admin:roles': true,
    'admin:settings': true,
    'admin:billing': true,
    'admin:reports': true,
    
    // User Management
    'users:create': true,
    'users:delete': true,
    'users:roles': true
  },
  
  super_user: {
    '*': true  // Full system access
  }
};
```

---

## Implementation

### useRBAC Hook

```typescript
// src/hooks/useRBAC.ts
export const useRBAC = () => {
  const { profile } = useAuth();
  
  const hasRole = useCallback((role: string | string[]): boolean => {
    if (!profile?.role) return false;
    
    const roles = Array.isArray(role) ? role : [role];
    return roles.includes(profile.role);
  }, [profile?.role]);
  
  const hasPermission = useCallback((permission: string): boolean => {
    if (!profile?.role) return false;
    
    const rolePermissions = ROLE_PERMISSIONS[profile.role];
    if (!rolePermissions) return false;
    
    // Check for wildcard
    if (rolePermissions['*']) return true;
    
    // Check specific permission
    if (rolePermissions[permission] !== undefined) {
      return rolePermissions[permission];
    }
    
    // Check category wildcard (e.g., 'admin:*' for 'admin:users')
    const [category] = permission.split(':');
    return rolePermissions[`${category}:*`] === true;
  }, [profile?.role]);
  
  const canAccess = useCallback((resource: string, action: string): boolean => {
    return hasPermission(`${resource}:${action}`);
  }, [hasPermission]);
  
  return {
    role: profile?.role,
    hasRole,
    hasPermission,
    canAccess,
    isAdmin: hasRole(['org_admin', 'super_user']),
    isProvider: hasRole(['physician', 'nurse', 'pa_admin']),
    isPatient: hasRole(['patient'])
  };
};
```

### Usage Examples

```typescript
// In components
const { hasPermission, isProvider, canAccess } = useRBAC();

// Check single permission
if (hasPermission('reports:authorize')) {
  // Show authorize button
}

// Check resource access
if (canAccess('patients', 'write')) {
  // Allow patient data editing
}

// Check role category
if (isProvider) {
  // Show provider dashboard
}
```

---

## Route Protection

### ProtectedRoute Component

```typescript
// src/components/rbac/ProtectedRoute.tsx
interface ProtectedRouteProps {
  children: React.ReactNode;
  requiredRole?: string | string[];
  requiredPermission?: string;
  fallback?: React.ReactNode;
}

export const ProtectedRoute: React.FC<ProtectedRouteProps> = ({
  children,
  requiredRole,
  requiredPermission,
  fallback = <AccessDenied />
}) => {
  const { hasRole, hasPermission } = useRBAC();
  const { user, loading } = useAuth();
  
  if (loading) return <LoadingSpinner />;
  if (!user) return <Navigate to="/login" />;
  
  if (requiredRole && !hasRole(requiredRole)) {
    return fallback;
  }
  
  if (requiredPermission && !hasPermission(requiredPermission)) {
    return fallback;
  }
  
  return <>{children}</>;
};
```

### Route Configuration

```typescript
// src/App.tsx
<Routes>
  {/* Public routes */}
  <Route path="/login" element={<Login />} />
  
  {/* Patient routes */}
  <Route path="/dashboard" element={
    <ProtectedRoute>
      <Dashboard />
    </ProtectedRoute>
  } />
  
  {/* Provider routes */}
  <Route path="/patients" element={
    <ProtectedRoute requiredRole={['physician', 'nurse', 'pa_admin']}>
      <PatientList />
    </ProtectedRoute>
  } />
  
  {/* Admin routes */}
  <Route path="/admin/*" element={
    <ProtectedRoute requiredRole={['org_admin', 'super_user']}>
      <AdminDashboard />
    </ProtectedRoute>
  } />
</Routes>
```

---

## Conditional UI Rendering

### RBACGuard Component

```typescript
// src/components/rbac/RBACGuard.tsx
interface RBACGuardProps {
  children: React.ReactNode;
  permission?: string;
  role?: string | string[];
  fallback?: React.ReactNode;
}

export const RBACGuard: React.FC<RBACGuardProps> = ({
  children,
  permission,
  role,
  fallback = null
}) => {
  const { hasPermission, hasRole } = useRBAC();
  
  if (permission && !hasPermission(permission)) {
    return <>{fallback}</>;
  }
  
  if (role && !hasRole(role)) {
    return <>{fallback}</>;
  }
  
  return <>{children}</>;
};

// Usage
<RBACGuard permission="reports:authorize">
  <Button onClick={authorizeReport}>Authorize Report</Button>
</RBACGuard>
```

---

## Database Implementation

### User Roles Table

```sql
CREATE TABLE public.user_roles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES profiles(id) ON DELETE CASCADE,
  role_name TEXT NOT NULL,
  organization_id UUID REFERENCES organizations(id),
  granted_by UUID REFERENCES profiles(id),
  granted_at TIMESTAMPTZ DEFAULT now(),
  expires_at TIMESTAMPTZ,
  is_active BOOLEAN DEFAULT true,
  
  CONSTRAINT valid_role CHECK (role_name IN (
    'patient', 'family', 'caregiver', 'nurse', 
    'physician', 'pa_admin', 'org_admin', 'super_user'
  ))
);

-- Index for fast role lookups
CREATE INDEX idx_user_roles_user ON user_roles(user_id);
CREATE INDEX idx_user_roles_org ON user_roles(organization_id);
```

### RLS Policies

```sql
-- Users can see their own roles
CREATE POLICY "users_view_own_roles" ON user_roles
  FOR SELECT USING (auth.uid() = user_id);

-- Admins can manage roles in their org
CREATE POLICY "admins_manage_org_roles" ON user_roles
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM user_roles ur
      WHERE ur.user_id = auth.uid()
      AND ur.role_name IN ('org_admin', 'super_user')
      AND ur.organization_id = user_roles.organization_id
    )
  );
```

---

## Role Assignment

### Assign Role Function

```typescript
// src/services/rbacService.ts
export const assignRole = async (
  userId: string,
  roleName: string,
  organizationId: string
): Promise<void> => {
  const { error } = await supabase.from('user_roles').insert({
    user_id: userId,
    role_name: roleName,
    organization_id: organizationId,
    granted_by: (await supabase.auth.getUser()).data.user?.id
  });
  
  if (error) throw error;
  
  // Also update profile for quick access
  await supabase.from('profiles').update({
    role: roleName
  }).eq('id', userId);
};
```

### Revoke Role Function

```typescript
export const revokeRole = async (
  userId: string,
  roleName: string
): Promise<void> => {
  const { error } = await supabase
    .from('user_roles')
    .update({ is_active: false })
    .eq('user_id', userId)
    .eq('role_name', roleName);
  
  if (error) throw error;
};
```

---

## Organization-Scoped Roles

### Multi-Organization Support

```typescript
// User can have different roles in different organizations
interface UserOrgRole {
  userId: string;
  organizationId: string;
  role: string;
}

const getUserOrgRoles = async (userId: string): Promise<UserOrgRole[]> => {
  const { data, error } = await supabase
    .from('user_roles')
    .select('user_id, organization_id, role_name')
    .eq('user_id', userId)
    .eq('is_active', true);
  
  return data || [];
};
```

---

## Audit Trail

### Role Change Logging

```typescript
// Automatically log role changes
const logRoleChange = async (
  action: 'grant' | 'revoke',
  userId: string,
  roleName: string,
  performedBy: string
) => {
  await supabase.from('audit_logs').insert({
    action: `role_${action}`,
    resource_type: 'user_role',
    resource_id: userId,
    new_values: { role: roleName },
    user_id: performedBy
  });
};
```

---

## Components

| Component | Path | Purpose |
|-----------|------|---------|
| `ProtectedRoute` | `src/components/rbac/ProtectedRoute.tsx` | Route protection |
| `RBACGuard` | `src/components/rbac/RBACGuard.tsx` | Conditional rendering |
| `RoleSelector` | `src/components/rbac/RoleSelector.tsx` | Role assignment UI |
| `PermissionMatrix` | `src/components/rbac/PermissionMatrix.tsx` | Permission display |

---

## Related Documentation

- [Authentication & Authorization](./authentication-authorization.md)
- [Security Architecture](../01-architecture/security-architecture.md)
- [Consent Management](./consent-management.md)
