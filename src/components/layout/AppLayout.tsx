
import React, { useState, useEffect } from 'react';
import { Navigate } from 'react-router-dom';
import { SidebarProvider } from '@/components/ui/sidebar';
import Sidebar from './sidebar';
import { ActivityMonitor } from './ActivityMonitor';
import { useAuth } from '@/contexts/AuthContext';
import { Toaster } from '@/components/ui/toaster';
import { UserRole } from '@/types/user';
import { UserAvatar } from './UserAvatar';
import { BrandLogo } from './BrandLogo';
import { MobileSidebarTrigger } from '@/components/mobile/MobileSidebarTrigger';
import { supabase } from '@/integrations/supabase/client';
import { MFAEnforcementModal } from '@/components/auth/MFAEnforcementModal';
import { useMobileDetection } from '@/hooks/useMobileDetection';
import { AIDisclaimerBanner } from './AIDisclaimerBanner';
import { ThemeToggle } from '@/components/ui/ThemeToggle';
import { CompactModeToggle } from '@/components/ui/auto-hide-panel';
import { useAutoHidePanelSettings } from '@/contexts/AutoHidePanelContext';
import { NotificationBell } from '@/components/notifications/NotificationBell';
import { OfflineIndicator } from './OfflineIndicator';

interface AppLayoutProps {
  requiredRoles?: UserRole[];
  children: React.ReactNode;
}

export const AppLayout: React.FC<AppLayoutProps> = ({ requiredRoles = [], children }) => {
  const { isAuthenticated, user, isAdmin, hasRole, permissionsLoading } = useAuth();
  const { compactMode } = useAutoHidePanelSettings();
  const { isNative } = useMobileDetection();
  
  const [mfaRequired, setMfaRequired] = useState(false);
  const [mfaCheckComplete, setMfaCheckComplete] = useState(false);

  useEffect(() => {
    const checkMFARequirement = async () => {
      // TEMPORARILY DISABLED: MFA enforcement bypassed for debugging
      setMfaCheckComplete(true);
      return;
    };

    if (user) {
      checkMFARequirement();
    } else {
      setMfaCheckComplete(true);
    }
  }, [user]);

  // If not authenticated, redirect to home/login
  if (!isAuthenticated || !user) {
    return <Navigate to="/" replace />;
  }

  // HARD BLOCK: If admin requires MFA, redirect to MFA setup page
  if (mfaCheckComplete && mfaRequired) {
    return <Navigate to="/mfa-required" replace />;
  }

  // Show loading while checking MFA requirement (not permissions!)
  if (!mfaCheckComplete) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
      </div>
    );
  }

  // Role-based access control - only block if permissions are loaded and access is denied
  if (requiredRoles.length > 0) {
    // While permissions are loading, render the shell (don't block)
    if (!permissionsLoading) {
      const allowedSecure = isAdmin() || requiredRoles.some((r) => hasRole(r as any));
      
      // Fallback: check user metadata
      const userRoleMeta = (user.user_metadata as any)?.role || (user.app_metadata as any)?.role;
      const normalizedRole = userRoleMeta === 'superuser' ? 'super_user' : userRoleMeta;
      const allowedFallback = normalizedRole ? requiredRoles.includes(normalizedRole as UserRole) : false;

      if (!(allowedSecure || allowedFallback)) {
        return <Navigate to="/unauthorized" replace />;
      }
    }
    // If permissions are still loading, render the page anyway (fail-open for app shell)
  }

  return (
    <>
      <SidebarProvider>
        <div className="flex h-screen bg-background w-full">
        <Sidebar />
        <div className="flex-1 flex flex-col overflow-hidden">
          {/* Enhanced Mobile Header with theme support */}
          <header className="
            bg-background border-b border-border 
            px-3 sm:px-4 md:px-6 py-3 
            flex items-center justify-between
            sticky top-0 z-40 shadow-sm 
            mobile-header
            safe-area-inset-top
            transition-colors
          " style={isNative ? { paddingTop: 'calc(env(safe-area-inset-top) + 0.75rem)' } : undefined}>
            <div className="flex items-center min-w-0 flex-1">
              {/* Enhanced Mobile Sidebar Trigger */}
              <div className="flex-shrink-0 mr-2 sm:mr-3">
                <MobileSidebarTrigger />
              </div>
              
              <div className="flex items-center min-w-0 flex-1 gap-2 sm:gap-3">
                <div className="flex-shrink-0">
                  <BrandLogo className="h-7 w-auto sm:h-8 md:h-10" alt="Forecura Logo" />
                </div>
                <div className="min-w-0 flex-1">
                  <h1 className="
                    responsive-text-lg font-semibold text-foreground 
                    truncate
                    hidden xs:block
                  ">
                    <span className="hidden sm:inline">Forecura Health Platform</span>
                    <span className="sm:hidden">Forecura</span>
                  </h1>
                </div>
              </div>
            </div>
            
            <div className="flex-shrink-0 ml-2 flex items-center gap-1 sm:gap-2">
              <CompactModeToggle className="hidden md:flex" />
              <OfflineIndicator />
              <NotificationBell />
              <ThemeToggle variant="icon" />
              <UserAvatar />
            </div>
          </header>
          
          {/* Main Content with enhanced responsive padding and text handling */}
          <main className={`
            flex-1 overflow-y-auto 
            ${compactMode ? 'p-1.5 sm:p-2 md:p-3' : 'p-3 sm:p-4 md:p-6'}
            keyboard-aware
            safe-area-inset-bottom
            transition-[padding] duration-200
          `} style={isNative ? { paddingBottom: 'calc(env(safe-area-inset-bottom) + 0.75rem)', overscrollBehaviorY: 'contain' } : undefined}>
            <div className={`responsive-container ${compactMode ? 'compact-mode' : ''}`}>
              {children}
            </div>
          </main>
          
          <AIDisclaimerBanner />
        </div>
          <Toaster />
          <ActivityMonitor />
        </div>
      </SidebarProvider>
    </>
  );
};
