
import React, { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { ChevronDown, ChevronUp } from 'lucide-react';
import { MenuGroup } from './types';
import { useAuth } from '@/contexts/AuthContext';
import { useMLAccess } from '@/hooks/useMLAccess';
import { useOrganizations } from '@/hooks/useOrganizations';
import { UserRole } from '@/hooks/useSecurePermissions';
import { Badge } from '@/components/ui/badge';
import { getMenuBadgeConfig, getItemBadgeConfig } from './utils/menuBadge';
import { useSidebar } from '@/components/ui/sidebar';

interface SidebarSubmenuProps {
  menuGroup: MenuGroup;
  isOpen: boolean;
  toggleMenu: (menuId: string) => void;
}

const SidebarSubmenu: React.FC<SidebarSubmenuProps> = ({ 
  menuGroup, 
  isOpen, 
  toggleMenu 
}) => {
  const location = useLocation();
  const { user, hasRole, isAdmin, hasMenuAccess, menuPermissionsLoaded } = useAuth();
  const { hasMLAccess } = useMLAccess();
  const { organizations, getUserOrganization } = useOrganizations();
  const [isAviationOrg, setIsAviationOrg] = useState(false);
  const { isMobile, setOpenMobile } = useSidebar();
  const Icon = menuGroup.icon;

  const handleSubmenuClick = () => {
    if (isMobile) {
      setOpenMobile(false);
    }
  };

  useEffect(() => {
    const checkIndustry = async () => {
      if (!user?.id) return;
      try {
        const orgId = await getUserOrganization(user.id);
        if (!orgId) return;
        const org = organizations.find((o: any) => o.id === orgId) as any;
        const industry = org?.industry || org?.Industry;
        if (typeof industry === 'string' && industry.toLowerCase() === 'aviation') {
          setIsAviationOrg(true);
        } else {
          setIsAviationOrg(false);
        }
      } catch (e) {
        setIsAviationOrg(false);
      }
    };
    checkIndustry();
  }, [user?.id, organizations]);

  const canAccessSubmenu = (submenuId: string, roles?: UserRole[]) => {
    // Super user always has full access — never lock out
    if (hasRole('super_user')) return true;
    // DB-backed RBAC permissions are the single source of truth when loaded
    const compositeId = `${menuGroup.id}::${submenuId}`;
    if (menuPermissionsLoaded) {
      const dbAccess = hasMenuAccess(compositeId);
      // If DB is loaded, treat missing entry as deny (DB is authoritative)
      return dbAccess === true;
    }
    // Fallback to hardcoded roles only when DB permissions are not yet loaded
    if (!roles || roles.length === 0) return true;
    return roles.some(role => hasRole(role));
  };

  const submenus = menuGroup.submenus.filter((submenu) => {
    // Show AI Crew Health for Aviation organizations OR super_users (in Organization Management menu only)
    if (submenu.id === 'ai-crew-health' && menuGroup.id === 'organization-management') {
      return isAviationOrg || hasRole('super_user');
    }
    // SECURITY: Always check RBAC for every submenu item (no roles-guard bypass)
    if (!canAccessSubmenu(submenu.id, submenu.roles as UserRole[])) {
      return false;
    }
    // Respect explicit isVisible flag (default to true when undefined)
    return submenu.isVisible !== false;
  });

  const badgeConfig = getMenuBadgeConfig(menuGroup.roles);

  return (
    <li key={menuGroup.id}>
      <button 
        onClick={() => toggleMenu(menuGroup.id)}
        className="flex items-center justify-between w-full p-3 rounded-lg bg-white text-gray-900 border border-gray-200 hover:bg-gray-50 hover:border-gray-300 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/20 transition-all duration-200 group text-left sidebar-menu-item"
        style={{ backgroundColor: '#ffffff', color: '#000000' }}
      >
        <div className="flex items-center gap-2 flex-1 min-w-0">
          <Icon className="w-5 h-5 text-gray-700 group-hover:text-gray-900 flex-shrink-0" />
          <span className="text-left text-sm md:text-base font-medium truncate text-gray-900">{menuGroup.title}</span>
          {badgeConfig && (
            <Badge variant="secondary" className={`ml-auto mr-2 flex items-center gap-1 text-xs px-2 py-0.5 flex-shrink-0 ${badgeConfig.className}`}>
              <badgeConfig.icon className={badgeConfig.iconClassName} />
              <span className="hidden md:inline">{badgeConfig.label}</span>
            </Badge>
          )}
        </div>
        {isOpen ? (
          <ChevronUp className="w-4 h-4 flex-shrink-0" />
        ) : (
          <ChevronDown className="w-4 h-4 flex-shrink-0" />
        )}
      </button>
      {isOpen && (
        <ul className="py-2 pl-6 space-y-2 text-left bg-transparent border-l border-gray-200 ml-4 safe-area-inset-left">
          {submenus.map((submenu) => {
            const isActive = location.pathname === submenu.path;
            const SubmenuIcon = submenu.icon;
            return (
              <li key={submenu.id} className="bg-transparent">
                <Link 
                  to={submenu.path}
                  onClick={handleSubmenuClick}
                  className={`flex items-center p-3 text-sm md:text-base rounded-lg border focus:outline-none focus-visible:ring-2 focus-visible:ring-united-blue/20 transition-all duration-200 group text-left sidebar-menu-item touch-manipulation ${isActive ? 'bg-united-navy text-white border-united-navy font-semibold shadow-sm' : 'text-gray-900 bg-white border-gray-200 hover:bg-gray-50 hover:border-gray-300'}`}
                  style={!isActive ? { backgroundColor: '#ffffff', color: '#000000' } : undefined}
                >
                  <SubmenuIcon className={`w-4 h-4 flex-shrink-0 mr-3 ${isActive ? 'text-white' : 'text-gray-700 group-hover:text-gray-900'}`} />
                  <span className={`flex-1 min-w-0 truncate text-left ${isActive ? 'text-white font-medium' : 'text-gray-900'}`}>{submenu.title}</span>
                  {submenu.badge && (() => {
                    const itemBadge = getItemBadgeConfig(submenu.badge);
                    return itemBadge ? (
                      <Badge variant="outline" className={`ml-2 flex items-center gap-1 text-[10px] px-1.5 py-0 flex-shrink-0 ${itemBadge.className}`}>
                        <itemBadge.icon className={itemBadge.iconClassName} />
                        <span>{itemBadge.label}</span>
                      </Badge>
                    ) : null;
                  })()}
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </li>
  );
};

export default SidebarSubmenu;
