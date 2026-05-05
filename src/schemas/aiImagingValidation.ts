/**
 * SECURITY FIX: Input validation schemas for AI imaging forms
 * Prevents SQL injection, XSS, and data integrity issues
 */

import { z } from 'zod';

// AI Imaging analysis validation
export const aiImagingAnalysisSchema = z.object({
  imageType: z.enum([
    'xray',
    'ct',
    'mri',
    'ultrasound',
    'pet',
    'mammography',
    'dermoscopy',
    'other'
  ], { errorMap: () => ({ message: 'Invalid image type' }) }),
  
  bodyPart: z
    .string()
    .trim()
    .min(1, 'Body part is required')
    .max(100, 'Body part must be less than 100 characters')
    .regex(/^[a-zA-Z\s\-]+$/, 'Body part contains invalid characters'),
  
  aiModel: z
    .string()
    .trim()
    .min(1, 'AI model is required')
    .max(100, 'AI model name must be less than 100 characters')
    .regex(/^[a-zA-Z0-9\s\-._]+$/, 'AI model name contains invalid characters'),
  
  notes: z
    .string()
    .trim()
    .max(2000, 'Notes must be less than 2000 characters')
    .optional(),
});

// Cancer imaging analysis validation
export const cancerImagingAnalysisSchema = z.object({
  imageType: z.enum([
    'xray',
    'ct',
    'mri',
    'pet',
    'mammography',
    'ultrasound',
    'biopsy',
    'dermoscopy',
    'colonoscopy',
    'other'
  ], { errorMap: () => ({ message: 'Invalid imaging type' }) }),
  
  organSystem: z
    .string()
    .trim()
    .min(1, 'Organ system is required')
    .max(100, 'Organ system must be less than 100 characters')
    .regex(/^[a-zA-Z\s\-]+$/, 'Organ system contains invalid characters'),
  
  aiModel: z
    .string()
    .trim()
    .min(1, 'AI model is required')
    .max(100, 'AI model name must be less than 100 characters')
    .regex(/^[a-zA-Z0-9\s\-._]+$/, 'AI model name contains invalid characters'),
  
  patientHistory: z
    .string()
    .trim()
    .max(5000, 'Patient history must be less than 5000 characters')
    .optional(),
  
  clinicalNotes: z
    .string()
    .trim()
    .max(2000, 'Clinical notes must be less than 2000 characters')
    .optional(),
});

// Dermatology analysis validation
export const dermatologyAnalysisSchema = z.object({
  bodyArea: z
    .string()
    .trim()
    .min(1, 'Body area is required')
    .max(100, 'Body area must be less than 100 characters')
    .regex(/^[a-zA-Z\s\-]+$/, 'Body area contains invalid characters'),
  
  lesionType: z
    .string()
    .trim()
    .max(100, 'Lesion type must be less than 100 characters')
    .regex(/^[a-zA-Z\s\-]+$/, 'Lesion type contains invalid characters')
    .optional(),
  
  aiModel: z
    .string()
    .trim()
    .min(1, 'AI model is required')
    .max(100, 'AI model name must be less than 100 characters')
    .regex(/^[a-zA-Z0-9\s\-._]+$/, 'AI model name contains invalid characters'),
  
  symptoms: z
    .string()
    .trim()
    .max(1000, 'Symptoms description must be less than 1000 characters')
    .optional(),
  
  duration: z
    .string()
    .trim()
    .max(100, 'Duration must be less than 100 characters')
    .optional(),
});

// File upload validation
export const imageFileSchema = z.object({
  file: z
    .instanceof(File, { message: 'Valid image file is required' })
    .refine((file) => file.size <= 10 * 1024 * 1024, {
      message: 'File size must be less than 10MB',
    })
    .refine(
      (file) => ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'].includes(file.type),
      {
        message: 'File must be a JPEG, PNG, or WebP image',
      }
    ),
});

// Type exports
export type AiImagingAnalysis = z.infer<typeof aiImagingAnalysisSchema>;
export type CancerImagingAnalysis = z.infer<typeof cancerImagingAnalysisSchema>;
export type DermatologyAnalysis = z.infer<typeof dermatologyAnalysisSchema>;
export type ImageFile = z.infer<typeof imageFileSchema>;
