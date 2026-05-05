
import { v4 as uuidv4 } from 'uuid';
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

// Generate consistent UUIDs for permissions using a seed-based approach
const generateConsistentUUID = (seed: string): string => {
  // Simple hash function to generate consistent UUIDs from strings
  let hash = 0;
  for (let i = 0; i < seed.length; i++) {
    const char = seed.charCodeAt(i);
    hash = ((hash << 5) - hash) + char;
    hash = hash & hash; // Convert to 32-bit integer
  }
  
  // Convert hash to a UUID-like format
  const hex = Math.abs(hash).toString(16).padStart(8, '0');
  return `${hex.substr(0, 8)}-${hex.substr(0, 4)}-4${hex.substr(1, 3)}-a${hex.substr(0, 3)}-${hex.padEnd(12, '0').substr(0, 12)}`;
};

// Default permissions with consistent UUIDs
export const defaultPermissions: Permission[] = [
  { id: generateConsistentUUID('view_dashboard'), name: 'View Dashboard', description: 'Access to view the main dashboard' },
  { id: generateConsistentUUID('manage_patients'), name: 'Manage Patients', description: 'Add, edit, and view patient data' },
  { id: generateConsistentUUID('view_health_data'), name: 'View Health Data', description: 'Access health data metrics and reports' },
  { id: generateConsistentUUID('manage_consent'), name: 'Manage Consent', description: 'Create and manage patient consent forms' },
  { id: generateConsistentUUID('access_admin'), name: 'Access Admin', description: 'Access to admin settings and configurations' },
  { id: generateConsistentUUID('manage_users'), name: 'Manage Users', description: 'Create and manage user accounts' },
  { id: generateConsistentUUID('manage_organizations'), name: 'Manage Organizations', description: 'Create and manage healthcare organizations' },
  { id: generateConsistentUUID('view_ai_services'), name: 'View AI Services', description: 'Access to AI analysis features' },
  { id: generateConsistentUUID('manage_thresholds'), name: 'Manage Medical Thresholds', description: 'Create and manage medical thresholds' },
  { id: generateConsistentUUID('approve_thresholds'), name: 'Approve Medical Thresholds', description: 'Approve medical thresholds created by others' }
];

// Available roles in the system
export const availableRoles: UserRole[] = ['patient', 'physician', 'nurse', 'pa_admin', 'super_user', 'org_admin', 'senior', 'family_member'];

// Helper function to get permission ID by name
const getPermissionId = (permissionName: string): string => {
  return generateConsistentUUID(permissionName);
};

// Default role-permission mappings using consistent UUIDs
export const getDefaultRolePermissionMappings = (): RolePermission[] => [
  // Super User - Full access
  { role: 'super_user', permission: getPermissionId('access_admin') },
  { role: 'super_user', permission: getPermissionId('manage_users') },
  { role: 'super_user', permission: getPermissionId('manage_organizations') },
  { role: 'super_user', permission: getPermissionId('view_dashboard') },
  { role: 'super_user', permission: getPermissionId('view_health_data') },
  { role: 'super_user', permission: getPermissionId('manage_patients') },
  { role: 'super_user', permission: getPermissionId('manage_consent') },
  { role: 'super_user', permission: getPermissionId('view_ai_services') },
  { role: 'super_user', permission: getPermissionId('manage_thresholds') },
  { role: 'super_user', permission: getPermissionId('approve_thresholds') },
  
  // Organization Admin - Administrative access within org
  { role: 'org_admin', permission: getPermissionId('access_admin') },
  { role: 'org_admin', permission: getPermissionId('manage_users') },
  { role: 'org_admin', permission: getPermissionId('view_dashboard') },
  { role: 'org_admin', permission: getPermissionId('manage_patients') },
  { role: 'org_admin', permission: getPermissionId('view_health_data') },
  { role: 'org_admin', permission: getPermissionId('manage_consent') },
  { role: 'org_admin', permission: getPermissionId('manage_thresholds') },
  { role: 'org_admin', permission: getPermissionId('approve_thresholds') },
  
  // Physician - Medical management access
  { role: 'physician', permission: getPermissionId('view_dashboard') },
  { role: 'physician', permission: getPermissionId('manage_patients') },
  { role: 'physician', permission: getPermissionId('view_health_data') },
  { role: 'physician', permission: getPermissionId('manage_consent') },
  { role: 'physician', permission: getPermissionId('view_ai_services') },
  { role: 'physician', permission: getPermissionId('manage_thresholds') },
  { role: 'physician', permission: getPermissionId('approve_thresholds') },
  
  // Nurse - Clinical access with approval workflow
  { role: 'nurse', permission: getPermissionId('view_dashboard') },
  { role: 'nurse', permission: getPermissionId('view_health_data') },
  { role: 'nurse', permission: getPermissionId('manage_patients') },
  { role: 'nurse', permission: getPermissionId('manage_thresholds') }, // Requires approval
  
  // PA Admin - Administrative assistant level
  { role: 'pa_admin', permission: getPermissionId('view_dashboard') },
  { role: 'pa_admin', permission: getPermissionId('view_health_data') },
  { role: 'pa_admin', permission: getPermissionId('manage_patients') },
  
  // Patient - Basic viewing access
  { role: 'patient', permission: getPermissionId('view_dashboard') },
  { role: 'patient', permission: getPermissionId('view_health_data') },
  
  // Senior - Similar to patient with view access
  { role: 'senior', permission: getPermissionId('view_dashboard') },
  { role: 'senior', permission: getPermissionId('view_health_data') },
  
  // Family Member - View access to monitor loved ones
  { role: 'family_member', permission: getPermissionId('view_dashboard') },
  { role: 'family_member', permission: getPermissionId('view_health_data') }
];
