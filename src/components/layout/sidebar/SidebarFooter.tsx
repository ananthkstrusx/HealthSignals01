
import React from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { LogOut } from 'lucide-react';

interface SidebarFooterProps {
  isExpanded?: boolean;
}

const SidebarFooter: React.FC<SidebarFooterProps> = ({ isExpanded = true }) => {
  const { user, logout } = useAuth(); // Changed from signOut to logout to match AuthContextType

  const handleLogout = async () => {
    await logout(); // Changed from signOut to logout
  };

  const getUserInitials = () => {
    if (!user) return 'U';
    
    const firstName = user.user_metadata?.first_name || '';
    const lastName = user.user_metadata?.last_name || '';
    
    if (firstName && lastName) {
      return `${firstName[0]}${lastName[0]}`;
    }
    
    if (firstName) {
      return firstName[0];
    }
    
    if (user.email) {
      return user.email[0].toUpperCase();
    }
    
    return 'U';
  };

  return (
    <div className={`mt-6 pt-4 border-t border-gray-200 sidebar-footer ${isExpanded ? '' : 'flex flex-col items-center'}`}>
      {isExpanded ? (
        <>
          <div className="flex items-center px-2 py-2 bg-white">
            <div className="w-8 h-8 rounded-full bg-primary text-primary-foreground flex items-center justify-center text-sm font-medium">
              {getUserInitials()}
            </div>
            <div className="ml-3 text-sm">
              <div className="font-medium truncate max-w-[180px] text-gray-900">
                {user?.user_metadata?.full_name || user?.email}
              </div>
              <div className="text-xs text-gray-600 truncate max-w-[180px]">
                {user?.email}
              </div>
            </div>
          </div>
          
          <ul className="mt-2 space-y-1">
            <li>
              <button 
                onClick={handleLogout}
                className="w-full flex items-center px-2 py-2 text-sm rounded-lg bg-white text-gray-900 hover:bg-gray-50 border border-gray-200"
              >
                <LogOut className="w-5 h-5 mr-2 text-gray-700" />
                <span className="text-gray-900">Logout</span>
              </button>
            </li>
          </ul>
        </>
      ) : (
        <>
          <div className="py-2">
            <div className="w-8 h-8 rounded-full bg-primary text-primary-foreground flex items-center justify-center text-sm font-medium">
              {getUserInitials()}
            </div>
          </div>
          
          <ul className="mt-2 space-y-2">
            <li>
              <button 
                onClick={handleLogout}
                className="w-full flex items-center justify-center p-2 text-sm rounded-lg bg-white hover:bg-gray-50 border border-gray-200"
              >
                <LogOut className="w-5 h-5 text-gray-700" />
                <span className="sr-only">Logout</span>
              </button>
            </li>
          </ul>
        </>
      )}
    </div>
  );
};

export default SidebarFooter;
