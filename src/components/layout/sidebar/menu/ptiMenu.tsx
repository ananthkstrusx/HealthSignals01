import { Navigation } from 'lucide-react';
import { MenuGroup } from '../types';

export const ptiMenu: MenuGroup = {
  id: 'pti',
  title: 'Trajectory Intelligence',
  icon: Navigation,
  roles: ['super_user'],
  submenus: [
    {
      id: 'pti-main',
      title: 'PhysioTrace™',
      label: 'PhysioTrace',
      path: '/pti',
      icon: Navigation,
      roles: ['super_user'],
      badge: 'new' as const,
    },
  ],
};
