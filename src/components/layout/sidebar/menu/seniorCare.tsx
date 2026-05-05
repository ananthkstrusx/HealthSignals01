import { HeartPulse, Users, Stethoscope, Building2, Brain } from 'lucide-react';
import { MenuGroup } from '../types';

export const seniorCareMenu: MenuGroup = {
  id: 'senior-care-group',
  title: 'Senior Care',
  icon: HeartPulse,
  roles: ['senior', 'physician', 'nurse', 'pa_admin', 'family_member', 'org_admin', 'super_user'],
  submenus: [
    {
      id: 'sc-healthlens-senior',
      title: 'HealthLens (Senior)',
      label: 'HealthLens (Senior)',
      path: '/healthlens-senior',
      icon: HeartPulse,
      roles: ['senior', 'super_user'],
    },
    {
      id: 'sc-healthlens-clinician',
      title: 'HealthLens (Clinician)',
      label: 'HealthLens (Clinician)',
      path: '/healthlens-clinician',
      icon: Stethoscope,
      roles: ['physician', 'nurse', 'pa_admin', 'super_user'],
    },
    {
      id: 'sc-healthlens-family',
      title: 'HealthLens (Family)',
      label: 'HealthLens (Family)',
      path: '/healthlens-family',
      icon: Users,
      roles: ['family_member', 'super_user'],
    },
    {
      id: 'sc-healthlens-org-admin',
      title: 'HealthLens (Org Admin)',
      label: 'HealthLens (Org Admin)',
      path: '/healthlens-org-admin',
      icon: Building2,
      roles: ['org_admin', 'super_user'],
    },
    {
      id: 'sc-ai-nudging',
      title: 'AI Nudging & Behavioral',
      label: 'AI Nudging & Behavioral',
      path: '/senior-care-hub?mode=nudging',
      icon: Brain,
      roles: ['super_user'],
    },
  ],
};
