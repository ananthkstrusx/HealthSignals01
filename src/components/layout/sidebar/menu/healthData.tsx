
import { Heart, Stethoscope, Microscope, Pill, Watch, MonitorSmartphone, Users } from 'lucide-react';
import { MenuGroup } from '../types';

export const healthDataMenu: MenuGroup = {
  id: 'health-data',
  title: 'Health Dashboard',
  icon: Heart,
  roles: ['super_user'],
  submenus: [
    {
      id: 'health-dashboard', 
      title: 'Health Dashboard',
      label: 'Health Dashboard',
      path: '/health-vault',
      icon: Heart,
      roles: ['super_user']
    },
    {
      id: 'health-prescreening',
      title: 'Health Prescreening',
      label: 'Health Prescreening',
      path: '/health-data',
      icon: Stethoscope,
      roles: ['super_user']
    },
    {
      id: 'clinical-data',
      title: 'Clinical Data',
      label: 'Clinical Data',
      path: '/health-vault/clinical',
      icon: Stethoscope,
      roles: ['super_user']
    },
    {
      id: 'diagnostic-data',
      title: 'Diagnostic Data',
      label: 'Diagnostic Data',
      path: '/health-vault/diagnostic',
      icon: Microscope,
      roles: ['super_user']
    },
    {
      id: 'medications-treatments',
      title: 'Medications & Treatments',
      label: 'Medications & Treatments',
      path: '/health-vault/medication',
      icon: Pill,
      roles: ['super_user']
    },
    {
      id: 'wearables-data',
      title: 'Wearables Data',
      label: 'Wearables Data',
      path: '/health-vault/wearables-data',
      icon: Watch,
      roles: ['super_user']
    },
    {
      id: 'device-data',
      title: 'Medical Device Data',
      label: 'Medical Device Data',
      path: '/health-vault/device-data',
      icon: MonitorSmartphone,
      roles: ['super_user']
    }
  ]
};
