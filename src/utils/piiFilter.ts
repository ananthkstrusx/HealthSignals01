/**
 * PII SECURITY FILTER
 * 
 * This utility filters out Personally Identifiable Information (PII) from
 * profile data when accessed by medical professionals with consent.
 * 
 * Medical staff should only see medical data, NOT contact information.
 */

import { Profile } from '@/types/profile';

// PII fields that should be filtered for medical staff
const PII_FIELDS = [
  'contact_email',
  'contact_phone',
  'address',
  'permanent_address',
  'emergency_contact_name',
  'emergency_contact_phone',
  'emergency_contact_relationship',
  'insurance_provider',
  'insurance_policy_number',
  'national_id',
  'ssn'
] as const;

// Medical fields that medical staff CAN access
const ALLOWED_MEDICAL_FIELDS = [
  'id',
  'first_name',
  'last_name',
  'date_of_birth',
  'gender',
  'blood_type',
  'height_value',
  'height_unit',
  'weight_value',
  'weight_unit',
  'bmi',
  'systolic_bp',
  'diastolic_bp',
  'heart_rate',
  'medical_id',
  'clinical',
  'role',
  'created_at',
  'updated_at'
] as const;

/**
 * Filters PII from profile data for medical staff access
 * @param profile - The full profile object
 * @param userRole - The role of the accessing user
 * @param isSelfAccess - Whether the user is accessing their own profile
 * @returns Filtered profile with PII removed if necessary
 */
export function filterProfilePII<T extends Partial<Profile>>(
  profile: T,
  userRole: string | null,
  isSelfAccess: boolean
): Partial<T> {
  // Users can see their own full profile
  if (isSelfAccess) {
    return profile;
  }

  // Admins and super users can see everything
  if (userRole === 'super_user' || userRole === 'org_admin') {
    return profile;
  }

  // Medical professionals: filter out PII, keep only medical data
  if (userRole === 'medical_provider' || userRole === 'physician' || userRole === 'pa_admin') {
    const filtered: Partial<T> = {};
    
    // Only include allowed medical fields
    Object.keys(profile).forEach((key) => {
      if (ALLOWED_MEDICAL_FIELDS.includes(key as any)) {
        (filtered as any)[key] = profile[key as keyof T];
      }
    });
    
    return filtered;
  }

  // For other roles, return empty object (no access)
  return {};
}

/**
 * Filters PII from an array of profiles
 */
export function filterProfilesPII<T extends Partial<Profile>>(
  profiles: T[],
  userRole: string | null,
  currentUserId: string | null
): Partial<T>[] {
  return profiles.map(profile => 
    filterProfilePII(
      profile, 
      userRole, 
      profile.id === currentUserId
    )
  );
}

/**
 * Checks if a field contains PII
 */
export function isPIIField(fieldName: string): boolean {
  return PII_FIELDS.includes(fieldName as any);
}

/**
 * Logs PII access attempt (for audit purposes)
 */
export function logPIIAccess(
  accessedUserId: string,
  accessingUserId: string,
  accessType: 'view' | 'edit'
): void {
  // In production, this should call an edge function to log to security_audit_log
  console.log(`PII Access: ${accessingUserId} ${accessType} ${accessedUserId}'s profile`);
}
