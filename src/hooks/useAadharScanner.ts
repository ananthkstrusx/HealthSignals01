import { useState, useCallback } from 'react';
import { Camera, CameraResultType, CameraSource, Photo } from '@capacitor/camera';
import { Haptics, ImpactStyle } from '@capacitor/haptics';
import { Device } from '@capacitor/device';
import Tesseract from 'tesseract.js';
import { AadharData } from '@/components/aibvm/AadharCardScanner';

/**
 * Custom hook for Aadhar card scanning functionality
 * Provides reusable OCR and image processing capabilities
 */
export const useAadharScanner = () => {
  const [isScanning, setIsScanning] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [progress, setProgress] = useState(0);
  const [lastScanResult, setLastScanResult] = useState<AadharData | null>(null);

  /**
   * Enhanced OCR processing with multiple language support
   * Optimized for Indian Aadhar cards with English, Hindi, and Tamil text
   */
  const processImageWithOCR = useCallback(async (imageData: string): Promise<string> => {
    setProgress(20);
    
    try {
      console.log('🔍 Starting enhanced OCR processing...');
      
      // Create OCR worker with multi-language support
      const worker = await Tesseract.createWorker('eng+hin+tam', 1, {
        logger: (m) => {
          if (m.status === 'recognizing text') {
            setProgress(30 + (m.progress * 50));
          }
        }
      });

      // Configure OCR parameters for Aadhar cards
      await worker.setParameters({
        // Whitelist characters commonly found on Aadhar cards
        tessedit_char_whitelist: 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789./,-: ()[]',
        
        // Page segmentation mode - treat image as a single uniform block
        tessedit_pageseg_mode: Tesseract.PSM.SINGLE_BLOCK,
        
        // OCR Engine Mode - use both LSTM and legacy engines
        tessedit_ocr_engine_mode: Tesseract.OEM.TESSERACT_LSTM_COMBINED,
        
        // Improve digit recognition for Aadhar numbers
        classify_enable_learning: '1',
        classify_enable_adaptive_matcher: '1',
        
        // Language model configurations
        load_system_dawg: '1',
        load_freq_dawg: '1',
        load_punc_dawg: '1',
        load_number_dawg: '1',
        load_unambig_dawg: '1',
        load_bigram_dawg: '1',
        load_fixed_length_dawgs: '1',
        
        // Character recognition improvements
        preserve_interword_spaces: '1',
        
        // Noise reduction
        textord_noise_normratio: 2,
        textord_noise_sizelimit: 0.5,
        
        // Line and word recognition
        textord_min_linesize: 1.25,
        
        // Additional language-specific parameters for Indian languages
        hindi_use_devanagari_digits: 1,
        tamil_use_traditional_digits: 1
      });

      // Process the image
      const { data: { text, confidence } } = await worker.recognize(imageData);
      
      // Clean up
      await worker.terminate();
      
      setProgress(85);
      
      console.log(`✅ OCR completed with confidence: ${confidence}%`);
      console.log('Extracted text:', text);
      
      return text;
    } catch (error) {
      console.error('❌ OCR processing failed:', error);
      throw new Error(`OCR processing failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }, []);

  /**
   * Advanced Aadhar text parsing with improved regex patterns
   * Handles multiple formats and languages
   */
  const parseAadharText = useCallback((text: string): AadharData => {
    console.log('📝 Advanced Aadhar text parsing...');
    
    // Normalize and clean text
    const cleanText = text
      .replace(/\n+/g, ' ')
      .replace(/\s+/g, ' ')
      .replace(/[|]/g, 'I') // Common OCR mistake
      .replace(/[O]/g, '0') // Common OCR mistake for numbers
      .trim();
    
    console.log('Cleaned text for parsing:', cleanText);

    // Enhanced regex patterns for better accuracy
    const patterns = {
      // Aadhar number: Multiple patterns to catch various formats
      aadhar: [
        /(?:\b|^)(\d{4}\s?\d{4}\s?\d{4})(?:\b|$)/g,
        /(?:Aadhaar|आधार|UIDAI)[\s\w]*?(\d{4}\s?\d{4}\s?\d{4})/gi,
        /(?:UID|aadhaar no|card no)[\s:]*(\d{4}\s?\d{4}\s?\d{4})/gi
      ],
      
      // Date of birth: Enhanced patterns for multiple formats
      dob: [
        /(?:DOB|Date of Birth|Birth|जन्म|பிறந்த|जन्म तिथि)[\s:]*(\d{1,2}[\/\-\.]\d{1,2}[\/\-\.]\d{4})/gi,
        /(?:DOB|Date of Birth|Birth|जन्म|பிறந்த)[\s:]*(\d{4}[\/\-\.]\d{1,2}[\/\-\.]\d{1,2})/gi,
        /(\d{1,2}[\/\-\.]\d{1,2}[\/\-\.]\d{4})/g,
        /(\d{4}[\/\-\.]\d{1,2}[\/\-\.]\d{1,2})/g
      ],
      
      // Gender: Multiple language support
      gender: [
        /(?:Gender|Sex|लिंग|பாலினம்)[\s:]*([MF]|Male|Female|Other|पुरुष|महिला|अन्य|ஆண்|பெண்)/gi,
        /\b(Male|Female|Other|पुरुष|महिला|अन्य|ஆண்|பெண்)\b/gi
      ],
      
      // Name: Enhanced patterns with language support
      name: [
        /(?:Name|नाम|பெயர்)[\s:]*([A-Za-z\u0900-\u097F\u0B80-\u0BFF\s]{2,50})/gi,
        /^([A-Z][a-z]+(?:\s[A-Z][a-z]+)*)/m, // First line name pattern
        /(?:श्री|श्रीमती|डॉ|Mr|Mrs|Dr)[\s.]*([\u0900-\u097F\u0B80-\u0BFF\w\s]{2,50})/gi
      ]
    };

    // Extract Aadhar number
    let aadharNumber = '';
    for (const pattern of patterns.aadhar) {
      const matches = cleanText.match(pattern);
      if (matches && matches.length > 0) {
        aadharNumber = matches[0].replace(/\s/g, '').replace(/\D/g, '');
        if (aadharNumber.length === 12) break;
      }
    }

    // Extract DOB
    let dob = '';
    for (const pattern of patterns.dob) {
      const match = pattern.exec(cleanText);
      if (match) {
        dob = match[1];
        break;
      }
    }

    // Extract Gender
    let gender = '';
    for (const pattern of patterns.gender) {
      const match = pattern.exec(cleanText);
      if (match) {
        const genderValue = match[1].toLowerCase();
        if (genderValue.includes('m') || genderValue.includes('पुरुष') || genderValue.includes('ஆண்')) {
          gender = 'male';
        } else if (genderValue.includes('f') || genderValue.includes('महिला') || genderValue.includes('பெண்')) {
          gender = 'female';
        } else {
          gender = 'other';
        }
        break;
      }
    }

    // Extract Name
    let name = '';
    for (const pattern of patterns.name) {
      const match = pattern.exec(cleanText);
      if (match && match[1]) {
        const extractedName = match[1].trim();
        // Validate name length and content
        if (extractedName.length >= 2 && extractedName.length <= 50) {
          name = extractedName;
          break;
        }
      }
    }

    // Extract Address (improved logic)
    let address = '';
    const addressKeywords = ['Address', 'पता', 'முகவரி', 'C/O', 'S/O', 'D/O', 'W/O'];
    const textLines = text.split('\n').filter(line => line.trim().length > 5);
    
    // Find address section
    let addressStartIndex = -1;
    for (let i = 0; i < textLines.length; i++) {
      const line = textLines[i];
      if (addressKeywords.some(keyword => line.includes(keyword))) {
        addressStartIndex = i;
        break;
      }
    }
    
    if (addressStartIndex !== -1) {
      // Take next 2-3 lines as address
      const addressLines = textLines
        .slice(addressStartIndex, addressStartIndex + 3)
        .map(line => line.replace(/^(Address|पता|முகவரி|C\/O|S\/O|D\/O|W\/O)[\s:]*/, '').trim())
        .filter(line => line.length > 3);
      
      address = addressLines.join(', ');
    }

    // Fallback address extraction
    if (!address) {
      const nonPersonalLines = textLines
        .filter(line => {
          const lower = line.toLowerCase();
          return !lower.includes('government') && 
                 !lower.includes('india') && 
                 !lower.includes('uidai') &&
                 !lower.includes(name.toLowerCase()) &&
                 !lower.includes(aadharNumber) &&
                 line.length > 10;
        })
        .slice(0, 2);
      
      address = nonPersonalLines.join(', ');
    }

    const extractedData: AadharData = {
      name: name || 'Not detected',
      gender: gender || 'Not detected',
      dob: dob || 'Not detected',
      aadhar_number: aadharNumber || 'Not detected',
      address: address || 'Not detected'
    };

    console.log('✅ Advanced parsing completed:', extractedData);
    setLastScanResult(extractedData);
    
    return extractedData;
  }, []);

  /**
   * Capture and process image from camera
   */
  const scanAadharCard = useCallback(async (): Promise<AadharData> => {
    try {
      setIsScanning(true);
      setProgress(5);

      // Get device info
      const deviceInfo = await Device.getInfo();
      
      // Haptic feedback
      if (deviceInfo.platform !== 'web') {
        await Haptics.impact({ style: ImpactStyle.Light });
      }

      console.log('📷 Capturing Aadhar card image...');
      
      // Capture image with optimal settings for OCR
      const photo: Photo = await Camera.getPhoto({
        quality: 95, // High quality for better OCR
        allowEditing: false,
        resultType: CameraResultType.DataUrl,
        source: CameraSource.Camera,
        width: 1600, // Optimal resolution for OCR
        height: 1200,
        correctOrientation: true,
        saveToGallery: false,
        presentationStyle: 'fullscreen'
      });

      if (!photo.dataUrl) {
        throw new Error('Failed to capture image');
      }

      setProgress(15);
      setIsProcessing(true);

      console.log('⚙️ Processing image with OCR...');
      
      // Process image with OCR
      const extractedText = await processImageWithOCR(photo.dataUrl);
      setProgress(90);

      // Parse text to extract structured data
      const parsedData = parseAadharText(extractedText);
      setProgress(100);

      // Success haptic feedback
      if (deviceInfo.platform !== 'web') {
        await Haptics.impact({ style: ImpactStyle.Medium });
      }

      console.log('✅ Aadhar card scan completed successfully');
      
      return parsedData;

    } catch (error) {
      console.error('❌ Aadhar scan failed:', error);
      
      // Error haptic feedback
      const deviceInfo = await Device.getInfo();
      if (deviceInfo.platform !== 'web') {
        await Haptics.impact({ style: ImpactStyle.Heavy });
      }
      
      throw error;
    } finally {
      setIsScanning(false);
      setIsProcessing(false);
    }
  }, [processImageWithOCR, parseAadharText]);

  /**
   * Reset scanner state
   */
  const resetScanner = useCallback(() => {
    setIsScanning(false);
    setIsProcessing(false);
    setProgress(0);
    setLastScanResult(null);
  }, []);

  return {
    // State
    isScanning,
    isProcessing,
    progress,
    lastScanResult,
    
    // Actions
    scanAadharCard,
    resetScanner,
    
    // Utilities
    processImageWithOCR,
    parseAadharText
  };
};

export default useAadharScanner;