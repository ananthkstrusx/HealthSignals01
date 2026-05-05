import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { CheckCircle, Smartphone } from 'lucide-react';

/**
 * Example JSON output from Aadhar scanner
 * This demonstrates the expected data structure after successful scanning
 */
const AadharScannerExample: React.FC = () => {
  const exampleOutput = {
    "name": "राम कुमार सिंह",
    "gender": "male", 
    "dob": "15/03/1985",
    "aadhar_number": "123456789012",
    "address": "House No 45, Gandhi Nagar, New Delhi, 110001"
  };

  return (
    <Card className="border-green-200 bg-green-50">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <CheckCircle className="h-5 w-5 text-green-600" />
          Example Scan Output
        </CardTitle>
        <div className="flex items-center gap-2">
          <Badge variant="default">JSON Format</Badge>
          <Badge variant="outline">Multi-language Support</Badge>
        </div>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          <p className="text-sm text-gray-600">
            After scanning an Aadhar card, the system outputs structured data in JSON format:
          </p>
          
          <pre className="bg-gray-100 p-4 rounded-lg text-sm overflow-auto">
            {JSON.stringify(exampleOutput, null, 2)}
          </pre>

          <div className="grid grid-cols-2 gap-4 text-sm">
            <div>
              <strong>Features:</strong>
              <ul className="mt-1 list-disc list-inside text-gray-600">
                <li>Offline OCR processing</li>
                <li>Multi-language text extraction</li>
                <li>Real-time validation</li>
                <li>Mobile-optimized UI</li>
              </ul>
            </div>
            <div>
              <strong>Supported Languages:</strong>
              <ul className="mt-1 list-disc list-inside text-gray-600">
                <li>English</li>
                <li>Hindi (देवनागरी)</li>
                <li>Tamil (தமிழ்)</li>
                <li>Mixed script cards</li>
              </ul>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
};

export default AadharScannerExample;