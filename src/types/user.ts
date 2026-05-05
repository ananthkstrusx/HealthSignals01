
import { UserMetadata } from '@supabase/supabase-js';
import { UserRole } from './roles';

/**
 * @deprecated Import UserRole from '@/types/roles' instead
 * This export is kept for backward compatibility but will be removed
 */
export type { UserRole } from './roles';

// Re-export everything from roles for convenience
export * from './roles';

export interface UserProfile {
  id: string;
  email?: string;
  first_name?: string;
  last_name?: string;
  role?: UserRole;
  organization_id?: string;
  status?: 'active' | 'inactive' | 'pending';
  // any other profile fields
}

// Extended Supabase User type to include metadata fields
export interface SupabaseUserMetadata {
  [key: string]: any;
  role?: UserRole;
  name?: string;
  first_name?: string;
  last_name?: string;
  avatar_url?: string;
  organization_id?: string;
}

// User interface for authentication purposes
export interface User {
  id: string;
  email?: string;
  role?: UserRole;
  name?: string;
  profileImage?: string;
  organization_id?: string;
  user_metadata?: SupabaseUserMetadata;
  app_metadata?: { [key: string]: any };
}

export interface AuthState {
  user: User | null;
  isAuthenticated: boolean;
  isLoading: boolean;
}

// This utility helps convert Supabase User to our custom User type
export const adaptSupabaseUser = (supabaseUser: any): User => {
  if (!supabaseUser) return { id: '' };
  
  // SECURITY: Do not trust user_metadata.role - it can be manipulated
  // Role should be fetched from database using useSecurePermissions hook
  // This adapter is only for basic user info
  return {
    id: supabaseUser.id,
    email: supabaseUser.email,
    role: supabaseUser.app_metadata?.role as UserRole, // Only trust app_metadata set by server
    name: supabaseUser.user_metadata?.name || 
          (supabaseUser.user_metadata?.first_name ? 
            `${supabaseUser.user_metadata.first_name} ${supabaseUser.user_metadata.last_name || ''}` : 
            undefined),
    profileImage: supabaseUser.user_metadata?.avatar_url,
    organization_id: supabaseUser.user_metadata?.organization_id,
    user_metadata: supabaseUser.user_metadata,
    app_metadata: supabaseUser.app_metadata
  };
};
