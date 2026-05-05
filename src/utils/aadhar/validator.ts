/**
 * Validation utilities for Aadhar card data
 * Ensures extracted data meets required standards
 */

import { AadharData } from '@/types/aadhar';

export interface ValidationResult {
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

/**
 * Comprehensive validation of extracted Aadhar data
 * @param data - Extracted Aadhar data to validate
 * @returns ValidationResult with detailed feedback
 */
export const validateAadharData = (data: AadharData): ValidationResult => {
  const errors: string[] = [];
  const warnings: string[] = [];
  const fieldValidation = {
    name: false,
    gender: false,
    dob: false,
    aadhar_number: false,
    address: false,
  };

  // Validate Name
  if (!data.name || data.name.trim().length === 0) {
    errors.push('Name is required and cannot be empty');
  } else if (data.name.trim().length < 2) {
    errors.push('Name must be at least 2 characters long');
  } else if (data.name.length > 100) {
    errors.push('Name cannot exceed 100 characters');
  } else if (!isValidName(data.name)) {
    warnings.push('Name contains unusual characters or format');
    fieldValidation.name = true; // Allow with warning
  } else {
    fieldValidation.name = true;
  }

  // Validate Gender
  if (!data.gender || data.gender.trim().length === 0) {
    errors.push('Gender is required');
  } else if (!isValidGender(data.gender)) {
    errors.push('Gender must be male, female, or other');
  } else {
    fieldValidation.gender = true;
  }

  // Validate Date of Birth
  if (!data.dob || data.dob.trim().length === 0) {
    errors.push('Date of birth is required');
  } else {
    const dobValidation = validateDateOfBirth(data.dob);
    if (!dobValidation.isValid) {
      errors.push(...dobValidation.errors);
    } else {
      fieldValidation.dob = true;
      if (dobValidation.warnings) {
        warnings.push(...dobValidation.warnings);
      }
    }
  }

  // Validate Aadhar Number
  if (!data.aadhar_number || data.aadhar_number.trim().length === 0) {
    errors.push('Aadhar number is required');
  } else {
    const aadharValidation = validateAadharNumber(data.aadhar_number);
    if (!aadharValidation.isValid) {
      errors.push(...aadharValidation.errors);
    } else {
      fieldValidation.aadhar_number = true;
      if (aadharValidation.warnings) {
        warnings.push(...aadharValidation.warnings);
      }
    }
  }

  // Validate Address
  if (!data.address || data.address.trim().length === 0) {
    errors.push('Address is required and cannot be empty');
  } else if (data.address.trim().length < 10) {
    warnings.push('Address seems very short, please verify');
    fieldValidation.address = true; // Allow with warning
  } else if (data.address.length > 500) {
    errors.push('Address cannot exceed 500 characters');
  } else {
    fieldValidation.address = true;
  }

  return {
    isValid: errors.length === 0,
    errors,
    warnings,
    fieldValidation,
  };
};

/**
 * Validate name format and characters
 */
const isValidName = (name: string): boolean => {
  const trimmedName = name.trim();
  
  // Check for minimum length
  if (trimmedName.length < 2) return false;
  
  // Allow English letters, common Indian names patterns, and Devanagari script
  const namePattern = /^[a-zA-Z\u0905-\u097F\s\.\-\']+$/;
  
  if (!namePattern.test(trimmedName)) return false;
  
  // Check that it's not all numbers or special characters
  if (!/[a-zA-Z\u0905-\u097F]/.test(trimmedName)) return false;
  
  // Check for reasonable word count (1-4 names)
  const words = trimmedName.split(/\s+/).filter(word => word.length > 0);
  if (words.length === 0 || words.length > 4) return false;
  
  return true;
};

/**
 * Validate gender value
 */
const isValidGender = (gender: string): boolean => {
  const normalizedGender = gender.toLowerCase().trim();
  const validGenders = ['male', 'female', 'other', 'transgender', 'm', 'f', 'o'];
  
  return validGenders.includes(normalizedGender);
};

/**
 * Comprehensive Date of Birth validation
 */
const validateDateOfBirth = (dob: string): { isValid: boolean; errors: string[]; warnings?: string[] } => {
  const errors: string[] = [];
  const warnings: string[] = [];
  
  // Try to parse different date formats
  const dateFormats = [
    /^(\d{1,2})[\/\-\.](\d{1,2})[\/\-\.](\d{4})$/, // DD/MM/YYYY or DD-MM-YYYY
    /^(\d{4})[\/\-\.](\d{1,2})[\/\-\.](\d{1,2})$/, // YYYY/MM/DD or YYYY-MM-DD
    /^(\d{1,2})[\/\-\.](\d{1,2})[\/\-\.](\d{2})$/,  // DD/MM/YY
  ];
  
  let parsedDate: Date | null = null;
  let matchedFormat = '';
  
  for (const format of dateFormats) {
    const match = dob.match(format);
    if (match) {
      let day: number, month: number, year: number;
      
      if (format === dateFormats[0]) { // DD/MM/YYYY
        day = parseInt(match[1], 10);
        month = parseInt(match[2], 10);
        year = parseInt(match[3], 10);
        matchedFormat = 'DD/MM/YYYY';
      } else if (format === dateFormats[1]) { // YYYY/MM/DD
        year = parseInt(match[1], 10);
        month = parseInt(match[2], 10);
        day = parseInt(match[3], 10);
        matchedFormat = 'YYYY/MM/DD';
      } else { // DD/MM/YY
        day = parseInt(match[1], 10);
        month = parseInt(match[2], 10);
        year = parseInt(match[3], 10);
        
        // Convert 2-digit year to 4-digit
        if (year >= 0 && year <= 30) {
          year += 2000; // 00-30 = 2000-2030
        } else if (year >= 31 && year <= 99) {
          year += 1900; // 31-99 = 1931-1999
        }
        matchedFormat = 'DD/MM/YY';
      }
      
      // Validate month and day ranges
      if (month >= 1 && month <= 12 && day >= 1 && day <= 31) {
        parsedDate = new Date(year, month - 1, day);
        
        // Check if the date is valid (handles leap years, etc.)
        if (parsedDate.getFullYear() === year && 
            parsedDate.getMonth() === month - 1 && 
            parsedDate.getDate() === day) {
          break;
        }
      }
      parsedDate = null;
    }
  }
  
  if (!parsedDate) {
    errors.push('Invalid date format. Expected DD/MM/YYYY, YYYY-MM-DD, or DD/MM/YY');
    return { isValid: false, errors };
  }
  
  // Validate age constraints
  const today = new Date();
  const age = today.getFullYear() - parsedDate.getFullYear();
  const monthDiff = today.getMonth() - parsedDate.getMonth();
  const dayDiff = today.getDate() - parsedDate.getDate();
  
  const exactAge = age - (monthDiff < 0 || (monthDiff === 0 && dayDiff < 0) ? 1 : 0);
  
  if (parsedDate > today) {
    errors.push('Date of birth cannot be in the future');
  } else if (exactAge < 0) {
    errors.push('Invalid date of birth');
  } else if (exactAge > 150) {
    errors.push('Date of birth indicates an unrealistic age (over 150 years)');
  } else if (exactAge < 1) {
    warnings.push('Person appears to be less than 1 year old');
  } else if (exactAge > 100) {
    warnings.push('Person appears to be over 100 years old');
  }
  
  // Warning for ambiguous formats
  if (matchedFormat === 'DD/MM/YY') {
    warnings.push('2-digit year format detected, please verify the year is correct');
  }
  
  return {
    isValid: errors.length === 0,
    errors,
    warnings: warnings.length > 0 ? warnings : undefined,
  };
};

/**
 * Comprehensive Aadhar number validation
 */
const validateAadharNumber = (aadharNumber: string): { isValid: boolean; errors: string[]; warnings?: string[] } => {
  const errors: string[] = [];
  const warnings: string[] = [];
  
  // Clean the input (remove spaces and special characters)
  const cleanAadhar = aadharNumber.replace(/\s|-/g, '');
  
  // Check length
  if (cleanAadhar.length !== 12) {
    errors.push('Aadhar number must be exactly 12 digits');
    return { isValid: false, errors };
  }
  
  // Check if all characters are digits
  if (!/^\d{12}$/.test(cleanAadhar)) {
    errors.push('Aadhar number must contain only digits');
    return { isValid: false, errors };
  }
  
  // Check for invalid patterns
  if (/^(.)\1{11}$/.test(cleanAadhar)) {
    errors.push('Aadhar number cannot have all identical digits');
    return { isValid: false, errors };
  }
  
  // Check first digit (cannot be 0 or 1)
  if (cleanAadhar[0] === '0' || cleanAadhar[0] === '1') {
    errors.push('Aadhar number cannot start with 0 or 1');
    return { isValid: false, errors };
  }
  
  // Validate checksum using Verhoeff algorithm (specific to Aadhar)
  if (!verifyAadharChecksum(cleanAadhar)) {
    errors.push('Invalid Aadhar number (checksum validation failed)');
    return { isValid: false, errors };
  }
  
  return {
    isValid: true,
    errors,
    warnings: warnings.length > 0 ? warnings : undefined,
  };
};

/**
 * Verify Aadhar number using Verhoeff algorithm
 * This is the official checksum algorithm used for Aadhar numbers
 */
const verifyAadharChecksum = (aadhar: string): boolean => {
  // Verhoeff algorithm multiplication table
  const d = [
    [0, 1, 2, 3, 4, 5, 6, 7, 8, 9],
    [1, 2, 3, 4, 0, 6, 7, 8, 9, 5],
    [2, 3, 4, 0, 1, 7, 8, 9, 5, 6],
    [3, 4, 0, 1, 2, 8, 9, 5, 6, 7],
    [4, 0, 1, 2, 3, 9, 5, 6, 7, 8],
    [5, 9, 8, 7, 6, 0, 4, 3, 2, 1],
    [6, 5, 9, 8, 7, 1, 0, 4, 3, 2],
    [7, 6, 5, 9, 8, 2, 1, 0, 4, 3],
    [8, 7, 6, 5, 9, 3, 2, 1, 0, 4],
    [9, 8, 7, 6, 5, 4, 3, 2, 1, 0]
  ];
  
  // Permutation table
  const p = [
    [0, 1, 2, 3, 4, 5, 6, 7, 8, 9],
    [1, 5, 7, 6, 2, 8, 3, 0, 9, 4],
    [5, 8, 0, 3, 7, 9, 6, 1, 4, 2],
    [8, 9, 1, 6, 0, 4, 3, 5, 2, 7],
    [9, 4, 5, 3, 1, 2, 6, 8, 7, 0],
    [4, 2, 8, 6, 5, 7, 3, 9, 0, 1],
    [2, 7, 9, 3, 8, 0, 6, 4, 1, 5],
    [7, 0, 4, 6, 9, 1, 3, 2, 5, 8]
  ];
  
  let c = 0;
  const myArray = aadhar.split('').reverse();
  
  for (let i = 0; i < myArray.length; i++) {
    c = d[c][p[((i + 1) % 8)][parseInt(myArray[i], 10)]];
  }
  
  return c === 0;
};

/**
 * Additional utility function to normalize extracted data
 */
export const normalizeAadharData = (data: AadharData): AadharData => {
  return {
    name: data.name?.trim() || '',
    gender: normalizeGender(data.gender),
    dob: normalizeDateOfBirth(data.dob),
    aadhar_number: data.aadhar_number?.replace(/\s|-/g, '') || '',
    address: data.address?.trim().replace(/\s+/g, ' ') || '',
  };
};

/**
 * Normalize gender to standard format
 */
const normalizeGender = (gender: string): string => {
  if (!gender) return '';
  
  const normalized = gender.toLowerCase().trim();
  
  if (normalized === 'male' || normalized === 'm' || normalized === 'पुरुष') {
    return 'male';
  } else if (normalized === 'female' || normalized === 'f' || normalized === 'महिला' || normalized === 'स्त्री') {
    return 'female';
  } else if (normalized === 'other' || normalized === 'o' || normalized === 'transgender') {
    return 'other';
  }
  
  return gender; // Return original if no match
};

/**
 * Normalize date to YYYY-MM-DD format
 */
const normalizeDateOfBirth = (dob: string): string => {
  if (!dob) return '';
  
  // Try to parse and convert to YYYY-MM-DD format
  const dateFormats = [
    /^(\d{1,2})[\/\-\.](\d{1,2})[\/\-\.](\d{4})$/, // DD/MM/YYYY
    /^(\d{4})[\/\-\.](\d{1,2})[\/\-\.](\d{1,2})$/, // YYYY/MM/DD
    /^(\d{1,2})[\/\-\.](\d{1,2})[\/\-\.](\d{2})$/,  // DD/MM/YY
  ];
  
  for (const format of dateFormats) {
    const match = dob.match(format);
    if (match) {
      let day: number, month: number, year: number;
      
      if (format === dateFormats[0]) { // DD/MM/YYYY
        day = parseInt(match[1], 10);
        month = parseInt(match[2], 10);
        year = parseInt(match[3], 10);
      } else if (format === dateFormats[1]) { // YYYY/MM/DD
        year = parseInt(match[1], 10);
        month = parseInt(match[2], 10);
        day = parseInt(match[3], 10);
      } else { // DD/MM/YY
        day = parseInt(match[1], 10);
        month = parseInt(match[2], 10);
        year = parseInt(match[3], 10);
        
        // Convert 2-digit year to 4-digit
        if (year >= 0 && year <= 30) {
          year += 2000;
        } else if (year >= 31 && year <= 99) {
          year += 1900;
        }
      }
      
      // Format as YYYY-MM-DD
      const formattedDate = `${year}-${month.toString().padStart(2, '0')}-${day.toString().padStart(2, '0')}`;
      
      // Validate the constructed date
      const testDate = new Date(year, month - 1, day);
      if (testDate.getFullYear() === year && 
          testDate.getMonth() === month - 1 && 
          testDate.getDate() === day) {
        return formattedDate;
      }
    }
  }
  
  return dob; // Return original if no valid format found
};