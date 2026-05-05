
import { UserRole } from '@/hooks/useSecurePermissions';

// Define types for menu items
export type ItemBadgeType = 'dev' | 'research' | 'beta' | 'new';

export interface MenuItem {
  id: string;
  title: string;
  label: string;
  path: string;
  icon: React.ElementType;
  roles?: UserRole[];
  isVisible?: boolean;
  badge?: ItemBadgeType;
}

export interface SubMenuItem extends MenuItem {
  parentId: string;
}

export interface MenuGroup {
  id: string;
  title: string;
  icon: React.ElementType;
  submenus: MenuItem[];
  roles?: UserRole[];
}
