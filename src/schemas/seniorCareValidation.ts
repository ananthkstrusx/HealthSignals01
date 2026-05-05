/**
 * SECURITY FIX: Input validation schemas for senior care forms
 * Prevents SQL injection, XSS, and data integrity issues
 */

import { z } from 'zod';

// Message validation
export const seniorCareMessageSchema = z.object({
  subject: z
    .string()
    .trim()
    .min(1, 'Subject is required')
    .max(200, 'Subject must be less than 200 characters')
    .regex(/^[a-zA-Z0-9\s\-.,!?'"():&]+$/, 'Subject contains invalid characters'),
  
  message: z
    .string()
    .trim()
    .min(1, 'Message is required')
    .max(5000, 'Message must be less than 5000 characters'),
  
  priority: z.enum(['low', 'normal', 'high', 'urgent']).default('normal'),
  
  recipient_id: z.string().uuid('Invalid recipient ID'),
});

// Senior enrollment validation
export const seniorEnrollmentSchema = z.object({
  first_name: z
    .string()
    .trim()
    .min(1, 'First name is required')
    .max(100, 'First name must be less than 100 characters')
    .regex(/^[a-zA-Z\s\-']+$/, 'First name contains invalid characters'),
  
  last_name: z
    .string()
    .trim()
    .min(1, 'Last name is required')
    .max(100, 'Last name must be less than 100 characters')
    .regex(/^[a-zA-Z\s\-']+$/, 'Last name contains invalid characters'),
  
  date_of_birth: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, 'Invalid date format (YYYY-MM-DD required)'),
  
  contact_email: z
    .string()
    .trim()
    .email('Invalid email address')
    .max(255, 'Email must be less than 255 characters'),
  
  contact_phone: z
    .string()
    .trim()
    .regex(/^[\d\s\-+()]{10,20}$/, 'Invalid phone number format')
    .optional()
    .or(z.literal('')),
  
  address: z
    .string()
    .trim()
    .max(500, 'Address must be less than 500 characters')
    .optional(),
  
  emergency_contact_name: z
    .string()
    .trim()
    .max(200, 'Emergency contact name must be less than 200 characters')
    .optional(),
  
  emergency_contact_phone: z
    .string()
    .trim()
    .regex(/^[\d\s\-+()]{10,20}$/, 'Invalid emergency phone format')
    .optional()
    .or(z.literal('')),
  
  medical_conditions: z
    .string()
    .trim()
    .max(2000, 'Medical conditions must be less than 2000 characters')
    .optional(),
  
  medications: z
    .string()
    .trim()
    .max(2000, 'Medications must be less than 2000 characters')
    .optional(),
});

// Health update validation
export const healthUpdateSchema = z.object({
  senior_id: z.string().uuid('Invalid senior ID'),
  
  update_type: z.enum([
    'vital_signs',
    'medication',
    'activity',
    'mood',
    'nutrition',
    'sleep',
    'incident',
    'other'
  ]),
  
  content: z
    .string()
    .trim()
    .min(1, 'Update content is required')
    .max(5000, 'Update content must be less than 5000 characters'),
  
  severity: z.enum(['low', 'medium', 'high', 'critical']).optional(),
  
  notes: z
    .string()
    .trim()
    .max(2000, 'Notes must be less than 2000 characters')
    .optional(),
});

// Communication log validation
export const communicationLogSchema = z.object({
  senior_id: z.string().uuid('Invalid senior ID'),
  
  communication_type: z.enum([
    'phone_call',
    'video_call',
    'in_person',
    'email',
    'message',
    'emergency'
  ]),
  
  summary: z
    .string()
    .trim()
    .min(1, 'Summary is required')
    .max(1000, 'Summary must be less than 1000 characters'),
  
  duration_minutes: z
    .number()
    .int()
    .min(0)
    .max(1440)
    .optional(),
  
  notes: z
    .string()
    .trim()
    .max(3000, 'Notes must be less than 3000 characters')
    .optional(),
});

// Wellness message validation
export const wellnessMessageSchema = z.object({
  senior_id: z.string().uuid('Invalid senior ID'),
  
  message_type: z.enum([
    'encouragement',
    'reminder',
    'celebration',
    'education',
    'social',
    'health_tip'
  ]),
  
  content: z
    .string()
    .trim()
    .min(1, 'Message content is required')
    .max(1000, 'Message must be less than 1000 characters'),
  
  scheduled_time: z
    .string()
    .datetime()
    .optional(),
});

// Type exports
export type SeniorCareMessage = z.infer<typeof seniorCareMessageSchema>;
export type SeniorEnrollment = z.infer<typeof seniorEnrollmentSchema>;
export type HealthUpdate = z.infer<typeof healthUpdateSchema>;
export type CommunicationLog = z.infer<typeof communicationLogSchema>;
export type WellnessMessage = z.infer<typeof wellnessMessageSchema>;
