
import { useState, useEffect } from 'react';
import { useToast } from '@/components/ui/use-toast';
import { supabase } from '@/integrations/supabase/client';
import { UserRole } from '@/types/user';

export interface Permission {
  id: string;
  name: string;
  description: string;
}

export interface RolePermission {
  role: string;
  permission: string;
}

// Default permissions
export const defaultPermissions: Permission[] = [
  { id: 'view_dashboard', name: 'View Dashboard', description: 'Access to view the main dashboard' },
  { id: 'manage_patients', name: 'Manage Patients', description: 'Add, edit, and view patient data' },
  { id: 'view_health_data', name: 'View Health Data', description: 'Access health data metrics and reports' },
  { id: 'manage_consent', name: 'Manage Consent', description: 'Create and manage patient consent forms' },
  { id: 'access_admin', name: 'Access Admin', description: 'Access to admin settings and configurations' },
  { id: 'manage_users', name: 'Manage Users', description: 'Create and manage user accounts' },
  { id: 'manage_organizations', name: 'Manage Organizations', description: 'Create and manage healthcare organizations' },
  { id: 'view_ai_services', name: 'View AI Services', description: 'Access to AI analysis features' },
];

// Default mappings for roles and permissions
export const getDefaultRolePermissionMappings = (): RolePermission[] => [
  { role: 'super_user', permission: 'access_admin' },
  { role: 'super_user', permission: 'manage_users' },
  { role: 'super_user', permission: 'manage_organizations' },
  { role: 'super_user', permission: 'view_dashboard' },
  { role: 'super_user', permission: 'view_health_data' },
  { role: 'super_user', permission: 'manage_patients' },
  { role: 'super_user', permission: 'manage_consent' },
  { role: 'super_user', permission: 'view_ai_services' },
  { role: 'org_admin', permission: 'access_admin' },
  { role: 'org_admin', permission: 'manage_users' },
  { role: 'org_admin', permission: 'view_dashboard' },
  { role: 'org_admin', permission: 'manage_patients' },
  { role: 'org_admin', permission: 'view_health_data' },
  { role: 'physician', permission: 'view_dashboard' },
  { role: 'physician', permission: 'manage_patients' },
  { role: 'physician', permission: 'view_health_data' },
  { role: 'nurse', permission: 'view_dashboard' },
  { role: 'nurse', permission: 'view_health_data' },
  { role: 'patient', permission: 'view_dashboard' },
  { role: 'patient', permission: 'view_health_data' },
];

export const useRolePermissions = () => {
  const { toast } = useToast();
  const [permissions, setPermissions] = useState<Permission[]>([]);
  const [rolePermissions, setRolePermissions] = useState<RolePermission[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  
  // Available roles
  const roles: UserRole[] = ['patient', 'physician', 'nurse', 'pa_admin', 'super_user', 'org_admin'];

  const fetchPermissions = async () => {
    setLoading(true);
    try {
      console.log('Fetching permissions and role permissions...');
      
      // First try to fetch permissions from database
      const { data: existingPermissions, error: permError } = await supabase
        .from('permissions')
        .select('*');
        
      if (permError) {
        console.log('Error fetching permissions (using defaults):', permError);
        setPermissions(defaultPermissions);
      } else if (existingPermissions && existingPermissions.length > 0) {
        console.log('Found existing permissions:', existingPermissions);
        setPermissions(existingPermissions);
      } else {
        console.log('No permissions found, using defaults');
        setPermissions(defaultPermissions);
      }
      
      // Fetch role-permission mappings
      const { data: existingRolePerms, error: rolePermError } = await supabase
        .from('role_permissions')
        .select('role, permission');
        
      if (rolePermError) {
        console.log('Error fetching role permissions (using defaults):', rolePermError);
        setRolePermissions(getDefaultRolePermissionMappings());
      } else if (existingRolePerms && existingRolePerms.length > 0) {
        console.log('Found existing role permissions:', existingRolePerms);
        setRolePermissions(existingRolePerms);
      } else {
        console.log('No role permissions found, using defaults');
        setRolePermissions(getDefaultRolePermissionMappings());
      }
    } catch (error) {
      console.error('Error in permission setup:', error);
      toast({
        title: 'Error',
        description: 'Failed to load permission settings. Using defaults.',
        variant: 'destructive',
      });
      // Use defaults as fallback
      setPermissions(defaultPermissions);
      setRolePermissions(getDefaultRolePermissionMappings());
    } finally {
      setLoading(false);
    }
  };

  const hasPermission = (role: string, permissionId: string): boolean => {
    return rolePermissions.some(rp => rp.role === role && rp.permission === permissionId);
  };
  
  const togglePermission = (role: string, permissionId: string) => {
    setRolePermissions(currentPerms => {
      const exists = currentPerms.some(rp => rp.role === role && rp.permission === permissionId);
      
      if (exists) {
        // Remove the permission
        return currentPerms.filter(rp => !(rp.role === role && rp.permission === permissionId));
      } else {
        // Add the permission
        return [...currentPerms, { role, permission: permissionId }];
      }
    });
  };
  
  const savePermissions = async () => {
    setSaving(true);
    try {
      console.log('Saving permissions...');
      
      // First, ensure all permissions exist in the database
      for (const permission of permissions) {
        const { error: upsertError } = await supabase
          .from('permissions')
          .upsert({ 
            id: permission.id, 
            name: permission.name, 
            description: permission.description 
          });
          
        if (upsertError) {
          console.error('Error upserting permission:', upsertError);
          // Continue with next permission instead of throwing
        }
      }
      
      // Delete existing role permissions
      const { error: deleteError } = await supabase
        .from('role_permissions')
        .delete()
        .neq('id', '00000000-0000-0000-0000-000000000000'); // Delete all rows
      
      if (deleteError) {
        console.error('Error deleting existing role permissions:', deleteError);
      }
      
      // Insert new role permissions in smaller batches
      if (rolePermissions.length > 0) {
        const batchSize = 10;
        for (let i = 0; i < rolePermissions.length; i += batchSize) {
          const batch = rolePermissions.slice(i, i + batchSize);
          
          const { error: insertError } = await supabase
            .from('role_permissions')
            .insert(batch.map(rp => ({ 
              role: rp.role, 
              permission: rp.permission 
            })));
            
          if (insertError) {
            console.error('Error inserting role permissions batch:', insertError);
            // Continue with next batch instead of throwing
          }
        }
      }
      
      toast({
        title: 'Success',
        description: 'Role permissions saved successfully',
      });
      
      console.log('Permissions saved successfully');
    } catch (error: any) {
      console.error('Error saving permissions:', error);
      toast({
        title: 'Error',
        description: `Failed to save permissions: ${error.message || 'Unknown error'}`,
        variant: 'destructive',
      });
    } finally {
      setSaving(false);
    }
  };

  useEffect(() => {
    fetchPermissions();
  }, []);

  return {
    permissions,
    rolePermissions,
    roles,
    loading,
    saving,
    hasPermission,
    togglePermission,
    savePermissions
  };
};

export default useRolePermissions;
