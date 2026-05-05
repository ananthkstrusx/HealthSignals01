/**
 * Type definitions for Aadhar card scanning and validation
 */

export interface AadharData {
  name: string;
  gender: string;
  dob: string; // Date of Birth in DD/MM/YYYY or YYYY-MM-DD format
  aadhar_number: string; // 12-digit Aadhar number
  address: string;
}

export interface AadharScanResult extends AadharData {
  confidence: {
    name: number;
    gender: number;
    dob: number;
    aadhar_number: number;
    address: number;
  };
  rawText?: string; // Original OCR output for debugging
}

export interface AadharValidationResult {
  isValid: boolean;
  errors: string[];
  warnings: string[];
  fieldValidation: {
    name: boolean;
    gender: boolean;
    dob: boolean;
    aadhar_number: boolean;
    address: boolean;
  };
}

export interface AadharScannerConfig {
  autoScan: boolean;
  autoScanInterval: number; // milliseconds
  enableCrop: boolean;
  enablePreprocessing: boolean;
  ocrLanguages: string[]; // e.g., ['eng', 'hin']
  confidenceThreshold: number; // minimum confidence for auto-acceptance
}

export interface ImageProcessingOptions {
  enhanceContrast: boolean;
  applyDenoising: boolean;
  applyThresholding: boolean;
  correctSkew: boolean;
  cropCard: boolean;
}

export interface OCROptions {
  languages: string[];
  pageSegMode: number;
  ocrEngineMode: number;
  whitelist?: string;
  preserveSpaces: boolean;
}