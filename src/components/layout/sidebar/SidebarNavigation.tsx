
import React from 'react';
import { NavLink } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { type UserRole } from '@/hooks/useSecurePermissions';
import { mainMenuItems, menuGroups } from './menuData';
import { 
  SidebarMenu,
  SidebarMenuItem,
  SidebarMenuButton,
  useSidebar,
} from '@/components/ui/sidebar';
import { Badge } from '@/components/ui/badge';
import SidebarSubmenu from './SidebarSubmenu';
import { getMenuBadgeConfig } from './utils/menuBadge';

interface SidebarNavigationProps {
  openMenus?: { [key: string]: boolean };
  toggleMenu?: (menuId: string) => void;
}

const SidebarNavigation: React.FC<SidebarNavigationProps> = ({ 
  openMenus = {}, 
  toggleMenu = () => {} 
}) => {
  const { user, hasRole, isAdmin, permissionsLoading, hasMenuAccess, menuPermissionsLoaded } = useAuth();
  const { isMobile, setOpenMobile } = useSidebar();

  const handleNavClick = () => {
    if (isMobile) {
      setOpenMobile(false);
    }
  };

  if (!user) {
    return null;
  }

  // Show all items while permissions load — routes are still protected by SecureRoute
  // This prevents blank sidebar during DB timeouts

  const canAccessMenuItem = (itemId: string, roles?: UserRole[]) => {
    // Super user always has full access — never lock out
    if (hasRole('super_user')) return true;
    // DB-backed RBAC is the single source of truth when loaded
    if (menuPermissionsLoaded) {
      const dbAccess = hasMenuAccess(itemId);
      // If DB is loaded, treat missing entry as deny (DB is authoritative)
      return dbAccess === true;
    }
    // Fallback to hardcoded roles only when DB permissions are not yet loaded
    if (!roles || roles.length === 0) return true;
    return roles.some(role => hasRole(role));
  };

  const forceCheckRBAC = () => {
    // SECURITY FIX: Removed email allowlist backdoor
    return isAdmin();
  };

  const filteredMainMenuItems = mainMenuItems.map(item => {
    if (item.id === 'rbac') {
      return {
        ...item,
        isVisible: forceCheckRBAC()
      };
    }
    return {
      ...item,
      label: item.title,
      isVisible: canAccessMenuItem(item.id, item.roles as UserRole[])
    };
  }).filter(item => item.isVisible);

  const filteredMenuGroups = menuGroups.filter(group => canAccessMenuItem(group.id, group.roles as UserRole[]));

  return (
    <>
      {/* Menu Groups */}
      {filteredMenuGroups.map(group => (
        <SidebarSubmenu
          key={group.id}
          menuGroup={group}
          isOpen={!!openMenus[group.id]}
          toggleMenu={toggleMenu}
        />
      ))}
      
      {/* Main Menu Items */}
      <SidebarMenu>
        {filteredMainMenuItems.map(item => {
          const badgeConfig = getMenuBadgeConfig(item.roles);
          return (
            <SidebarMenuItem key={item.id}>
              <SidebarMenuButton asChild>
                <NavLink
                  to={item.path}
                  onClick={handleNavClick}
                  className={({ isActive }) => 
                    `flex items-center gap-2 p-3 text-base rounded-lg transition-all duration-200 bg-white text-gray-900 border border-gray-200 hover:bg-gray-50 hover:border-gray-300 focus:outline-none focus:ring-2 focus:ring-united-blue/20 sidebar-menu-item touch-manipulation ${
                      isActive ? 'bg-united-navy text-white border-united-navy hover:bg-united-navy-light' : ''
                    }`
                  }
                  style={{ backgroundColor: '#ffffff', color: '#000000' }}
                >
                  <item.icon className="w-5 h-5 flex-shrink-0" />
                  <span className="flex-1 min-w-0 truncate">{item.label || item.title}</span>
                  {badgeConfig && (
                    <Badge variant="secondary" className={`flex items-center gap-1 text-xs px-2 py-0.5 flex-shrink-0 ${badgeConfig.className}`}>
                      <badgeConfig.icon className={badgeConfig.iconClassName} />
                      <span className="hidden md:inline">{badgeConfig.label}</span>
                    </Badge>
                  )}
                </NavLink>
              </SidebarMenuButton>
            </SidebarMenuItem>
          );
        })}
      </SidebarMenu>
    </>
  );
};

export default SidebarNavigation;
