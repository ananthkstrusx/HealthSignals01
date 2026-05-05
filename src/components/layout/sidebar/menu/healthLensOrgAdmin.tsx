
import { Building2 } from 'lucide-react';
import { MenuGroup } from '../types';

export const healthLensOrgAdminMenu: MenuGroup = {
  id: 'healthlens-org-admin',
  title: 'HealthLens (Org Admin)',
  icon: Building2,
  roles: ['org_admin', 'super_user'],
  submenus: [
    {
      id: 'healthlens-org-admin-dashboard',
      title: 'Org Admin Dashboard',
      label: 'Org Admin Dashboard',
      path: '/healthlens-org-admin',
      icon: Building2,
      roles: ['org_admin', 'super_user']
    }
  ]
};
