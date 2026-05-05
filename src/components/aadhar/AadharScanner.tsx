import React, { useState, useRef, useCallback, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { CameraIcon, ScanLine, RefreshCw, CheckCircle, AlertCircle, X } from 'lucide-react';
import { useCleanCamera } from '@/hooks/useCleanCamera';
import { processAadharImage } from '@/utils/aadhar/imageProcessor';
import { extractAadharFields } from '@/utils/aadhar/ocrProcessor';
import { validateAadharData } from '@/utils/aadhar/validator';
import { AadharData } from '@/types/aadhar';

interface AadharScannerProps {
  onDataExtracted: (data: AadharData) => void;
  onClose: () => void;
}

export const AadharScanner: React.FC<AadharScannerProps> = ({ onDataExtracted, onClose }) => {
  const { videoRef, canvasRef, isActive, hasPermission, error, captureFrame, ensureVideoPlayback, cleanup } = useCleanCamera();
  const [isProcessing, setIsProcessing] = useState(false);
  const [scanProgress, setScanProgress] = useState('');
  const [extractedData, setExtractedData] = useState<AadharData | null>(null);
  const [validationErrors, setValidationErrors] = useState<string[]>([]);
  const [showOverlay, setShowOverlay] = useState(true);
  const overlayRef = useRef<HTMLDivElement>(null);

  // Auto-scan timer
  const autoScanRef = useRef<NodeJS.Timeout>();
  const [autoScanEnabled, setAutoScanEnabled] = useState(true);

  useEffect(() => {
    if (isActive && autoScanEnabled && !isProcessing) {
      autoScanRef.current = setTimeout(() => {
        handleCapture();
      }, 3000); // Auto-scan every 3 seconds
    }

    return () => {
      if (autoScanRef.current) {
        clearTimeout(autoScanRef.current);
      }
    };
  }, [isActive, autoScanEnabled, isProcessing]);

  useEffect(() => {
    // Cleanup camera on unmount
    return () => {
      cleanup();
    };
  }, [cleanup]);

  const handleCapture = useCallback(async () => {
    if (!isActive || isProcessing) return;

    setIsProcessing(true);
    setScanProgress('Capturing image...');
    setAutoScanEnabled(false);

    try {
      // Ensure video is playing
      await ensureVideoPlayback();
      
      // Capture frame from video
      const imageData = captureFrame();
      if (!imageData) {
        throw new Error('Failed to capture image from camera');
      }

      setScanProgress('Processing image...');
      
      // Process the captured image (crop, enhance, etc.)
      const processedImage = await processAadharImage(imageData);
      
      setScanProgress('Extracting text using OCR...');
      
      // Extract text using OCR
      const rawText = await extractAadharFields(processedImage);
      
      setScanProgress('Parsing Aadhar fields...');
      
      // Parse the extracted text into structured data
      const aadharData = parseAadharText(rawText);
      
      setScanProgress('Validating extracted data...');
      
      // Validate the extracted data
      const validation = validateAadharData(aadharData);
      
      if (validation.isValid) {
        setExtractedData(aadharData);
        setValidationErrors([]);
        setScanProgress('Scan completed successfully!');
        
        // Automatically use the data if validation passes
        setTimeout(() => {
          onDataExtracted(aadharData);
        }, 1500);
      } else {
        setValidationErrors(validation.errors);
        setScanProgress('Validation failed. Please try again.');
        setAutoScanEnabled(true);
      }
      
    } catch (error) {
      console.error('Aadhar scanning error:', error);
      setScanProgress(`Error: ${error instanceof Error ? error.message : 'Unknown error'}`);
      setAutoScanEnabled(true);
    } finally {
      setIsProcessing(false);
    }
  }, [isActive, isProcessing, ensureVideoPlayback, captureFrame, onDataExtracted]);

  const parseAadharText = (text: string): AadharData => {
    // Enhanced parsing logic for Aadhar card text
    const lines = text.split('\n').map(line => line.trim()).filter(line => line.length > 0);
    
    const result: AadharData = {
      name: '',
      gender: '',
      dob: '',
      aadhar_number: '',
      address: ''
    };

    // Patterns for different fields
    const aadharPattern = /\b\d{4}\s?\d{4}\s?\d{4}\b/;
    const dobPattern = /\b(\d{1,2}[\/\-\.]\d{1,2}[\/\-\.]\d{4})\b/;
    const genderPattern = /\b(MALE|FEMALE|पुरुष|महिला|स्त्री)\b/i;
    
    let nameFound = false;
    let addressLines: string[] = [];
    let collectingAddress = false;

    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];
      const upperLine = line.toUpperCase();
      
      // Skip common headers
      if (upperLine.includes('GOVERNMENT OF INDIA') || 
          upperLine.includes('भारत सरकार') ||
          upperLine.includes('AADHAAR') ||
          upperLine.includes('आधार')) {
        continue;
      }
      
      // Extract Aadhar number (12 digits)
      const aadharMatch = line.match(aadharPattern);
      if (aadharMatch && !result.aadhar_number) {
        result.aadhar_number = aadharMatch[0].replace(/\s/g, '');
      }
      
      // Extract DOB
      const dobMatch = line.match(dobPattern);
      if (dobMatch && !result.dob) {
        result.dob = dobMatch[1];
      }
      
      // Extract Gender
      const genderMatch = line.match(genderPattern);
      if (genderMatch && !result.gender) {
        const gender = genderMatch[1].toLowerCase();
        if (gender === 'male' || gender === 'पुरुष') {
          result.gender = 'male';
        } else if (gender === 'female' || gender === 'महिला' || gender === 'स्त्री') {
          result.gender = 'female';
        }
      }
      
      // Extract Name (usually appears after headers and before DOB/Gender)
      if (!nameFound && !result.name && 
          !aadharMatch && !dobMatch && !genderMatch &&
          line.length > 3 && line.length < 50 &&
          !line.match(/\d{6}/) && // Skip PIN codes
          !upperLine.includes('ADDRESS') &&
          !upperLine.includes('पता')) {
        
        // Clean the name
        const cleanName = line.replace(/[^\w\s]/g, '').trim();
        if (cleanName.length > 2) {
          result.name = cleanName;
          nameFound = true;
        }
      }
      
      // Start collecting address after finding address keywords or after basic info
      if ((upperLine.includes('ADDRESS') || upperLine.includes('पता') || 
           upperLine.includes('S/O') || upperLine.includes('D/O') || upperLine.includes('W/O')) ||
          (collectingAddress)) {
        collectingAddress = true;
        
        // Skip the address header itself
        if (!upperLine.includes('ADDRESS') && !upperLine.includes('पता')) {
          addressLines.push(line);
        }
      }
      
      // Also collect address if we've found basic info and line looks like address
      if (result.name && result.dob && !collectingAddress) {
        if (line.match(/\d{6}/) || // PIN code
            line.length > 20 || // Long lines likely to be address
            upperLine.includes('VILLAGE') || upperLine.includes('DIST') ||
            upperLine.includes('STATE') || upperLine.includes('PIN')) {
          collectingAddress = true;
          addressLines.push(line);
        }
      }
    }
    
    // Clean and join address
    if (addressLines.length > 0) {
      result.address = addressLines
        .filter(line => line.length > 3)
        .join(', ')
        .replace(/,\s*,/g, ',')
        .trim();
    }
    
    return result;
  };

  const handleRetry = () => {
    setExtractedData(null);
    setValidationErrors([]);
    setScanProgress('');
    setAutoScanEnabled(true);
  };

  const handleUseData = () => {
    if (extractedData) {
      onDataExtracted(extractedData);
    }
  };

  if (error) {
    return (
      <Card className="max-w-md mx-auto">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-destructive">
            <AlertCircle className="h-5 w-5" />
            Camera Access Error
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <p className="text-sm text-muted-foreground">{error}</p>
          <div className="flex gap-2">
            <Button onClick={onClose} variant="outline" className="flex-1">
              Close
            </Button>
          </div>
        </CardContent>
      </Card>
    );
  }

  if (!hasPermission) {
    return (
      <Card className="max-w-md mx-auto">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <CameraIcon className="h-5 w-5" />
            Camera Permission Required
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <p className="text-sm text-muted-foreground">
            Please allow camera access to scan your Aadhar card.
          </p>
          <Badge variant="outline" className="w-fit">
            Offline Scanning Available
          </Badge>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="fixed inset-0 bg-black/80 flex items-center justify-center z-50 p-4">
      <div className="relative w-full max-w-lg bg-background rounded-lg overflow-hidden">
        {/* Header */}
        <div className="p-4 border-b bg-background/95 backdrop-blur">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <ScanLine className="h-5 w-5 text-primary" />
              <h3 className="font-semibold">Aadhar Card Scanner</h3>
            </div>
            <Button variant="ghost" size="sm" onClick={onClose}>
              <X className="h-4 w-4" />
            </Button>
          </div>
          {scanProgress && (
            <p className="text-sm text-muted-foreground mt-2">{scanProgress}</p>
          )}
        </div>

        {/* Camera View */}
        <div className="relative aspect-[4/3] bg-black">
          <video
            ref={videoRef}
            className="w-full h-full object-cover"
            playsInline
            muted
          />
          <canvas
            ref={canvasRef}
            className="hidden"
          />
          
          {/* Aadhar Card Overlay */}
          {showOverlay && isActive && (
            <div 
              ref={overlayRef}
              className="absolute inset-4 border-2 border-primary rounded-lg bg-transparent"
              style={{
                boxShadow: '0 0 0 2000px rgba(0, 0, 0, 0.5)'
              }}
            >
              <div className="absolute -top-6 left-0 text-white text-sm">
                Position Aadhar card within the frame
              </div>
              {/* Corner guides */}
              <div className="absolute top-0 left-0 w-6 h-6 border-l-2 border-t-2 border-primary"></div>
              <div className="absolute top-0 right-0 w-6 h-6 border-r-2 border-t-2 border-primary"></div>
              <div className="absolute bottom-0 left-0 w-6 h-6 border-l-2 border-b-2 border-primary"></div>
              <div className="absolute bottom-0 right-0 w-6 h-6 border-r-2 border-b-2 border-primary"></div>
            </div>
          )}
          
          {/* Processing Overlay */}
          {isProcessing && (
            <div className="absolute inset-0 bg-black/60 flex items-center justify-center">
              <div className="text-center text-white">
                <RefreshCw className="h-8 w-8 animate-spin mx-auto mb-2" />
                <p className="text-sm">{scanProgress}</p>
              </div>
            </div>
          )}
        </div>

        {/* Controls */}
        <div className="p-4 space-y-4">
          {/* Validation Errors */}
          {validationErrors.length > 0 && (
            <div className="space-y-2">
              <div className="flex items-center gap-2 text-destructive text-sm font-medium">
                <AlertCircle className="h-4 w-4" />
                Validation Issues:
              </div>
              <ul className="text-sm text-muted-foreground space-y-1">
                {validationErrors.map((error, index) => (
                  <li key={index} className="flex items-center gap-2">
                    <div className="w-1 h-1 bg-destructive rounded-full"></div>
                    {error}
                  </li>
                ))}
              </ul>
            </div>
          )}
          
          {/* Extracted Data Preview */}
          {extractedData && validationErrors.length === 0 && (
            <div className="space-y-2">
              <div className="flex items-center gap-2 text-success text-sm font-medium">
                <CheckCircle className="h-4 w-4" />
                Data Extracted Successfully:
              </div>
              <div className="text-xs space-y-1 bg-muted p-3 rounded">
                <div><span className="font-medium">Name:</span> {extractedData.name}</div>
                <div><span className="font-medium">Gender:</span> {extractedData.gender}</div>
                <div><span className="font-medium">DOB:</span> {extractedData.dob}</div>
                <div><span className="font-medium">Aadhar:</span> {extractedData.aadhar_number}</div>
                <div><span className="font-medium">Address:</span> {extractedData.address}</div>
              </div>
            </div>
          )}
          
          {/* Action Buttons */}
          <div className="flex gap-2">
            {!isProcessing && !extractedData && (
              <Button onClick={handleCapture} className="flex-1" disabled={!isActive}>
                <ScanLine className="h-4 w-4 mr-2" />
                Scan Now
              </Button>
            )}
            
            {validationErrors.length > 0 && (
              <Button onClick={handleRetry} variant="outline" className="flex-1">
                <RefreshCw className="h-4 w-4 mr-2" />
                Try Again
              </Button>
            )}
            
            {extractedData && validationErrors.length === 0 && (
              <Button onClick={handleUseData} className="flex-1">
                <CheckCircle className="h-4 w-4 mr-2" />
                Use This Data
              </Button>
            )}
          </div>
          
          <div className="flex items-center justify-center gap-4 text-xs text-muted-foreground">
            <Badge variant="outline" className="text-xs">
              {autoScanEnabled ? 'Auto-scan: ON' : 'Auto-scan: OFF'}
            </Badge>
            <Badge variant="outline" className="text-xs">
              Offline Processing
            </Badge>
          </div>
        </div>
      </div>
    </div>
  );
};