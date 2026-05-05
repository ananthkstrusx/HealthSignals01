
import React from 'react';
import { NavLink } from 'react-router-dom';
import { useSidebar } from '@/components/ui/sidebar';

interface MenuItem {
  id: string;
  label: string;
  icon: React.ElementType;
  path: string;
  isVisible?: boolean;
}

interface SidebarMenuItemProps {
  item: MenuItem;
  isExpanded?: boolean;
}

const SidebarMenuItem: React.FC<SidebarMenuItemProps> = ({ item, isExpanded = true }) => {
  const Icon = item.icon;
  const { isMobile, setOpenMobile } = useSidebar();

  const handleNavClick = () => {
    if (isMobile) {
      setOpenMobile(false);
    }
  };

  if (!item.isVisible) {
    return null;
  }

  return (
    <li className="bg-white rounded-lg border border-gray-200 mb-1">
      <NavLink
        to={item.path}
        onClick={handleNavClick}
        className={({ isActive }) =>
          `flex items-center ${isExpanded ? 'p-2' : 'p-2 justify-center'} text-sm md:text-base rounded-lg transition-colors hover:bg-gray-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-united-blue/20 ${isActive ? 'bg-united-navy text-white font-semibold' : 'text-gray-900'} touch-manipulation`
        }
      >
        <Icon className="w-5 h-5" />
        {isExpanded && <span className="ml-3">{item.label}</span>}
        {!isExpanded && <span className="sr-only">{item.label}</span>}
      </NavLink>
    </li>
  );
};

export default SidebarMenuItem;
