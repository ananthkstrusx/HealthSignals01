/**
 * SECURITY FIX: Secure profile access utilities
 * Provides type-safe, secure methods for accessing user profile data
 */

import { supabase } from '@/integrations/supabase/client';
import { logSecureError } from '@/utils/secureLogging';

export interface SecureProfile {
  id: string;
  first_name?: string;
  last_name?: string;
  date_of_birth?: string;
  gender?: string;
  contact_email?: string;
  contact_phone?: string;
  medical_id?: string;
  role?: string;
  // Only include non-sensitive fields in the interface
}

export interface SecureProfileUpdate {
  first_name?: string;
  last_name?: string;
  contact_email?: string;
  contact_phone?: string;
  emergency_contact_name?: string;
  emergency_contact_phone?: string;
  emergency_contact_relationship?: string;
  address?: string;
  permanent_address?: string;
  city?: string;
  state?: string;
  country?: string;
  timezone?: string;
  preferences?: Record<string, any>;
  // Exclude sensitive fields that should not be updated directly
}

export class SecureProfileAccess {
  /**
   * Get the current user's profile (own profile only)
   */
  static async getCurrentUserProfile(): Promise<SecureProfile | null> {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        return null;
      }

      const { data, error } = await supabase
        .from('profiles')
        .select(`
          id,
          first_name,
          last_name,
          date_of_birth,
          gender,
          contact_email,
          contact_phone,
          medical_id,
          avatar_url,
          nationality,
          preferences
        `)
        .eq('id', user.id)
        .single();

      if (error) {
        logSecureError('Error fetching current user profile', { 
          operation: 'getCurrentUserProfile',
          userId: user.id 
        });
        return null;
      }

      return data;
    } catch (error) {
      logSecureError('Unexpected error in getCurrentUserProfile', {
        operation: 'getCurrentUserProfile'
      });
      return null;
    }
  }

  /**
   * Update the current user's profile (non-sensitive fields only)
   */
  static async updateCurrentUserProfile(
    updates: SecureProfileUpdate
  ): Promise<boolean> {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        return false;
      }

      // Log the profile update attempt
      await supabase.rpc('log_security_event', {
        p_action: 'profile_update_attempt',
        p_resource_type: 'user_profile',
        p_resource_id: user.id,
        p_details: { 
          fields_updated: Object.keys(updates),
          timestamp: new Date().toISOString()
        }
      });

      const { error } = await supabase
        .from('profiles')
        .update({
          ...updates,
          updated_at: new Date().toISOString()
        })
        .eq('id', user.id);

      if (error) {
        logSecureError('Error updating user profile', {
          operation: 'updateCurrentUserProfile',
          userId: user.id
        });
        return false;
      }

      return true;
    } catch (error) {
      logSecureError('Unexpected error in updateCurrentUserProfile', {
        operation: 'updateCurrentUserProfile'
      });
      return false;
    }
  }

  /**
   * Get a patient profile (medical staff only)
   * This method should only be used by authorized medical staff
   */
  static async getPatientProfile(patientId: string): Promise<SecureProfile | null> {
    try {
      // Log the access attempt for audit
      await supabase.rpc('log_security_event', {
        p_action: 'patient_profile_access_attempt',
        p_resource_type: 'patient_profile',
        p_resource_id: patientId,
        p_details: { 
          access_type: 'medical_staff',
          timestamp: new Date().toISOString()
        }
      });

      const { data, error } = await supabase
        .from('profiles')
        .select(`
          id,
          first_name,
          last_name,
          date_of_birth,
          gender,
          contact_email,
          contact_phone,
          medical_id,
          blood_type,
          height_value,
          height_unit,
          weight_value,
          weight_unit,
          bmi,
          systolic_bp,
          diastolic_bp,
          heart_rate,
          clinical,
          emergency_contact_name,
          emergency_contact_phone,
          emergency_contact_relationship
        `)
        .eq('id', patientId)
        .single();

      if (error) {
        logSecureError('Error fetching patient profile', {
          operation: 'getPatientProfile'
        });
        return null;
      }

      return data;
    } catch (error) {
      logSecureError('Unexpected error in getPatientProfile', {
        operation: 'getPatientProfile'
      });
      return null;
    }
  }

  /**
   * Check if current user can access a specific profile
   */
  static async canAccessProfile(profileId: string): Promise<boolean> {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        return false;
      }

      // Try to select just the ID to test access
      const { data, error } = await supabase
        .from('profiles')
        .select('id')
        .eq('id', profileId)
        .single();

      // If no error and data exists, user has access
      return !error && !!data;
    } catch (error) {
      return false;
    }
  }

  /**
   * Validate profile data before updates
   */
  static validateProfileUpdate(updates: SecureProfileUpdate): string[] {
    const errors: string[] = [];

    if (updates.contact_email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(updates.contact_email)) {
      errors.push('Invalid email format');
    }

    if (updates.contact_phone && !/^[\d\s\-\+\(\)]+$/.test(updates.contact_phone)) {
      errors.push('Invalid phone number format');
    }

    // Add more validation as needed
    return errors;
  }
}