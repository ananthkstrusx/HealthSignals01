
import { Shield, ShieldCheck, UserCog, Rocket, TestTube2, Building2 } from 'lucide-react';
import { MenuGroup } from '../types';

export const controlsMenu: MenuGroup = {
  id: 'controls',
  title: 'Controls',
  icon: Shield,
  // RBAC: super_user only - no access for patient, physician, nurse
  roles: ['super_user'],
  submenus: [
    { 
      id: 'account-security', 
      title: 'Account Security', 
      label: 'Account Security',
      path: '/account-security', 
      icon: Shield,
      roles: ['super_user']
    },
    { 
      id: 'rbac', 
      title: 'Access Management', 
      label: 'Access Management',
      path: '/rbac', 
      icon: ShieldCheck,
      roles: ['super_user']
    },
    { 
      id: 'permissions-dashboard', 
      title: 'Permissions Dashboard', 
      label: 'Permissions Dashboard',
      path: '/permissions-dashboard', 
      icon: UserCog,
      roles: ['super_user']
    },
    { 
      id: 'ai-deployments', 
      title: 'AI Deployments', 
      label: 'AI Deployments',
      path: '/admin/ai-deployments', 
      icon: Rocket,
      roles: ['super_user']
    },
    { 
      id: 'qa-twin', 
      title: 'Forecura QA Twin', 
      label: 'Forecura QA Twin',
      path: '/admin/qa-twin', 
      icon: TestTube2,
      roles: ['super_user']
    },
    { 
      id: 'tenant-deployment', 
      title: 'Tenant Deployment', 
      label: 'Tenant Deployment',
      path: '/admin/tenant-deployment', 
      icon: Building2,
      roles: ['super_user']
    }
  ]
};
