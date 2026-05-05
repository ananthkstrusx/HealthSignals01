
import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { Session, User } from '@supabase/supabase-js';
import { supabase } from '@/integrations/supabase/client';
import { UserRole, adaptSupabaseUser } from '@/types/user';
import { useUserPermissions } from './useUserPermissions';
import { authService } from './authService';
import { useSecurePermissions } from '@/hooks/useSecurePermissions';
import { useActivityTracker } from '@/hooks/useActivityTracker';
import ForcedPasswordChangeModal from '@/components/auth/ForcedPasswordChangeModal';
import { OnboardingModal } from '@/components/onboarding/OnboardingModal';
import { secureLog } from '@/utils/secureLogger';
import { DeviceTrustService } from '@/services/deviceTrustService';

// Define the shape of the auth context
interface AuthContextType {
  isAuthenticated: boolean;
  user: User | null;
  session: Session | null;
  login: (email: string, password: string) => Promise<boolean>;
  logout: () => Promise<void>;
  signIn: (email: string, password: string) => Promise<boolean>;
  signOut: () => Promise<void>;
  hasPermission: (allowedRoles: UserRole[]) => boolean;
  checkFeatureAccess: (featureId: string) => Promise<boolean>;
  updateUserProfileImage: (imageUrl: string) => Promise<boolean>;
  loading: boolean;
  permissionsLoading: boolean;
  // Shared permission helpers from the single useSecurePermissions instance
  hasRole: (role: any) => boolean;
  isAdmin: () => boolean;
  isMedicalProvider: () => boolean;
  roles: any[];
  // Activity tracker methods
  extendSession?: () => void;
  getRemainingTime?: () => number;
  isInCriticalOperation?: boolean;
  // RBAC menu-level access (authoritative source from DB)
  hasMenuAccess: (menuId: string) => boolean | undefined;
  menuPermissionsLoaded: boolean;
}

// Create the context with a default value
const AuthContext = createContext<AuthContextType>({
  isAuthenticated: false,
  user: null,
  session: null,
  login: async () => false,
  logout: async () => {},
  signIn: async () => false,
  signOut: async () => {},
  hasPermission: () => false,
  checkFeatureAccess: async () => false,
  updateUserProfileImage: async () => false,
  loading: true,
  permissionsLoading: true,
  hasRole: () => false,
  isAdmin: () => false,
  isMedicalProvider: () => false,
  roles: [],
  hasMenuAccess: () => undefined,
  menuPermissionsLoaded: false,
});

// Define props for AuthProvider component
interface AuthProviderProps {
  children: ReactNode;
}

// Create AuthProvider component
export const AuthProvider: React.FC<AuthProviderProps> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(false);
  const [loading, setLoading] = useState<boolean>(true);
  const [requirePasswordChange, setRequirePasswordChange] = useState<boolean>(false);
  const [passwordChangeDismissed, setPasswordChangeDismissed] = useState<boolean>(false);
  const [showOnboarding, setShowOnboarding] = useState<boolean>(false);
  const [checkingOnboarding, setCheckingOnboarding] = useState<boolean>(false);
  
  const {
    userPermissions, 
    fetchUserPermissions, 
    hasPermission: checkPermission,
    checkFeatureAccess: checkAccess,
    setUserPermissions,
    hasMenuAccess,
    menuPermissionsLoaded,
  } = useUserPermissions();

  // SINGLE canonical permissions instance - shared via context
  const { hasRole, isAdmin, isMedicalProvider, roles, loading: secureLoading } = useSecurePermissions(user?.id);

  // Activity tracker for auto-logout after 10 minutes of inactivity
  const { extendSession, getRemainingTime, isExcludedContext } = useActivityTracker({
    timeoutMinutes: 10,
  });

  // Check onboarding status AND profile completion
  const checkOnboardingStatus = async (userId: string) => {
    if (checkingOnboarding) return;
    
    setCheckingOnboarding(true);
    try {
      const { data, error } = await supabase
        .from('profiles')
        .select('consent, first_name, last_name, date_of_birth, gender')
        .eq('id', userId)
        .single();

      if (error) {
        secureLog.error('Error checking onboarding status:', error);
        return;
      }

      const consent = data?.consent as any;
      const onboarding = consent?.onboarding;
      const onboardingComplete = onboarding?.onboarding_completed === true;
      
      const profileComplete = Boolean(
        data?.first_name?.trim() && 
        data?.last_name?.trim() && 
        data?.date_of_birth && 
        data?.gender
      );
      
      const isFullyComplete = onboardingComplete && profileComplete;

      if (!isFullyComplete && !showOnboarding) {
        secureLog.log('Onboarding or profile incomplete, showing onboarding modal', {
          onboardingComplete,
          profileComplete
        });
        setShowOnboarding(true);
      }
    } catch (error) {
      secureLog.error('Error in checkOnboardingStatus:', error);
    } finally {
      setCheckingOnboarding(false);
    }
  };

  const handleOnboardingComplete = () => {
    secureLog.log('Onboarding completed');
    setShowOnboarding(false);
  };

  useEffect(() => {
    let mounted = true;
    let authSubscription: any = null;

    const initializeAuth = async () => {
      try {
        secureLog.log('AuthProvider: Initializing auth');
        
        // Set up the auth state listener first
        authSubscription = supabase.auth.onAuthStateChange((event, session) => {
          secureLog.log('AuthProvider: Auth state changed', { event });
          
          if (!mounted) return;
          
          // Handle token refresh errors without async deadlocks
          if (event === 'TOKEN_REFRESHED' && !session) {
            secureLog.error('AuthProvider: Token refresh failed, session expired');
            
            setTimeout(() => {
              supabase.auth.signOut({ scope: 'global' }).catch(err => {
                secureLog.error('AuthProvider: Error signing out after token refresh failure', err);
              });
              
              setSession(null);
              setUser(null);
              setIsAuthenticated(false);
              setUserPermissions([]);
              setLoading(false);
              
              if (window.location.pathname !== '/' && window.location.pathname !== '/login') {
                window.location.href = '/login';
              }
            }, 0);
            return;
          }
          
          setSession(session);
          setUser(session?.user ?? null);
          setIsAuthenticated(!!session);
          
          // Always set loading false immediately so login isn't blocked
          setLoading(false);
          
          if (session?.user) {
            const needsPasswordChange = session.user.user_metadata?.requirePasswordChange === true;
            setRequirePasswordChange(needsPasswordChange);
          } else {
            setRequirePasswordChange(false);
          }
          
          if (session?.user && (event === 'SIGNED_IN' || event === 'TOKEN_REFRESHED')) {
            secureLog.log('AuthProvider: User signed in, fetching permissions (non-blocking)');
            setTimeout(() => {
              if (mounted) {
                fetchUserPermissions(session.user.id).catch(err => {
                  secureLog.error('AuthProvider: Error fetching user permissions (non-blocking):', err);
                });
                checkOnboardingStatus(session.user.id);
              }
            }, 100);
          } else if (!session) {
            secureLog.log('AuthProvider: User signed out, clearing permissions');
            setUserPermissions([]);
          }
        });
 
        // Then check for existing session
        const { data: { session: currentSession }, error } = await supabase.auth.getSession();
        
        if (error) {
          secureLog.error('AuthProvider: Error getting session:', error);
          setSession(null);
          setUser(null);
          setIsAuthenticated(false);
          setUserPermissions([]);
          setLoading(false);
          return;
        }
        
        if (mounted) {
          setSession(currentSession);
          setUser(currentSession?.user ?? null);
          setIsAuthenticated(!!currentSession);
          setLoading(false);
          
          if (currentSession?.user) {
            setTimeout(() => {
              if (mounted) {
                fetchUserPermissions(currentSession.user.id).catch(err => {
                  secureLog.error('AuthProvider: Error fetching initial user permissions:', err);
                });
                checkOnboardingStatus(currentSession.user.id);
              }
            }, 100);
          }
        }
      } catch (error) {
        secureLog.error('AuthProvider: Error initializing auth:', error);
        if (mounted) {
          setLoading(false);
        }
      }
    };

    initializeAuth();

    return () => {
      mounted = false;
      if (authSubscription?.data?.subscription) {
        authSubscription.data.subscription.unsubscribe();
      }
    };
  }, []);

  const login = authService.signIn;
  
  const logout = async () => {
    sessionStorage.removeItem('biometric_auto_triggered_session');
    DeviceTrustService.clearTrust();
    console.log('[AuthProvider] Cleared biometric session flag and device trust on logout');
    await authService.signOut();
  };

  /**
   * SECURITY FIX: Check if user has permission based on server-validated roles ONLY
   */
  const hasPermission = (allowedRoles: UserRole[]): boolean => {
    if (!allowedRoles || allowedRoles.length === 0) return true;
    
    // While permissions are loading, deny access (components should check permissionsLoading)
    if (secureLoading) {
      return false;
    }

    if (isAdmin()) {
      return true;
    }

    const hasRequiredRole = allowedRoles.some((role) => {
      const normalizedRole = (role === 'superuser' ? 'super_user' : role) as any;
      return hasRole(normalizedRole);
    });

    return hasRequiredRole;
  };

  const checkFeatureAccess = async (featureId: string): Promise<boolean> => {
    try {
      if (secureLoading) {
        return false;
      }

      if (isAdmin()) {
        return true;
      }
      
      return checkAccess(featureId);
    } catch (error) {
      secureLog.error('AuthProvider.checkFeatureAccess: Error checking feature access:', error);
      return false;
    }
  };

  const updateUserProfileImage = async (imageUrl: string): Promise<boolean> => {
    try {
      return authService.updateUserProfileImage(user, imageUrl);
    } catch (error) {
      secureLog.error('Error updating profile image:', error);
      return false;
    }
  };

  const canDismissPasswordChange = (): boolean => {
    const isOrgPage = window.location.pathname.startsWith('/org/');
    return isOrgPage && isAdmin();
  };

  const handlePasswordChangeDismiss = () => {
    setPasswordChangeDismissed(true);
  };

  const value: AuthContextType = {
    isAuthenticated,
    user,
    session,
    login,
    logout,
    signIn: authService.signIn,
    signOut: authService.signOut,
    hasPermission,
    checkFeatureAccess,
    updateUserProfileImage,
    loading,
    permissionsLoading: secureLoading,
    // Expose shared permission state so consumers don't need their own useSecurePermissions
    hasRole,
    isAdmin,
    isMedicalProvider,
    roles,
    extendSession,
    getRemainingTime,
    isInCriticalOperation: isExcludedContext,
    hasMenuAccess,
    menuPermissionsLoaded,
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
      {requirePasswordChange && user?.email && !passwordChangeDismissed && (
        <ForcedPasswordChangeModal 
          isOpen={requirePasswordChange} 
          userEmail={user.email}
          canDismiss={canDismissPasswordChange()}
          onDismiss={handlePasswordChangeDismiss}
        />
      )}
      {showOnboarding && user && (
        <OnboardingModal 
          open={showOnboarding} 
          onComplete={handleOnboardingComplete}
        />
      )}
    </AuthContext.Provider>
  );
};

// Custom hook to use the auth context
export const useAuth = () => {
  const context = useContext(AuthContext);
  
  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  
  return context;
};
