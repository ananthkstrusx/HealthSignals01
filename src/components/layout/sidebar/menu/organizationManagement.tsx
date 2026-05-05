
import { Building2, Users, ClipboardList, Network, Bell, Activity, Map } from 'lucide-react';
import { MenuGroup } from '../types';

export const organizationManagementMenu: MenuGroup = {
  id: 'organization-management',
  title: 'Organization Management',
  icon: Building2,
  roles: ['org_admin', 'super_user'], // SECURITY: Restricted to org admins and super users
  submenus: [
    { 
      id: 'org-settings', 
      title: 'Organization Settings', 
      label: 'Organization Settings',
      path: '/org/settings', 
      icon: Building2 
    },
    { 
      id: 'members', 
      title: 'Members', 
      label: 'Members',
      path: '/org/members', 
      icon: Users 
    },
    { 
      id: 'audit-logs', 
      title: 'Audit Logs', 
      label: 'Audit Logs',
      path: '/org/audit-logs', 
      icon: ClipboardList 
    },
    {
      id: 'notifications-manager',
      title: 'Notifications Manager',
      label: 'Notifications Manager',
      path: '/org/notifications',
      icon: Bell
    },
    {
      id: 'multi-tenant',
      title: 'Multi-Tenant Settings', 
      label: 'Multi-Tenant Settings',
      path: '/org/multi-tenant', 
      icon: Network,
      roles: ['org_admin', 'super_user']
    }
  ]
};
