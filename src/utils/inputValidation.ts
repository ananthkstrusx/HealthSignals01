/**
 * SECURITY FIX: Enhanced input validation and sanitization utilities
 */

import { VALIDATION_PATTERNS, sanitizeInput } from './securityConstants';

export class InputValidator {
  /**
   * Validate email format
   */
  static isValidEmail(email: string): boolean {
    return VALIDATION_PATTERNS.EMAIL.test(email.trim());
  }

  /**
   * Validate strong password
   */
  static isStrongPassword(password: string): boolean {
    return VALIDATION_PATTERNS.STRONG_PASSWORD.test(password);
  }

  /**
   * Validate UUID format
   */
  static isValidUUID(uuid: string): boolean {
    return VALIDATION_PATTERNS.UUID.test(uuid);
  }

  /**
   * Sanitize user input to prevent XSS
   */
  static sanitize(input: string): string {
    return sanitizeInput(input.trim());
  }

  /**
   * Validate and sanitize user name
   */
  static validateName(name: string): { isValid: boolean; sanitized: string; error?: string } {
    const sanitized = this.sanitize(name);
    
    if (sanitized.length < 2) {
      return { isValid: false, sanitized, error: 'Name must be at least 2 characters long' };
    }
    
    if (sanitized.length > 50) {
      return { isValid: false, sanitized, error: 'Name must be less than 50 characters' };
    }
    
    if (!/^[a-zA-Z\s'-]+$/.test(sanitized)) {
      return { isValid: false, sanitized, error: 'Name contains invalid characters' };
    }
    
    return { isValid: true, sanitized };
  }

  /**
   * Validate role assignment
   */
  static isValidRole(role: string): boolean {
    const validRoles = ['super_user', 'org_admin', 'physician', 'nurse', 'pa_admin', 'patient'];
    return validRoles.includes(role);
  }

  /**
   * Validate user ID for database operations
   */
  static validateUserId(userId: unknown): { isValid: boolean; error?: string } {
    if (typeof userId !== 'string') {
      return { isValid: false, error: 'User ID must be a string' };
    }
    
    if (!this.isValidUUID(userId)) {
      return { isValid: false, error: 'Invalid user ID format' };
    }
    
    return { isValid: true };
  }

  /**
   * Validate organization ID
   */
  static validateOrganizationId(orgId: unknown): { isValid: boolean; error?: string } {
    if (orgId === null || orgId === undefined) {
      return { isValid: true }; // Org ID can be null
    }
    
    if (typeof orgId !== 'string') {
      return { isValid: false, error: 'Organization ID must be a string' };
    }
    
    if (!this.isValidUUID(orgId)) {
      return { isValid: false, error: 'Invalid organization ID format' };
    }
    
    return { isValid: true };
  }

  /**
   * Validate medical data input
   */
  static validateMedicalData(data: any): { isValid: boolean; errors: string[] } {
    const errors: string[] = [];

    // Check for required fields
    if (data.user_id && !this.isValidUUID(data.user_id)) {
      errors.push('Invalid user ID format');
    }

    // Validate numeric health values
    if (data.heart_rate && (data.heart_rate < 30 || data.heart_rate > 250)) {
      errors.push('Heart rate must be between 30 and 250 BPM');
    }

    if (data.blood_pressure_systolic && (data.blood_pressure_systolic < 70 || data.blood_pressure_systolic > 250)) {
      errors.push('Systolic blood pressure must be between 70 and 250 mmHg');
    }

    if (data.blood_pressure_diastolic && (data.blood_pressure_diastolic < 40 || data.blood_pressure_diastolic > 150)) {
      errors.push('Diastolic blood pressure must be between 40 and 150 mmHg');
    }

    return { isValid: errors.length === 0, errors };
  }
}

/**
 * Middleware-like function to validate API requests
 */
export const validateRequest = (requestData: any, requiredFields: string[] = []): { isValid: boolean; errors: string[] } => {
  const errors: string[] = [];

  // Check required fields
  for (const field of requiredFields) {
    if (!requestData[field]) {
      errors.push(`Missing required field: ${field}`);
    }
  }

  // Validate user_id if present
  if (requestData.user_id) {
    const userIdValidation = InputValidator.validateUserId(requestData.user_id);
    if (!userIdValidation.isValid) {
      errors.push(userIdValidation.error!);
    }
  }

  return { isValid: errors.length === 0, errors };
};