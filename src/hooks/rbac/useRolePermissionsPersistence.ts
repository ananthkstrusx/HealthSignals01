
import { useState, useEffect } from 'react';
import { useToast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';
import { UserRole } from '@/types/user';
import { logActivity } from '@/services/activityService';
import { 
  Permission, 
  RolePermission, 
  defaultPermissions, 
  getDefaultRolePermissionMappings,
  availableRoles 
} from './permissionData';

export const useRolePermissionsPersistence = () => {
  const { toast } = useToast();
  const [permissions, setPermissions] = useState<Permission[]>([]);
  const [rolePermissions, setRolePermissions] = useState<RolePermission[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [initialized, setInitialized] = useState(false);

  // Create a mapping of permission names to IDs for consistency
  const createPermissionMapping = (perms: Permission[]) => {
    const nameToId = new Map<string, string>();
    const idToName = new Map<string, string>();
    
    perms.forEach(p => {
      nameToId.set(p.name, p.id);
      idToName.set(p.id, p.name);
    });
    
    return { nameToId, idToName };
  };

  // Initialize permissions and role permissions
  const initializePermissions = async () => {
    setLoading(true);
    try {
      console.log('Initializing role permissions from database...');
      
      // Fetch permissions with better error handling
      const { data: existingPermissions, error: permError } = await supabase
        .from('permissions')
        .select('*')
        .order('name');
        
      if (permError) {
        console.warn('Error fetching permissions, using defaults:', permError);
        setPermissions(defaultPermissions);
        setRolePermissions(getDefaultRolePermissionMappings());
        setInitialized(false);
        return;
      }
      
      // Use existing permissions or defaults
      const currentPermissions = existingPermissions && existingPermissions.length > 0 
        ? existingPermissions 
        : defaultPermissions;
      
      setPermissions(currentPermissions);
      console.log('Loaded permissions:', currentPermissions);
      
      // Create mapping for permission validation
      const { nameToId } = createPermissionMapping(currentPermissions);
      
      // Fetch role permissions
      const { data: existingRolePerms, error: rolePermError } = await supabase
        .from('role_permissions')
        .select('role, permission')
        .order('role, permission');
        
      if (rolePermError) {
        console.warn('Error fetching role permissions, using defaults:', rolePermError);
        setRolePermissions(getDefaultRolePermissionMappings());
        setInitialized(false);
        return;
      }
      
      if (existingRolePerms && existingRolePerms.length > 0) {
        // Validate that all permission IDs exist in current permissions
        const validRolePermissions = existingRolePerms.filter(rp => {
          const permissionExists = currentPermissions.some(p => p.id === rp.permission);
          if (!permissionExists) {
            console.warn(`Invalid permission ID found: ${rp.permission}`);
          }
          return permissionExists;
        });
        
        setRolePermissions(validRolePermissions);
        setInitialized(true);
        console.log('Loaded existing role permissions:', validRolePermissions);
      } else {
        console.log('No role permissions found, using defaults...');
        setRolePermissions(getDefaultRolePermissionMappings());
        setInitialized(false);
      }
      
    } catch (error) {
      console.error('Error in permission initialization:', error);
      setPermissions(defaultPermissions);
      setRolePermissions(getDefaultRolePermissionMappings());
      setInitialized(false);
      toast({
        title: 'Warning',
        description: 'Using default permissions. Database connection may be unavailable.',
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  };

  // Check if a role has a specific permission
  const hasPermission = (role: string, permissionId: string): boolean => {
    return rolePermissions.some(rp => rp.role === role && rp.permission === permissionId);
  };
  
  // Toggle permission for a role
  const togglePermission = (role: string, permissionId: string) => {
    console.log(`Toggling permission ${permissionId} for role ${role}`);
    
    // Validate that the permission exists
    const permissionExists = permissions.some(p => p.id === permissionId);
    if (!permissionExists) {
      console.error(`Invalid permission ID: ${permissionId}`);
      toast({
        title: 'Error',
        description: 'Invalid permission selected',
        variant: 'destructive'
      });
      return;
    }
    
    setRolePermissions(currentPerms => {
      const exists = currentPerms.some(rp => rp.role === role && rp.permission === permissionId);
      
      if (exists) {
        return currentPerms.filter(rp => !(rp.role === role && rp.permission === permissionId));
      } else {
        return [...currentPerms, { role, permission: permissionId }];
      }
    });
  };
  
  // Save permissions to database with improved error handling
  const savePermissions = async () => {
    setSaving(true);
    try {
      console.log('Saving permissions to database...');
      console.log('Permissions to save:', permissions);
      console.log('Role permissions to save:', rolePermissions);
      
      // First, ensure all permissions exist in the database
      if (permissions.length > 0) {
        console.log('Upserting permissions...');
        const { error: permError } = await supabase
          .from('permissions')
          .upsert(permissions, { 
            onConflict: 'id',
            ignoreDuplicates: false 
          });
          
        if (permError) {
          console.error('Error upserting permissions:', permError);
          throw new Error(`Failed to save permissions: ${permError.message}`);
        }
        console.log('Permissions upserted successfully');
      }
      
      // Validate all role permissions have valid permission IDs
      const validPermissionIds = new Set(permissions.map(p => p.id));
      const validRolePermissions = rolePermissions.filter(rp => {
        const isValid = validPermissionIds.has(rp.permission);
        if (!isValid) {
          console.warn(`Filtering out invalid permission ID: ${rp.permission}`);
        }
        return isValid;
      });
      
      console.log('Valid role permissions to save:', validRolePermissions);
      
      // Clear existing role permissions
      console.log('Clearing existing role permissions...');
      const { error: deleteError } = await supabase
        .from('role_permissions')
        .delete()
        .neq('id', '00000000-0000-0000-0000-000000000000');
      
      if (deleteError) {
        console.warn('Error clearing role permissions:', deleteError);
        // Continue anyway as this might be expected
      }
      
      // Insert new role permissions in smaller batches
      if (validRolePermissions.length > 0) {
        const batchSize = 5; // Smaller batch size for better reliability
        let successCount = 0;
        
        for (let i = 0; i < validRolePermissions.length; i += batchSize) {
          const batch = validRolePermissions.slice(i, i + batchSize);
          console.log(`Saving batch ${Math.floor(i / batchSize) + 1}:`, batch);
          
          const { error: insertError } = await supabase
            .from('role_permissions')
            .insert(batch);
            
          if (insertError) {
            console.error('Error inserting role permissions batch:', insertError);
            throw new Error(`Failed to save role permissions: ${insertError.message}`);
          } else {
            successCount += batch.length;
            console.log(`Successfully saved batch with ${batch.length} permissions`);
          }
        }
        
        console.log(`Successfully saved ${successCount} of ${validRolePermissions.length} role permissions`);
        
        toast({
          title: 'Success',
          description: `Role permissions saved successfully (${successCount} permissions)`,
        });
        
        // Update state to match what was actually saved
        setRolePermissions(validRolePermissions);
        setInitialized(true);
      } else {
        toast({
          title: 'Success',
          description: 'Role permissions cleared successfully',
        });
        setInitialized(true);
      }
      
    } catch (error: any) {
      console.error('Error saving permissions:', error);
      toast({
        title: 'Error',
        description: `Failed to save permissions: ${error.message || 'Unknown error'}`,
        variant: 'destructive'
      });
    } finally {
      setSaving(false);
    }
  };

  // Initialize on mount
  useEffect(() => {
    initializePermissions();
  }, []);

  return {
    permissions,
    rolePermissions,
    roles: availableRoles,
    loading,
    saving,
    initialized,
    hasPermission,
    togglePermission,
    savePermissions,
    reinitialize: () => {
      setInitialized(false);
      initializePermissions();
    }
  };
};
