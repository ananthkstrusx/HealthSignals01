import { useCallback, useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { useSidebar } from '@/components/ui/sidebar';

/**
 * Hook for mobile-aware sidebar navigation
 * Automatically closes sidebar on mobile when navigating
 */
export const useSidebarNavigation = () => {
  const { isMobile, openMobile, setOpenMobile } = useSidebar();
  const location = useLocation();

  // Close sidebar on mobile when route changes (failsafe)
  useEffect(() => {
    if (isMobile && openMobile) {
      setOpenMobile(false);
    }
  }, [location.pathname, isMobile, setOpenMobile]);

  // Manual close function for onClick handlers
  const closeSidebarOnMobile = useCallback(() => {
    if (isMobile) {
      setOpenMobile(false);
    }
  }, [isMobile, setOpenMobile]);

  return {
    closeSidebarOnMobile,
    isMobile,
    openMobile,
  };
};
