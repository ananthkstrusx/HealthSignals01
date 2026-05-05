
import { UserRole } from '@/types/user';

// Supabase Anon Key - This should be used only for specific operations
export const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InpvcXl4ZnZ3eXhldWZxZWlsdGFkIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NDI5NDQzMDYsImV4cCI6MjA1ODUyMDMwNn0.Tf6E1QMLrti6_YNCetLJ2D-xIpD5yg1gc7xt86nUCrY';

export interface UserFilters {
  search: string;
  role: string | null;
  organization: string | null;
}

// This interface represents the extended user data with additional fields
export interface ExtendedUser {
  id: string;
  email: string;
  role?: UserRole;
  name?: string;
  organization_id?: string;
  organization_name?: string;
  status?: 'active' | 'inactive' | 'pending';
  last_sign_in?: string;
  created_at?: string;
}

// This interface represents the basic user data needed for user management
export interface UserData {
  id: string;
  email: string;
  role: UserRole;
  first_name?: string;
  last_name?: string;
  organization_id?: string;
  is_active?: boolean;
  created_at?: string;
  updated_at?: string;
}

// Organization interface
export interface Organization {
  id: string;
  name: string;
  created_at?: string;
  updated_at?: string;
}

// Define the valid user roles to match UserRole type from src/types/user.ts
export const VALID_USER_ROLES: string[] = [
  'patient', 
  'physician', 
  'nurse', 
  'pa_admin', 
  'super_user',
  'org_admin',
  'superuser',
  'senior',
  'family_member'
];

// Helper function to validate and ensure role is a valid UserRole
export const validateRole = (role: string): UserRole => {
  // Check if the role is valid
  if (!VALID_USER_ROLES.includes(role)) {
    // Default to patient if not valid
    return 'patient' as UserRole;
  }
  return role as UserRole;
};
