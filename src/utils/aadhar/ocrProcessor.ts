/**
 * OCR processing utilities for Aadhar card text extraction
 * Uses Tesseract.js for offline OCR capabilities
 */

import { createWorker } from 'tesseract.js';

/**
 * Extract text from processed Aadhar card image using Tesseract OCR
 * @param imageData - Processed image data optimized for OCR
 * @returns Promise<string> - Extracted text from the image
 */
export const extractAadharFields = async (imageData: ImageData): Promise<string> => {
  // Create a canvas to convert ImageData to blob
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  
  if (!ctx) {
    throw new Error('Could not get canvas context for OCR processing');
  }
  
  canvas.width = imageData.width;
  canvas.height = imageData.height;
  ctx.putImageData(imageData, 0, 0);
  
  // Convert canvas to blob
  const blob = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (blob) {
        resolve(blob);
      } else {
        reject(new Error('Failed to convert canvas to blob'));
      }
    }, 'image/png');
  });
  
  // Initialize Tesseract worker
  const worker = await createWorker('eng+hin', 1, {
    logger: (m) => {
      if (m.status === 'recognizing text') {
        console.log(`OCR Progress: ${Math.round(m.progress * 100)}%`);
      }
    }
  });
  
  try {
    // Configure Tesseract for better Aadhar card recognition
    await worker.setParameters({
      tessedit_char_whitelist: 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789.,/:-\u0905-\u097F', // English + Devanagari
    });
    
    // Perform OCR
    const { data: { text } } = await worker.recognize(blob);
    
    return text;
    
  } catch (error) {
    console.error('OCR processing error:', error);
    throw new Error(`OCR failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
    
  } finally {
    // Clean up worker
    await worker.terminate();
  }
};

/**
 * Preprocess text for better field extraction
 * @param rawText - Raw OCR output
 * @returns Cleaned and normalized text
 */
export const preprocessOCRText = (rawText: string): string => {
  return rawText
    // Remove extra whitespace and normalize line breaks
    .replace(/\s+/g, ' ')
    .replace(/\n\s*\n/g, '\n')
    // Fix common OCR mistakes for Aadhar numbers
    .replace(/[^\\d\\s]/g, (match, offset, string) => {
      // Keep numbers and spaces for Aadhar number detection
      const context = string.slice(Math.max(0, offset - 5), offset + 5);
      if (/\d/.test(context)) {
        // Common OCR mistakes in numbers
        const corrections: { [key: string]: string } = {
          'O': '0',
          'o': '0',
          'I': '1',
          'l': '1',
          '|': '1',
          'S': '5',
          's': '5',
          'G': '6',
          'B': '8',
        };
        return corrections[match] || match;
      }
      return match;
    })
    // Clean up multiple spaces
    .replace(/\s+/g, ' ')
    .trim();
};

/**
 * Extract specific fields using pattern matching and heuristics
 * @param text - Preprocessed OCR text
 * @returns Object containing extracted fields
 */
export const extractFieldsFromText = (text: string) => {
  const result = {
    name: '',
    gender: '',
    dob: '',
    aadharNumber: '',
    address: '',
    confidence: {
      name: 0,
      gender: 0,
      dob: 0,
      aadharNumber: 0,
      address: 0,
    }
  };
  
  // Split text into lines for processing
  const lines = text.split('\n').map(line => line.trim()).filter(line => line.length > 0);
  
  // Pattern definitions
  const patterns = {
    aadhar: /\b\d{4}\s?\d{4}\s?\d{4}\b/g,
    dob: /\b(\d{1,2}[\/\-\.]\d{1,2}[\/\-\.]\d{4})\b/g,
    gender: /\b(MALE|FEMALE|पुरुष|महिला|स्त्री)\b/gi,
    pincode: /\b\d{6}\b/g,
  };
  
  // Extract Aadhar number
  const aadharMatches = text.match(patterns.aadhar);
  if (aadharMatches && aadharMatches.length > 0) {
    result.aadharNumber = aadharMatches[0].replace(/\s/g, '');
    result.confidence.aadharNumber = 0.9;
  }
  
  // Extract Date of Birth
  const dobMatches = text.match(patterns.dob);
  if (dobMatches && dobMatches.length > 0) {
    result.dob = dobMatches[0];
    result.confidence.dob = 0.8;
  }
  
  // Extract Gender
  const genderMatches = text.match(patterns.gender);
  if (genderMatches && genderMatches.length > 0) {
    const gender = genderMatches[0].toLowerCase();
    if (gender === 'male' || gender === 'पुरुष') {
      result.gender = 'male';
      result.confidence.gender = 0.9;
    } else if (gender === 'female' || gender === 'महिला' || gender === 'स्त्री') {
      result.gender = 'female';
      result.confidence.gender = 0.9;
    }
  }
  
  // Extract Name (heuristic-based)
  const nameExtraction = extractNameHeuristic(lines);
  if (nameExtraction.name) {
    result.name = nameExtraction.name;
    result.confidence.name = nameExtraction.confidence;
  }
  
  // Extract Address (collect remaining meaningful lines)
  const addressExtraction = extractAddressHeuristic(lines, result);
  if (addressExtraction.address) {
    result.address = addressExtraction.address;
    result.confidence.address = addressExtraction.confidence;
  }
  
  return result;
};

/**
 * Extract name using heuristic patterns
 */
const extractNameHeuristic = (lines: string[]): { name: string; confidence: number } => {
  // Skip common headers and look for name patterns
  const skipPatterns = [
    /government\s+of\s+india/i,
    /भारत\s+सरकार/i,
    /aadhaar/i,
    /आधार/i,
    /unique\s+identification/i,
    /authority\s+of\s+india/i,
  ];
  
  for (const line of lines) {
    // Skip headers
    if (skipPatterns.some(pattern => pattern.test(line))) {
      continue;
    }
    
    // Skip lines with numbers (likely not names)
    if (/\d/.test(line)) {
      continue;
    }
    
    // Look for name-like patterns
    if (line.length > 3 && line.length < 50) {
      // Remove special characters and check if it looks like a name
      const cleanLine = line.replace(/[^\\w\\s]/g, '').trim();
      const words = cleanLine.split(/\s+/);
      
      // Names typically have 1-4 words, each starting with capital letter
      if (words.length >= 1 && words.length <= 4) {
        const hasProperCase = words.every(word => 
          word.length > 0 && 
          /^[A-Z\u0905-\u097F]/.test(word[0]) // Starts with capital or Devanagari
        );
        
        if (hasProperCase) {
          return {
            name: cleanLine,
            confidence: 0.7 + (hasProperCase ? 0.2 : 0)
          };
        }
      }
    }
  }
  
  return { name: '', confidence: 0 };
};

/**
 * Extract address using heuristic patterns
 */
const extractAddressHeuristic = (lines: string[], extractedData: any): { address: string; confidence: number } => {
  const addressLines: string[] = [];
  let collectingAddress = false;
  
  // Address indicators
  const addressIndicators = [
    /address/i,
    /पता/i,
    /s\/o|d\/o|w\/o/i, // Son of, Daughter of, Wife of
    /village|dist|state|pin/i,
    /\d{6}/, // PIN code
  ];
  
  for (const line of lines) {
    // Skip if this line contains already extracted data
    if (extractedData.aadharNumber && line.includes(extractedData.aadharNumber.replace(/\s/g, ''))) {
      continue;
    }
    if (extractedData.dob && line.includes(extractedData.dob)) {
      continue;
    }
    if (extractedData.name && line.toLowerCase().includes(extractedData.name.toLowerCase())) {
      continue;
    }
    
    // Start collecting address when indicators found
    if (addressIndicators.some(pattern => pattern.test(line))) {
      collectingAddress = true;
      
      // Don't include the indicator line itself unless it has substantial content
      if (line.length > 10) {
        addressLines.push(line);
      }
      continue;
    }
    
    // Continue collecting if we've started and line looks address-like
    if (collectingAddress && line.length > 5) {
      addressLines.push(line);
    }
  }
  
  if (addressLines.length > 0) {
    const address = addressLines
      .filter(line => line.length > 3)
      .join(', ')
      .replace(/,\s*,/g, ',')
      .trim();
    
    return {
      address,
      confidence: Math.min(0.8, 0.4 + (addressLines.length * 0.1))
    };
  }
  
  return { address: '', confidence: 0 };
};
