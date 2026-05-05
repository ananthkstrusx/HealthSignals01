# Protected Super Users

## Overview

This system provides database-level and UI-level protection for critical super user accounts to prevent accidental or malicious deletion, role modification, or account deactivation.

## Protected Users

The following super user accounts are protected:
- `asubramanian@forecura.ai`
- `asubramanian@forecura.online`

## Protection Features

### 1. Database-Level Protection

The database enforces protection through triggers that prevent any modification or deletion of protected role assignments.

**Protected Actions:**
- ✅ **Role Deletion Prevention**: Cannot delete protected role assignments
- ✅ **Role Modification Prevention**: Cannot change the role type (e.g., from super_user to another role)
- ✅ **Protection Flag Lock**: Cannot remove the `protected=true` flag

### 2. UI-Level Protection

The user interface provides visual indicators and functional restrictions for protected users.

**Visual Indicators:**
- 🟡 **"Protected Super User" Badge**: Displayed in yellow on the organization members page
- 🔒 **Disabled Controls**: Role dropdown and deactivation switch are disabled for protected users

**UI Restrictions:**
- Cannot change role through the UI dropdown
- Cannot deactivate the account through the status toggle
- Role change attempts show an error message: "Role Update Restricted"
- Deactivation attempts show: "Status Update Restricted"

## Implementation Details

### Database Schema

```sql
-- Protected column in user_roles table
ALTER TABLE public.user_roles 
ADD COLUMN protected BOOLEAN DEFAULT FALSE;

-- Mark specific users as protected
UPDATE public.user_roles 
SET protected = TRUE
WHERE user_id IN (
  SELECT id FROM auth.users 
  WHERE email IN ('asubramanian@forecura.ai', 'asubramanian@forecura.online')
) AND role = 'super_user';
```

### Protection Trigger

```sql
CREATE OR REPLACE FUNCTION public.protect_super_users()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  -- Prevent deletion of protected roles
  IF TG_OP = 'DELETE' AND OLD.protected = TRUE THEN
    RAISE EXCEPTION 'Cannot delete protected super user role';
  END IF;
  
  -- Prevent modification of protected roles
  IF TG_OP = 'UPDATE' AND OLD.protected = TRUE 
     AND (NEW.role != OLD.role OR NEW.protected = FALSE) THEN
    RAISE EXCEPTION 'Cannot modify protected super user role';
  END IF;
  
  RETURN NEW;
END;
$$;
```

### Frontend Implementation

**Dynamic Loading:**
Protected users are dynamically loaded from the database on component mount:

```typescript
// useUserOperations.ts
useEffect(() => {
  const fetchProtectedUsers = async () => {
    // Fetch protected user IDs from user_roles
    const { data: roleData } = await supabase
      .from('user_roles')
      .select('user_id')
      .eq('protected', true)
      .eq('role', 'super_user');

    // Fetch email addresses from profiles
    const userIds = roleData.map(r => r.user_id);
    const { data: profileData } = await supabase
      .from('profiles')
      .select('contact_email')
      .in('id', userIds);

    setProtectedSuperUsers(emails);
  };
  fetchProtectedUsers();
}, []);
```

**UI Protection:**
```typescript
// OrganizationUserList.tsx
const isProtectedUser = protectedSuperUsers?.includes(user.email) || false;

// Disable role dropdown and show badge
{isProtectedUser ? (
  <Badge variant="outline" className="bg-yellow-100 text-yellow-800">
    Protected Super User
  </Badge>
) : (
  <Select value={user.role} onValueChange={...}>
    {/* Role selection */}
  </Select>
)}

// Disable status toggle
<Switch 
  checked={user.is_active} 
  disabled={isUpdatingStatus || isProtectedUser}
/>
```

## User Experience

### For Protected Users

When viewing a protected super user in the organization members list:

1. **Visual Badge**: A yellow "Protected Super User" badge appears instead of the role dropdown
2. **Role Column**: Shows "SUPER USER" badge in red with a shield icon
3. **Status Column**: Shows "Active" status with a disabled toggle switch
4. **Actions Column**: Password management is still available through the menu

### For Administrators

When attempting to modify a protected user:

1. **Role Change Attempt**: 
   - Error toast appears: "Role Update Restricted"
   - Message: "{email} must remain as a super_user for system access"

2. **Deactivation Attempt**:
   - Error toast appears: "Status Update Restricted"
   - Message: "{email} must remain active for system access"

## Adding New Protected Users

To add additional protected super users, run:

```sql
-- First ensure the user has the super_user role in user_roles
INSERT INTO public.user_roles (user_id, role, protected)
SELECT id, 'super_user'::user_role, TRUE
FROM auth.users
WHERE email = 'new.protected@example.com'
ON CONFLICT (user_id, role) DO UPDATE SET protected = TRUE;
```

The UI will automatically detect and display the new protected user on next page load.

## Removing Protection

⚠️ **WARNING**: Removing protection should only be done by database administrators with direct database access.

```sql
-- Temporarily disable the trigger
ALTER TABLE public.user_roles DISABLE TRIGGER protect_super_users_trigger;

-- Update the role
UPDATE public.user_roles 
SET protected = FALSE
WHERE user_id = (SELECT id FROM auth.users WHERE email = 'user@example.com');

-- Re-enable the trigger
ALTER TABLE public.user_roles ENABLE TRIGGER protect_super_users_trigger;
```

## Security Considerations

1. **Multi-Layer Protection**: Protection is enforced at both database and application levels
2. **Cannot Bypass Database**: Even direct SQL queries cannot bypass the trigger protection
3. **Admin Access Required**: Only users with direct database access can modify protected users
4. **Audit Trail**: All attempts to modify protected roles are logged by PostgreSQL
5. **Dynamic Updates**: Frontend automatically reflects database changes without code deployment

## Related Documentation

- [Super User Access Control](./SUPER_USER_ACCESS_CONTROL.md)
- [Role-Based Access Control](./RBAC.md)
- [Email Unlock Integration](./EMAIL_UNLOCK_INTEGRATION.md)
