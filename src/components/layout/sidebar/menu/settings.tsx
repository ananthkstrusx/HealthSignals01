
import { 
  Settings,
  UserCircle,
  Globe,
  CreditCard,
  DollarSign,
  Calendar,
  FileText
} from 'lucide-react';
import { MenuGroup } from '../types';

export const settingsMenu: MenuGroup = {
  id: 'settings',
  title: 'Settings & Profile',
  icon: Settings,
  roles: ['org_admin', 'super_user'],
  submenus: [
    { 
      id: 'profile', 
      title: 'Patient Profile', 
      label: 'Patient Profile',
      path: '/settings/profile',
      icon: UserCircle,
      roles: ['super_user']
    },
    { 
      id: 'regional_settings', 
      title: 'Regional Settings', 
      label: 'Regional Settings',
      path: '/settings/regional',
      icon: Globe,
      roles: ['super_user']
    },
    { 
      id: 'terms_conditions', 
      title: 'Terms & Conditions', 
      label: 'Terms & Conditions',
      path: '/settings/terms-conditions',
      icon: FileText,
      roles: ['super_user']
    },
    { 
      id: 'payment_integration', 
      title: 'Payment Services', 
      label: 'Payment Services',
      path: '/payment',
      icon: CreditCard,
      roles: ['super_user']
    },
    { 
      id: 'payment_settings', 
      title: 'Payment Settings', 
      label: 'Payment Settings',
      path: '/payment-settings',
      icon: DollarSign,
      roles: ['super_user']
    },
    { 
      id: 'subscriptions', 
      title: 'Subscriptions', 
      label: 'Subscriptions',
      path: '/subscriptions',
      icon: Calendar,
      roles: ['super_user']
    }
  ]
};
