import { Eye } from 'lucide-react';
import { MenuGroup } from '../types';

export const healthLensMenu: MenuGroup = {
  id: 'healthlens-group',
  title: 'HealthLens (Patient)',
  icon: Eye,
  roles: ['patient', 'super_user'],
  submenus: [
    {
      id: 'hl-dashboard',
      title: 'HealthLens (Patient)',
      label: 'HealthLens (Patient)',
      path: '/healthlens',
      icon: Eye,
      roles: ['patient', 'super_user'],
    },
  ],
};
