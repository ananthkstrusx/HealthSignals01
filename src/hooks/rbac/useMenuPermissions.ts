import { useMemo, useState, useCallback, useEffect } from 'react';
import { menuGroups, mainMenuItems } from '@/components/layout/sidebar/menuData';
import type { MenuGroup, MenuItem } from '@/components/layout/sidebar/types';
import { UserRole } from '@/types/user';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';

export interface MenuPermission {
  id: string;
  name: string;
  description: string;
  category: string;
  categoryId: string;
  defaultRoles: string[];
}

export interface MenuRoleAssignment {
  role: string;
  permissionId: string;
}

/** All roles displayed in the RBAC table */
export const DISPLAY_ROLES: UserRole[] = [
  'super_user', 'org_admin', 'physician', 'nurse', 'pa_admin', 'patient', 'senior', 'family_member'
];

export const ROLE_DISPLAY_NAMES: Record<string, string> = {
  super_user: 'Super User',
  org_admin: 'Org Admin',
  physician: 'Physician',
  nurse: 'Nurse',
  pa_admin: 'PA Admin',
  patient: 'Patient',
  senior: 'Senior',
  family_member: 'Family Member',
};

/**
 * Derives RBAC permissions directly from sidebar menu definitions.
 * On mount, loads saved permissions from DB; if present, uses them instead of hardcoded defaults.
 */
export const useMenuPermissions = (currentUserRole: UserRole) => {
  const { toast } = useToast();
  const [saving, setSaving] = useState(false);
  const [dbLoaded, setDbLoaded] = useState(false);

  // Build permission list from sidebar menus
  const menuPermissions = useMemo<MenuPermission[]>(() => {
    const perms: MenuPermission[] = [];

    mainMenuItems.forEach(item => {
      perms.push({
        id: item.id,
        name: item.title,
        description: `Access to ${item.title}`,
        category: 'Main',
        categoryId: 'main',
        defaultRoles: item.roles || [],
      });
    });

    menuGroups.forEach(group => {
      // Group-level entry so admins can toggle entire menu sections
      perms.push({
        id: group.id,
        name: group.title,
        description: `Access to ${group.title} menu group`,
        category: 'Menu Groups',
        categoryId: 'menu-groups',
        defaultRoles: group.roles || [],
      });

      group.submenus.forEach(sub => {
        perms.push({
          id: `${group.id}::${sub.id}`,
          name: sub.title,
          description: `Access to ${sub.title}`,
          category: group.title,
          categoryId: group.id,
          defaultRoles: sub.roles || group.roles || [],
        });
      });
    });

    return perms;
  }, []);

  // Initialize role assignments from default roles
  const defaultAssignments = useMemo<MenuRoleAssignment[]>(() => {
    const assignments: MenuRoleAssignment[] = [];
    menuPermissions.forEach(perm => {
      perm.defaultRoles.forEach(role => {
        assignments.push({ role, permissionId: perm.id });
      });
    });
    return assignments;
  }, [menuPermissions]);

  const [roleAssignments, setRoleAssignments] = useState<MenuRoleAssignment[]>(defaultAssignments);

  // Load saved permissions from DB on mount — override defaults if present
  useEffect(() => {
    const loadFromDb = async () => {
      try {
        const { data, error } = await supabase
          .from('role_permissions')
          .select('role, permission');

        if (error) {
          console.warn('Could not load saved role_permissions, using defaults:', error.message);
          setDbLoaded(true);
          return;
        }

        if (data && data.length > 0) {
          // DB has saved permissions — use them as the source of truth
          const dbAssignments: MenuRoleAssignment[] = data.map(row => ({
            role: row.role,
            permissionId: row.permission,
          }));
          setRoleAssignments(dbAssignments);
        }
        // else: no saved data, keep hardcoded defaults
      } catch (err) {
        console.warn('Error loading role_permissions:', err);
      } finally {
        setDbLoaded(true);
      }
    };
    loadFromDb();
  }, []);

  const hasMenuPermission = useCallback(
    (role: string, permissionId: string): boolean => {
      return roleAssignments.some(a => a.role === role && a.permissionId === permissionId);
    },
    [roleAssignments]
  );

  const toggleMenuPermission = useCallback(
    (role: string, permissionId: string) => {
      setRoleAssignments(prev => {
        const exists = prev.some(a => a.role === role && a.permissionId === permissionId);
        if (exists) {
          return prev.filter(a => !(a.role === role && a.permissionId === permissionId));
        }
        return [...prev, { role, permissionId }];
      });
    },
    []
  );

  const canEditRole = useCallback(
    (targetRole: string): boolean => {
      if (currentUserRole === 'super_user' || currentUserRole === 'superuser') return true;
      if (currentUserRole === 'org_admin') return targetRole !== 'super_user';
      return false;
    },
    [currentUserRole]
  );

  const groupedPermissions = useMemo(() => {
    const groups: Record<string, { category: string; items: MenuPermission[] }> = {};
    menuPermissions.forEach(perm => {
      if (!groups[perm.categoryId]) {
        groups[perm.categoryId] = { category: perm.category, items: [] };
      }
      groups[perm.categoryId].items.push(perm);
    });
    return Object.values(groups);
  }, [menuPermissions]);

  const savePermissions = useCallback(async () => {
    setSaving(true);
    try {
      // Step 1: Ensure all menu-derived permission names exist in the `permissions` table
      // (required by the FK on role_permissions.permission → permissions.name)
      const uniquePermIds = [...new Set(menuPermissions.map(p => p.id))];
      const permRows = uniquePermIds.map(id => {
        const perm = menuPermissions.find(p => p.id === id);
        return { name: id, description: perm?.description || `Access to ${id}` };
      });

      // Upsert in batches to avoid payload limits
      const permBatchSize = 50;
      for (let i = 0; i < permRows.length; i += permBatchSize) {
        const batch = permRows.slice(i, i + permBatchSize);
        const { error: upsertErr } = await supabase
          .from('permissions')
          .upsert(batch, { onConflict: 'name', ignoreDuplicates: true });
        if (upsertErr) {
          console.error('Error upserting permissions:', upsertErr);
          throw upsertErr;
        }
      }

      // Step 2: Clear existing role_permissions
      const { error: delErr } = await supabase
        .from('role_permissions')
        .delete()
        .neq('id', '00000000-0000-0000-0000-000000000000');

      if (delErr) console.warn('Error clearing role_permissions:', delErr);

      // Step 3: Insert new role assignments
      const rows = roleAssignments.map(a => ({ role: a.role, permission: a.permissionId }));
      const batchSize = 20;
      for (let i = 0; i < rows.length; i += batchSize) {
        const batch = rows.slice(i, i + batchSize);
        const { error: insErr } = await supabase.from('role_permissions').insert(batch);
        if (insErr) {
          console.error('Error inserting batch:', insErr);
          throw insErr;
        }
      }

      toast({ title: 'Saved', description: `${rows.length} role assignments saved successfully.` });
    } catch (err: any) {
      toast({ title: 'Error', description: err.message || 'Failed to save permissions', variant: 'destructive' });
    } finally {
      setSaving(false);
    }
  }, [menuPermissions, roleAssignments, toast]);

  return {
    menuPermissions,
    groupedPermissions,
    roleAssignments,
    hasMenuPermission,
    toggleMenuPermission,
    canEditRole,
    savePermissions,
    saving,
    dbLoaded,
    displayRoles: DISPLAY_ROLES,
    roleDisplayNames: ROLE_DISPLAY_NAMES,
  };
};
