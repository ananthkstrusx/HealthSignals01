
import { supabase } from '@/integrations/supabase/client';
import { Permission, RolePermission, defaultPermissions, getDefaultRolePermissionMappings } from './permissionData';

export const fetchPermissions = async (): Promise<Permission[]> => {
  console.log('Fetching permissions...');
  
  const { data: existingPermissions, error: permError } = await supabase
    .from('permissions')
    .select('*')
    .order('name');
    
  if (permError) {
    console.log('Error fetching permissions (using defaults):', permError);
    return defaultPermissions;
  }
  
  if (existingPermissions && existingPermissions.length > 0) {
    console.log('Found existing permissions:', existingPermissions);
    return existingPermissions;
  }
  
  console.log('No permissions found, using defaults');
  return defaultPermissions;
};

export const fetchRolePermissions = async (): Promise<RolePermission[]> => {
  console.log('Fetching role permissions...');
  
  const { data: existingRolePerms, error: rolePermError } = await supabase
    .from('role_permissions')
    .select('role, permission')
    .order('role, permission');
    
  if (rolePermError) {
    console.log('Error fetching role permissions (using defaults):', rolePermError);
    return getDefaultRolePermissionMappings();
  }
  
  if (existingRolePerms && existingRolePerms.length > 0) {
    console.log('Found existing role permissions:', existingRolePerms);
    return existingRolePerms;
  }
  
  console.log('No role permissions found, using defaults');
  return getDefaultRolePermissionMappings();
};

export const savePermissionsToDatabase = async (
  permissions: Permission[], 
  rolePermissions: RolePermission[]
): Promise<void> => {
  console.log('Saving permissions...');
  
  // Upsert permissions
  const { error: permUpsertError } = await supabase
    .from('permissions')
    .upsert(permissions, { 
      onConflict: 'id',
      ignoreDuplicates: false 
    });
    
  if (permUpsertError) {
    throw new Error(`Permission upsert failed: ${permUpsertError.message}`);
  }
  
  // Clear existing role permissions
  const { error: deleteError } = await supabase
    .from('role_permissions')
    .delete()
    .neq('id', '00000000-0000-0000-0000-000000000000');
  
  if (deleteError) {
    console.warn('Error clearing role permissions:', deleteError);
  }
  
  // Insert new role permissions in batches using upsert
  if (rolePermissions.length > 0) {
    const batchSize = 10;
    for (let i = 0; i < rolePermissions.length; i += batchSize) {
      const batch = rolePermissions.slice(i, i + batchSize);
      
      const { error: insertError } = await supabase
        .from('role_permissions')
        .upsert(batch, { 
          onConflict: 'role,permission',
          ignoreDuplicates: true 
        });
        
      if (insertError) {
        throw new Error(`Role permission insert failed: ${insertError.message}`);
      }
    }
  }
  
  console.log('Permissions saved successfully');
};
