import { Hospital, Users, Calendar, Heart, Activity, Building2, Settings, Video, Workflow, FileText, Brain } from 'lucide-react';
import { MenuGroup } from '../types';

export const medicalServicesMenu: MenuGroup = {
  id: 'medical-services',
  title: 'Medical Services',
  icon: Hospital,
  roles: ['super_user'],
  submenus: [
    { 
      id: 'medical-team', 
      title: 'Medical Team',
      label: 'Medical Team', 
      path: '/medical-team', 
      icon: Users,
      roles: ['super_user']
    },
    { 
      id: 'appointments', 
      title: 'Appointments',
      label: 'Appointments', 
      path: '/appointments', 
      icon: Calendar,
      roles: ['super_user']
    },
    { 
      id: 'health-data', 
      title: 'Health Data',
      label: 'Health Data', 
      path: '/health-data', 
      icon: Activity,
      roles: ['super_user']
    },
    { 
      id: 'threshold-management', 
      title: 'Threshold Management',
      label: 'Threshold Management', 
      path: '/thresholds', 
      icon: Settings,
      roles: ['super_user']
    },
    { 
      id: 'provider-dashboard', 
      title: 'Provider / Employer Dashboard',
      label: 'Provider Dashboard', 
      path: '/provider-dashboard', 
      icon: Building2,
      roles: ['super_user']
    },
    { 
      id: 'video-teleconsultation',
      title: 'Video Teleconsultation',
      label: 'Video Teleconsultation',
      path: '/services/telemedicine',
      icon: Video,
      roles: ['super_user']
    },
    { 
      id: 'forecura-teams',
      title: 'Forecura–Teams Integration',
      label: 'Forecura–Teams',
      path: '/services/forecura-teams',
      icon: Calendar,
      roles: ['super_user']
    },
    { 
      id: 'rpm-ccm',
      title: 'RPM & CCM',
      label: 'RPM & CCM',
      path: '/services/rpm-ccm',
      icon: Workflow,
      roles: ['super_user']
    },
    { 
      id: 'reports',
      title: 'Reports',
      label: 'Reports',
      path: '/medical-services/reports',
      icon: FileText,
      roles: ['super_user']
    },
    { 
      id: 'neurocognitive-engine',
      title: 'NeuroCognitive Engine',
      label: 'NeuroCognitive Engine',
      path: '/vital-signals/neurocognitive',
      icon: Brain,
      roles: ['super_user']
    }
  ]
};
