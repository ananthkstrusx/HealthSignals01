
import { 
  Link as LinkIcon,
  RefreshCw,
  Watch
} from 'lucide-react';
import { MenuGroup } from '../types';

export const interoperabilityMenu: MenuGroup = {
  id: 'interoperability',
  title: 'Data Interoperability',
  icon: LinkIcon,
  roles: ['super_user'],
  submenus: [
    { 
      id: 'integrations', 
      title: 'EMR Integration', 
      label: 'EMR Integration',
      path: '/interop/integrations',
      icon: RefreshCw,
      roles: ['super_user']
    },
    { 
      id: 'sync', 
      title: 'Data Synchronization', 
      label: 'Data Synchronization',
      path: '/interop/sync',
      icon: RefreshCw,
      roles: ['super_user']
    },
    { 
      id: 'wearables', 
      title: 'Wearables & Devices', 
      label: 'Wearables & Devices',
      path: '/interop/wearables',
      icon: Watch,
      roles: ['super_user']
    }
  ]
};
