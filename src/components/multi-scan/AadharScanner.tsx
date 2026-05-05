import React, { useState, useRef } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Camera, Upload, Loader2, CheckCircle, AlertCircle } from 'lucide-react';
import { useToast } from '@/components/ui/use-toast';
import Tesseract from 'tesseract.js';
import { AadharData } from '@/types/multiScan';

interface AadharScannerProps {
  onDataExtracted: (data: AadharData) => void;
  onSkip: () => void;
}

export const AadharScanner: React.FC<AadharScannerProps> = ({ onDataExtracted, onSkip }) => {
  const [isProcessing, setIsProcessing] = useState(false);
  const [extractedText, setExtractedText] = useState('');
  const [status, setStatus] = useState<'idle' | 'processing' | 'success' | 'error'>('idle');
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { toast } = useToast();

  const parseAadharText = (text: string): AadharData => {
    // Simple pattern matching for Aadhar card data
    // This is a basic implementation - enhance with more robust patterns
    const lines = text.split('\n').map(line => line.trim()).filter(Boolean);
    
    const data: AadharData = {};
    
    // Try to extract name (usually appears after "To" or on first few lines)
    const namePattern = /^[A-Z][a-zA-Z\s]+$/;
    for (let i = 0; i < Math.min(5, lines.length); i++) {
      if (namePattern.test(lines[i]) && lines[i].length > 3) {
        data.name = lines[i];
        break;
      }
    }
    
    // Extract DOB (formats: DD/MM/YYYY, DD-MM-YYYY)
    const dobPattern = /(\d{2}[/-]\d{2}[/-]\d{4})/;
    const dobMatch = text.match(dobPattern);
    if (dobMatch) {
      data.dob = dobMatch[1].replace(/\//g, '-');
    }
    
    // Extract gender
    if (text.includes('MALE') || text.includes('Male')) data.gender = 'Male';
    if (text.includes('FEMALE') || text.includes('Female')) data.gender = 'Female';
    
    // Extract PIN code (6 digits)
    const pinPattern = /\b\d{6}\b/;
    const pinMatch = text.match(pinPattern);
    if (pinMatch) {
      data.pinCode = pinMatch[0];
    }
    
    // Try to extract address (lines between name and PIN)
    const addressLines: string[] = [];
    let foundName = false;
    for (const line of lines) {
      if (data.name && line.includes(data.name)) {
        foundName = true;
        continue;
      }
      if (foundName && !dobPattern.test(line) && !line.includes('MALE') && !line.includes('FEMALE')) {
        addressLines.push(line);
      }
    }
    if (addressLines.length > 0) {
      data.address = addressLines.join(', ');
    }
    
    return data;
  };

  const processImage = async (file: File) => {
    setIsProcessing(true);
    setStatus('processing');
    
    try {
      toast({
        title: 'Processing Aadhar Card',
        description: 'Extracting text using OCR...',
      });

      const { data: { text } } = await Tesseract.recognize(file, 'eng');

      setExtractedText(text);

      // Parse the extracted text
      const parsedData = parseAadharText(text);
      
      if (parsedData.name || parsedData.dob) {
        setStatus('success');
        toast({
          title: 'Aadhar Scan Successful',
          description: 'Data extracted successfully. Please verify and edit if needed.',
        });
        onDataExtracted(parsedData);
      } else {
        setStatus('error');
        toast({
          title: 'Low Quality Scan',
          description: 'Could not extract data clearly. Please use manual entry.',
          variant: 'destructive'
        });
      }
    } catch (error) {
      setStatus('error');
      toast({
        title: 'OCR Failed',
        description: 'Failed to process image. Please try again or use manual entry.',
        variant: 'destructive'
      });
    } finally {
      setIsProcessing(false);
    }
  };

  const handleFileSelect = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      if (!file.type.startsWith('image/')) {
        toast({
          title: 'Invalid File',
          description: 'Please select an image file',
          variant: 'destructive'
        });
        return;
      }
      if (file.size > 10 * 1024 * 1024) {
        toast({
          title: 'File Too Large',
          description: 'Please select an image smaller than 10MB',
          variant: 'destructive'
        });
        return;
      }
      processImage(file);
    }
  };

  const StatusIcon = () => {
    switch (status) {
      case 'processing':
        return <Loader2 className="h-12 w-12 animate-spin text-blue-600" />;
      case 'success':
        return <CheckCircle className="h-12 w-12 text-green-600" />;
      case 'error':
        return <AlertCircle className="h-12 w-12 text-destructive" />;
      default:
        return <Camera className="h-12 w-12 text-muted-foreground" />;
    }
  };

  return (
    <Card className="border-border">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Camera className="h-5 w-5" />
          Aadhar Card Scanner
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="flex flex-col items-center justify-center p-8 border-2 border-dashed border-border rounded-lg bg-muted/30">
          <StatusIcon />
          
          <p className="mt-4 text-sm text-muted-foreground text-center">
            {status === 'idle' && 'Upload a clear image of the Aadhar card'}
            {status === 'processing' && 'Processing image with OCR...'}
            {status === 'success' && 'Data extracted successfully!'}
            {status === 'error' && 'Failed to extract data. Please try again.'}
          </p>

          {!isProcessing && status !== 'success' && (
            <>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                onChange={handleFileSelect}
                className="hidden"
              />
              <Button
                onClick={() => fileInputRef.current?.click()}
                className="mt-4"
                disabled={isProcessing}
              >
                <Upload className="mr-2 h-4 w-4" />
                Upload Aadhar Image
              </Button>
            </>
          )}
        </div>

        {extractedText && (
          <details className="text-xs">
            <summary className="cursor-pointer text-muted-foreground mb-2">
              View extracted text (debug)
            </summary>
            <pre className="p-2 bg-muted rounded text-[10px] overflow-auto max-h-32">
              {extractedText}
            </pre>
          </details>
        )}

        <div className="flex gap-2">
          <Button
            variant="outline"
            onClick={onSkip}
            className="flex-1"
            disabled={isProcessing}
          >
            Skip OCR / Manual Entry
          </Button>
          {status === 'success' && (
            <Button
              onClick={() => fileInputRef.current?.click()}
              variant="secondary"
              className="flex-1"
            >
              Scan Another Card
            </Button>
          )}
        </div>

        <p className="text-xs text-muted-foreground">
          <strong>Privacy:</strong> OCR runs entirely in your browser. No Aadhar image is uploaded to any server.
        </p>
      </CardContent>
    </Card>
  );
};
