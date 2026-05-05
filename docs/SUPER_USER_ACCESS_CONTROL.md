# Super User Access Control

## Overview
Strict role-based access control (RBAC) for sensitive administrative features, restricting access to super users only.

## Protected Pages

The following pages are restricted to **super users only**:

### 1. Organization Management (`/org/*`)
- Organization Settings (`/org/settings`)
- Members Management (`/org/members`)
- Audit Logs (`/org/audit-logs`)
- Notifications Manager (`/org/notifications`)
- AI Crew Health (`/org/crew-health`)
- AI Population Health (`/org/population-health`)
- Multi-Tenant Settings (`/org/multi-tenant`)

### 2. Data Input (`/itsm/*`)
- ITSM Support (`/itsm/support`)

### 3. Data Interoperability (`/interop/*`)
- EMR Integration (`/interop/integrations`)
- Data Synchronization (`/interop/sync`)
- Wearables & Devices (`/interop/wearables`)

### 4. Settings & Profile
- Patient Profile (`/settings/profile`)
- Regional Settings (`/settings/regional`)
- Payment Services (`/payment`)
- Payment Settings (`/payment-settings`)
- Subscriptions (`/subscriptions`)

### 5. Access Management
- RBAC Management (`/rbac`)

## Super User Accounts

The following email addresses have been granted super user access:
- `asubramanian@forecura.ai`
- `asubramanian@trustr.ai`

**Note**: `asubramanian@forecura.online` was not found in the system.

## Security Implementation

### 1. Database-Level Security

**User Roles Table** (`user_roles`):
```sql
CREATE TABLE public.user_roles (
  id uuid PRIMARY KEY,
  user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE,
  role user_role NOT NULL,
  created_at timestamptz DEFAULT now(),
  UNIQUE (user_id, role)
);
```

**Row-Level Security Policies**:
- ✅ Users can only view their own roles
- ✅ Super users can view and manage all roles
- ✅ All modifications require super user privileges

### 2. Server-Side Validation

**Security Definer Functions**:
```sql
-- Check if user has specific role
CREATE FUNCTION public.has_role(_user_id uuid, _role user_role)
RETURNS boolean;

-- Get all roles for a user
CREATE FUNCTION public.get_user_roles(_user_id uuid)
RETURNS TABLE(role user_role);
```

These functions use `SECURITY DEFINER` to bypass RLS and prevent recursive policy checks.

### 3. Frontend Protection

**Sidebar Menu Filtering**:
- Menu items are hidden from non-super users
- Uses `useSecurePermissions` hook for server-side role validation
- No client-side role storage (prevents manipulation)

**Route Protection**:
- `<SuperUserRoute>` wrapper component validates access
- Redirects unauthorized users to `/unauthorized` page
- Server-side role check prevents URL manipulation
- Loading state during validation

**Example**:
```tsx
<Route 
  path="/org/settings" 
  element={
    <AppLayout>
      <SuperUserRoute>
        <OrganizationSettings />
      </SuperUserRoute>
    </AppLayout>
  } 
/>
```

## How It Works

### Access Check Flow

```mermaid
graph TD
    A[User Navigates to Protected Page] --> B{User Authenticated?}
    B -->|No| C[Redirect to /login]
    B -->|Yes| D[Check user_roles table]
    D --> E{Has super_user role?}
    E -->|No| F[Redirect to /unauthorized]
    E -->|Yes| G[Grant Access]
```

### Role Validation Process

1. **User Login**: Session established via Supabase Auth
2. **Role Fetch**: `useSecurePermissions` queries `user_roles` table
3. **Server Validation**: RLS policies ensure only authorized queries
4. **Menu Filtering**: Sidebar shows only accessible items
5. **Route Guard**: `SuperUserRoute` validates on page load
6. **Continuous Check**: Re-validates on navigation

## Adding Super Users

### Via SQL (Recommended)

```sql
-- Add super_user role for a user
INSERT INTO public.user_roles (user_id, role)
SELECT id, 'super_user'::user_role
FROM auth.users
WHERE email = 'user@example.com'
ON CONFLICT (user_id, role) DO NOTHING;
```

### Via RBAC Management Page

1. Log in as an existing super user
2. Navigate to Access Management (`/rbac`)
3. Find the user in the list
4. Assign the `super_user` role
5. Save changes

## Removing Super Users

### Via SQL

```sql
-- Remove super_user role
DELETE FROM public.user_roles
WHERE user_id = (
  SELECT id FROM auth.users WHERE email = 'user@example.com'
)
AND role = 'super_user';
```

### Via RBAC Management Page

1. Navigate to Access Management (`/rbac`)
2. Find the user
3. Remove the `super_user` role
4. Save changes

## Security Best Practices

### ✅ DO

- **Use server-side validation**: Always validate roles on the server
- **Check on every request**: Never trust client-side state
- **Use SECURITY DEFINER**: Prevent RLS recursion issues
- **Log access attempts**: Track who accesses protected resources
- **Implement audit trails**: Record all role changes
- **Test thoroughly**: Verify access controls work as expected

### ❌ DON'T

- **Store roles in localStorage**: Can be easily manipulated
- **Use email allowlists**: Email can be spoofed or changed
- **Trust client-side checks**: Always validate server-side
- **Hardcode credentials**: Use proper role management
- **Skip route protection**: Both sidebar AND routes must be protected
- **Allow recursive RLS**: Use SECURITY DEFINER functions

## Monitoring & Auditing

### Check Current Super Users

```sql
SELECT 
  u.email,
  u.created_at as user_created,
  ur.created_at as role_granted
FROM public.user_roles ur
JOIN auth.users u ON u.id = ur.user_id
WHERE ur.role = 'super_user'
ORDER BY ur.created_at DESC;
```

### Audit Access Attempts

```sql
SELECT 
  created_at,
  user_id,
  action,
  resource_type,
  resource_id,
  details
FROM public.security_audit_log
WHERE action LIKE '%unauthorized%'
  OR details->>'attempted_role' = 'super_user'
ORDER BY created_at DESC
LIMIT 100;
```

### Monitor Role Changes

```sql
SELECT 
  created_at,
  user_id,
  action,
  details
FROM public.security_audit_log
WHERE action IN ('role_assigned', 'role_removed')
  AND details->>'role' = 'super_user'
ORDER BY created_at DESC;
```

## Troubleshooting

### User Can't Access Protected Pages

**Check 1: Role Assignment**
```sql
SELECT * FROM public.user_roles
WHERE user_id = (SELECT id FROM auth.users WHERE email = 'user@example.com');
```

**Check 2: RLS Policies**
```sql
-- Verify RLS is enabled
SELECT tablename, rowsecurity 
FROM pg_tables 
WHERE tablename = 'user_roles';
```

**Check 3: useSecurePermissions Hook**
- Check browser console for errors
- Verify `hasRole('super_user')` returns true
- Ensure user is authenticated

### Sidebar Shows Restricted Items

**Issue**: Menu filtering not working correctly

**Solution**:
1. Clear browser cache and localStorage
2. Refresh the page
3. Check `useSecurePermissions` hook is loading
4. Verify role check in sidebar logic

### Direct URL Access Works

**Issue**: Route protection not applied

**Solution**:
1. Ensure `<SuperUserRoute>` wrapper is applied
2. Check App.tsx route configuration
3. Verify user is redirected to `/unauthorized`

## Related Documentation

- [RBAC Management](./RBAC_MANAGEMENT.md)
- [Security Audit System](./SECURITY_AUDIT.md)
- [Account Lockout System](./ACCOUNT_LOCKOUT.md)

## Support

For issues with access control:
- **Database issues**: Check RLS policies and role assignments
- **Frontend issues**: Verify SuperUserRoute wrapper and useSecurePermissions
- **User management**: Use RBAC Management page
- **General support**: Contact support@forecura.ai
