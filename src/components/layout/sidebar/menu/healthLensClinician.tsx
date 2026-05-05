import { Stethoscope } from 'lucide-react';
import { MenuGroup } from '../types';

export const healthLensClinicianMenu: MenuGroup = {
  id: 'healthlens-clinician-group',
  title: 'HealthLens (Clinician)',
  icon: Stethoscope,
  roles: ['physician', 'nurse', 'pa_admin', 'super_user'],
  submenus: [
    {
      id: 'hlc-dashboard',
      title: 'HealthLens (Clinician)',
      label: 'HealthLens (Clinician)',
      path: '/healthlens-clinician',
      icon: Stethoscope,
      roles: ['physician', 'nurse', 'pa_admin', 'super_user'],
    },
  ],
};
