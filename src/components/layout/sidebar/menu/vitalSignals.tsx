/**
 * Vital Signals Menu Group
 * Houses AcuVital One and related modules
 */

import { Activity, HeartPulse, UserCircle, Navigation, ShieldCheck, Shield, Brain } from 'lucide-react';
import type { MenuGroup } from '../types';

export const vitalSignalsMenu: MenuGroup = {
  id: 'vital-signals',
  title: 'Health Signals',
  icon: Activity,
  roles: ['super_user'],
  submenus: [
    {
      id: 'acuvital-one',
      title: 'AcuVital One',
      label: 'AcuVital One',
      path: '/vital-signals/acuvital-one',
      icon: HeartPulse,
      roles: ['super_user'],
      badge: 'new'
    },
    {
      id: 'acurhythm',
      title: 'AcuRhythm',
      label: 'AcuRhythm',
      path: '/vital-signals/acurhythm',
      icon: HeartPulse,
      roles: ['super_user'],
      badge: 'new' as const
    },
    {
      id: 'patient-profile',
      title: 'Patient Profile',
      label: 'Patient Profile',
      path: '/vital-signals/profile',
      icon: UserCircle,
      roles: ['super_user']
    },
    {
      id: 'pti-main',
      title: 'PhysioTrace™',
      label: 'PhysioTrace™',
      path: '/pti',
      icon: Navigation,
      roles: ['super_user'],
      badge: 'new' as const
    },
    {
      id: 'cphi',
      title: 'Preventive Health Intelligence',
      label: 'CPHI',
      path: '/vital-signals/cphi',
      icon: Brain,
      roles: ['super_user'],
      badge: 'new' as const
    },
    {
      id: 'clinical-oversight',
      title: 'Clinical Oversight',
      label: 'Clinical Oversight',
      path: '/vital-signals/clinical-oversight',
      icon: ShieldCheck,
      roles: ['super_user'],
      badge: 'new' as const
    },
    {
      id: 'ai-governance',
      title: 'AI Governance',
      label: 'AI Governance',
      path: '/governance',
      icon: Shield,
      roles: ['super_user'],
      badge: 'new' as const
    },
    {
      id: 'neurocognitive-engine',
      title: 'NeuroCognitive Engine',
      label: 'NeuroCognitive Engine',
      path: '/vital-signals/neurocognitive',
      icon: Brain,
      roles: ['super_user'],
      badge: 'new' as const
    }
  ]
};
