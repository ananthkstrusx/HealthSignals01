
import React, { useState } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { UserRole } from '@/hooks/useSecurePermissions';
import { useTenantModules } from '@/hooks/useTenantModules';
import {
  Sidebar,
  SidebarContent,
  SidebarHeader,
  SidebarFooter as ShadcnSidebarFooter,
  SidebarMenu,
} from '@/components/ui/sidebar';
import { mainMenuItems, menuGroups } from './menuData';
import { useSidebarPersistence } from '@/hooks/useSidebarPersistence';
import SidebarMenuItem from './SidebarMenuItem';
import SidebarSubmenu from './SidebarSubmenu';
import CustomSidebarFooter from './SidebarFooter';

// AppSidebar - Main sidebar component (default export only per constraint)
const AppSidebar: React.FC = () => {
  // Consume shared permissions from AuthContext - NO separate useSecurePermissions call
  const { user, hasRole, isAdmin, permissionsLoading } = useAuth();
  const { isModuleEnabled, shouldFilterByTenant } = useTenantModules();
  const { isExpanded, toggleSidebar, isLoading } = useSidebarPersistence(true);
  const [openMenus, setOpenMenus] = useState<{ [key: string]: boolean }>({});

  const toggleMenu = (menuId: string) => {
    setOpenMenus(prev => ({
      ...prev,
      [menuId]: !prev[menuId]
    }));
  };

  if (!user) {
    return null;
  }

  if (isLoading) {
    return (
      <Sidebar>
        <SidebarHeader />
        <SidebarContent>
          {/* Skeleton loading */}
        </SidebarContent>
        <ShadcnSidebarFooter>
          <CustomSidebarFooter isExpanded={isExpanded} />
        </ShadcnSidebarFooter>
      </Sidebar>
    );
  }

  const canAccessMenuItem = (roles?: UserRole[]) => {
    if (!roles || roles.length === 0) return true;
    
    // While permissions are loading, show all menu items (fail-open for UI)
    // Routes are still protected by SecureRoute on navigation
    if (permissionsLoading) return true;
    
    // Also fail-open if DB timed out but user is a known super user
    const userEmail = user?.email?.toLowerCase()?.trim();
    if (userEmail === 'asubramanian@forecura.ai' || userEmail === 'asubramanian@trustr.ai') {
      return true;
    }
    
    return roles.some(role => {
      const normalizedRole = role === 'superuser' ? 'super_user' : role;
      return hasRole(normalizedRole as UserRole);
    });
  };

  const forceCheckRBAC = () => {
    // Show RBAC item while loading, SecureRoute guards actual access
    if (permissionsLoading) return true;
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
      isVisible: canAccessMenuItem(item.roles)
    };
  }).filter(item => item.isVisible);

  // Email-based access control for specific menu groups (with role-based fallback)
  const allowedDevEmail = 'asubramanian@forecura.ai'.toLowerCase().trim();
  const currentUserEmail = user?.email?.toLowerCase().trim();
  
  const filteredMenuGroups = menuGroups.filter(group => {
    if (group.id === 'advanced-ai-services' || group.id === 'new-ai-services') {
      return currentUserEmail === allowedDevEmail || hasRole('super_user' as UserRole);
    }
    if (!canAccessMenuItem(group.roles)) return false;
    // Tenant-scoped filtering: if tenant has module restrictions, only show enabled modules
    if (shouldFilterByTenant && !isModuleEnabled(group.id)) return false;
    return true;
  });

  // Also apply tenant filtering to main menu items
  const tenantFilteredMainMenuItems = shouldFilterByTenant
    ? filteredMainMenuItems.filter(item => isModuleEnabled(item.id))
    : filteredMainMenuItems;

  return (
    <Sidebar>
      <SidebarHeader />
      <SidebarContent>
        <div className={`space-y-1 font-medium text-left ${isExpanded ? '' : 'flex flex-col items-center'}`}>
          {isExpanded && (
            <ul className="list-none p-0 m-0">
              {filteredMenuGroups.map(group => (
                <SidebarSubmenu
                  key={group.id}
                  menuGroup={group}
                  isOpen={!!openMenus[group.id]}
                  toggleMenu={toggleMenu}
                />
              ))}
            </ul>
          )}
          <SidebarMenu>
            {tenantFilteredMainMenuItems.map(item => (
              <SidebarMenuItem key={item.id} item={item} isExpanded={isExpanded} />
            ))}
          </SidebarMenu>
        </div>
      </SidebarContent>
      <ShadcnSidebarFooter>
        <CustomSidebarFooter isExpanded={isExpanded} />
      </ShadcnSidebarFooter>
    </Sidebar>
  );
};

export default AppSidebar;
