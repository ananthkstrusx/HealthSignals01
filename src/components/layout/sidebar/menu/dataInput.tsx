
import { Headphones } from 'lucide-react';
import { MenuGroup } from '../types';

export const dataInputMenu: MenuGroup = {
  id: 'support',
  title: 'Support',
  icon: Headphones,
  roles: ['org_admin', 'physician', 'nurse', 'patient', 'super_user'],
  submenus: [
    {
      id: 'support-tickets',
      title: 'Support',
      label: 'Support',
      path: '/itsm/support',
      icon: Headphones,
      roles: ['org_admin', 'physician', 'nurse', 'patient', 'super_user']
    }
  ]
};
