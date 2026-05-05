
import { LayoutDashboard } from 'lucide-react';
import { MenuItem } from '../types';
import { monitoringMenuItem } from './monitoringMenu';

export const mainMenuItems: MenuItem[] = [
  { 
    id: 'dashboard', 
    title: 'Dashboard', 
    label: 'Dashboard',
    path: '/dashboard', 
    icon: LayoutDashboard,
    roles: ['super_user']
  },
  monitoringMenuItem,
];
