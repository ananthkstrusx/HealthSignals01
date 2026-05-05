/**
 * SECURITY FIX: Zod validation schemas for VitalFusion medical data
 * Prevents data injection, type confusion, and range exploitation attacks
 */

import { z } from 'zod';

// Value with confidence format (for electrolytes and other advanced biomarkers)
const valueConfidenceSchema = z.object({
  value: z.number(),
  confidence: z.number().min(0).max(1).optional(),
});

// Biomarker validation with clinical ranges - supports both direct numbers and {value, confidence} format
export const biomarkerSchema = z.object({
  hemoglobin: z.union([z.number().min(3).max(25), valueConfidenceSchema]).optional(), // g/dL
  hbA1c: z.union([z.number().min(3).max(20), valueConfidenceSchema]).optional(), // %
  bloodGlucose: z.union([z.number().min(20).max(600), valueConfidenceSchema]).optional(), // mg/dL
  totalCholesterol: z.union([z.number().min(50).max(500), valueConfidenceSchema]).optional(), // mg/dL
  hdlCholesterol: z.union([z.number().min(10).max(150), valueConfidenceSchema]).optional(), // mg/dL
  ldlCholesterol: z.union([z.number().min(10).max(400), valueConfidenceSchema]).optional(), // mg/dL
  triglycerides: z.union([z.number().min(20).max(1000), valueConfidenceSchema]).optional(), // mg/dL
  bilirubin: z.union([z.number().min(0).max(30), valueConfidenceSchema]).optional(), // mg/dL
  creatinine: z.union([z.number().min(0.1).max(20), valueConfidenceSchema]).optional(), // mg/dL
  albumin: z.union([z.number().min(1).max(6), valueConfidenceSchema]).optional(), // g/dL
  sodium: z.union([z.number().min(100).max(180), valueConfidenceSchema]).optional(), // mEq/L
  potassium: z.union([z.number().min(1).max(10), valueConfidenceSchema]).optional(), // mEq/L
  chloride: z.union([z.number().min(50).max(150), valueConfidenceSchema]).optional(), // mEq/L
  calcium: z.union([z.number().min(5).max(15), valueConfidenceSchema]).optional(), // mg/dL
  magnesium: z.union([z.number().min(0.5).max(5), valueConfidenceSchema]).optional(), // mg/dL
  phosphorus: z.union([z.number().min(1).max(10), valueConfidenceSchema]).optional(), // mg/dL
}).passthrough(); // Allow additional fields like entire electrolytes object

// Vitals validation with physiological ranges
export const vitalsSchema = z.object({
  heartRate: z.number().min(30).max(220).optional(), // bpm
  bloodPressure: z.object({
    systolic: z.number().min(50).max(300),
    diastolic: z.number().min(30).max(200)
  }).optional(),
  respiratoryRate: z.number().min(4).max(60).optional(), // breaths/min
  spO2: z.number().min(50).max(100).optional(), // %
  temperature: z.number().min(32).max(43).optional(), // °C
  hrv: z.number().min(0).max(300).optional(), // ms
});

// User profile validation
export const userProfileSchema = z.object({
  age: z.number().int().min(0).max(150),
  weight: z.number().min(1).max(500).optional(), // kg
  height: z.number().min(30).max(300).optional(), // cm
  gender: z.enum(['male', 'female', 'other', 'prefer_not_to_say']).optional(),
  bodyMassIndex: z.number().min(10).max(80).optional(),
  waistCircumference: z.number().min(30).max(250).optional(), // cm
  hipCircumference: z.number().min(30).max(250).optional(), // cm
});

// Scan metadata validation
export const scanMetadataSchema = z.object({
  scanDate: z.string().datetime().optional(),
  scanDuration: z.number().min(0).max(600).optional(), // seconds
  scanType: z.enum(['rppg', 'facial', 'finger', 'palm', 'full_body']).optional(),
  confidenceScore: z.number().min(0).max(1).optional(),
  deviceInfo: z.object({
    camera: z.string().optional(),
    browser: z.string().optional(),
    os: z.string().optional(),
  }).optional(),
});

// Complete VitalFusion result validation
export const vitalFusionResultSchema = z.object({
  biomarkers: biomarkerSchema.optional(),
  vitals: vitalsSchema.optional(),
  userProfile: userProfileSchema.optional(),
  metadata: scanMetadataSchema.optional(),
  timestamp: z.string().datetime().optional(),
});

// Validation helper functions
export const validateBiomarkers = (data: unknown) => {
  return biomarkerSchema.safeParse(data);
};

export const validateVitals = (data: unknown) => {
  return vitalsSchema.safeParse(data);
};

export const validateUserProfile = (data: unknown) => {
  return userProfileSchema.safeParse(data);
};

export const validateVitalFusionResult = (data: unknown) => {
  return vitalFusionResultSchema.safeParse(data);
};

// Sanitize text fields to prevent XSS
export const sanitizeTextField = (text: string): string => {
  return text
    .replace(/[<>\"'&]/g, (char) => {
      const escapeMap: Record<string, string> = {
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#x27;',
        '&': '&amp;'
      };
      return escapeMap[char] || char;
    })
    .slice(0, 10000); // Max length for text fields
};
