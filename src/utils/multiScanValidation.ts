/**
 * SECURITY FIX: Input validation schemas for multi-scan feature
 * Prevents injection attacks and data integrity issues
 */

import { z } from 'zod';

// Gender enum for strict validation
export const VALID_GENDERS = ['male', 'female', 'other'] as const;
export type Gender = typeof VALID_GENDERS[number];

// Aadhar scan methods
export const AADHAR_SCAN_METHODS = ['ocr', 'manual', 'none'] as const;

/**
 * Participant data validation schema
 */
export const participantSchema = z.object({
  full_name: z
    .string()
    .trim()
    .min(1, 'Name is required')
    .max(100, 'Name must be less than 100 characters')
    .regex(/^[a-zA-Z\s'-]+$/, 'Name contains invalid characters'),
  
  date_of_birth: z
    .string()
    .optional()
    .refine(
      (date) => !date || new Date(date) < new Date(),
      'Date of birth must be in the past'
    ),
  
  gender: z
    .enum(VALID_GENDERS)
    .optional(),
  
  address: z
    .string()
    .trim()
    .max(500, 'Address must be less than 500 characters')
    .optional(),
  
  city: z
    .string()
    .trim()
    .max(100, 'City must be less than 100 characters')
    .optional(),
  
  state: z
    .string()
    .trim()
    .max(100, 'State must be less than 100 characters')
    .optional(),
  
  pin_code: z
    .string()
    .regex(/^\d{6}$/, 'PIN code must be exactly 6 digits')
    .optional(),
  
  height_cm: z
    .number()
    .min(50, 'Height must be at least 50 cm')
    .max(250, 'Height must be less than 250 cm')
    .optional(),
  
  weight_kg: z
    .number()
    .min(2, 'Weight must be at least 2 kg')
    .max(500, 'Weight must be less than 500 kg')
    .optional(),
  
  bmi: z
    .number()
    .min(10, 'BMI must be at least 10')
    .max(60, 'BMI must be less than 60')
    .optional(),
  
  aadhar_number_encrypted: z
    .string()
    .optional(),
  
  aadhar_scan_method: z
    .enum(AADHAR_SCAN_METHODS)
    .default('none')
});

/**
 * Anthropometry data validation schema
 */
export const anthropometrySchema = z.object({
  height_cm: z
    .number()
    .min(50, 'Height must be at least 50 cm')
    .max(250, 'Height must be less than 250 cm'),
  
  weight_kg: z
    .number()
    .min(2, 'Weight must be at least 2 kg')
    .max(500, 'Weight must be less than 500 kg'),
  
  bmi: z
    .number()
    .min(10, 'BMI must be at least 10')
    .max(60, 'BMI must be less than 60')
});

/**
 * Aadhar number validation (12 digits)
 */
export const validateAadharNumber = (aadhar: string): boolean => {
  return /^\d{12}$/.test(aadhar.trim());
};

/**
 * Sanitize text input to prevent XSS
 */
export const sanitizeTextInput = (input: string): string => {
  return input
    .trim()
    .replace(/[<>\"'&]/g, (char) => {
      const escapeMap: Record<string, string> = {
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#x27;',
        '&': '&amp;'
      };
      return escapeMap[char] || char;
    });
};

/**
 * Validate and sanitize participant data
 */
export const validateParticipantData = (data: any) => {
  return participantSchema.parse(data);
};

/**
 * Validate anthropometry data
 */
export const validateAnthropometryData = (data: any) => {
  return anthropometrySchema.parse(data);
};
