import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { UserCheck, Scan, CheckCircle, AlertTriangle, Smartphone } from 'lucide-react';
import { useToast } from '@/components/ui/use-toast';
import AadharCardScanner, { AadharData } from './AadharCardScanner';

/**
 * Enhanced Participant Onboarding Form
 * Integrates with Aadhar Card Scanner for automated data entry
 */
interface ParticipantData {
  // Personal Information
  name: string;
  gender: string;
  dateOfBirth: string;
  aadharNumber: string;
  
  // Contact Information
  phoneNumber: string;
  email: string;
  address: string;
  
  // Biomarker Validation Specific
  consentGiven: boolean;
  emergencyContact: string;
  medicalHistory: string[];
  
  // Data Source
  dataSource: 'manual' | 'aadhar_scan';
  scanTimestamp?: string;
}

const ParticipantOnboardingEnhanced: React.FC = () => {
  // Form state
  const [participantData, setParticipantData] = useState<ParticipantData>({
    name: '',
    gender: '',
    dateOfBirth: '',
    aadharNumber: '',
    phoneNumber: '',
    email: '',
    address: '',
    consentGiven: false,
    emergencyContact: '',
    medicalHistory: [],
    dataSource: 'manual'
  });

  // UI state
  const [activeTab, setActiveTab] = useState('scanner');
  const [isFormValid, setIsFormValid] = useState(false);
  const [validationErrors, setValidationErrors] = useState<string[]>([]);
  const { toast } = useToast();

  /**
   * Handle data extracted from Aadhar scanner
   * Auto-populates form fields with scanned data
   */
  const handleAadharDataExtracted = (aadharData: AadharData) => {
    console.log('📝 Auto-populating form with Aadhar data:', aadharData);
    
    setParticipantData(prev => ({
      ...prev,
      name: aadharData.name !== 'Not detected' ? aadharData.name : prev.name,
      gender: aadharData.gender !== 'Not detected' ? aadharData.gender : prev.gender,
      dateOfBirth: aadharData.dob !== 'Not detected' ? formatDateForInput(aadharData.dob) : prev.dateOfBirth,
      aadharNumber: aadharData.aadhar_number !== 'Not detected' ? aadharData.aadhar_number : prev.aadharNumber,
      address: aadharData.address !== 'Not detected' ? aadharData.address : prev.address,
      dataSource: 'aadhar_scan',
      scanTimestamp: new Date().toISOString()
    }));

    // Switch to form tab to review data
    setActiveTab('form');
    
    toast({
      title: "Data Auto-Populated",
      description: "Form has been filled with scanned Aadhar card data. Please review and complete remaining fields.",
    });
  };

  /**
   * Handle validation completion from scanner
   */
  const handleScanValidation = (isValid: boolean, data: AadharData) => {
    if (isValid) {
      console.log('✅ Scan validation successful');
    } else {
      console.log('⚠️ Scan validation had issues, but data was extracted');
    }
  };

  /**
   * Format date from various formats to YYYY-MM-DD for input field
   */
  const formatDateForInput = (dateString: string): string => {
    try {
      // Handle DD/MM/YYYY format
      if (dateString.includes('/')) {
        const [day, month, year] = dateString.split('/');
        return `${year}-${month.padStart(2, '0')}-${day.padStart(2, '0')}`;
      }
      
      // Handle DD-MM-YYYY format
      if (dateString.includes('-') && dateString.split('-')[0].length <= 2) {
        const [day, month, year] = dateString.split('-');
        return `${year}-${month.padStart(2, '0')}-${day.padStart(2, '0')}`;
      }
      
      // Handle YYYY-MM-DD format (already correct)
      if (dateString.match(/^\d{4}-\d{1,2}-\d{1,2}$/)) {
        return dateString;
      }
      
      return dateString; // Return as-is if can't parse
    } catch (error) {
      console.error('Date formatting error:', error);
      return dateString;
    }
  };

  /**
   * Update form field value
   */
  const updateField = (field: keyof ParticipantData, value: any) => {
    setParticipantData(prev => ({
      ...prev,
      [field]: value
    }));
  };

  /**
   * Validate entire form
   */
  const validateForm = (): boolean => {
    const errors: string[] = [];

    // Required fields validation
    if (!participantData.name.trim()) errors.push('Name is required');
    if (!participantData.gender) errors.push('Gender is required');
    if (!participantData.dateOfBirth) errors.push('Date of birth is required');
    if (!participantData.aadharNumber.trim()) errors.push('Aadhar number is required');
    if (!participantData.phoneNumber.trim()) errors.push('Phone number is required');
    if (!participantData.address.trim()) errors.push('Address is required');

    // Format validations
    if (participantData.aadharNumber && !/^\d{12}$/.test(participantData.aadharNumber.replace(/\s/g, ''))) {
      errors.push('Aadhar number must be 12 digits');
    }

    if (participantData.phoneNumber && !/^[6-9]\d{9}$/.test(participantData.phoneNumber.replace(/\D/g, ''))) {
      errors.push('Phone number must be a valid Indian mobile number');
    }

    if (participantData.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(participantData.email)) {
      errors.push('Email format is invalid');
    }

    if (!participantData.consentGiven) {
      errors.push('Consent must be given to proceed');
    }

    setValidationErrors(errors);
    const isValid = errors.length === 0;
    setIsFormValid(isValid);
    return isValid;
  };

  /**
   * Submit form data
   */
  const handleSubmit = () => {
    if (validateForm()) {
      console.log('📋 Submitting participant data:', participantData);
      
      toast({
        title: "Registration Complete",
        description: "Participant has been successfully registered for biomarker validation study.",
      });

      // Here you would typically send data to your backend
      // Example: await submitParticipantData(participantData);
    } else {
      toast({
        title: "Validation Failed",
        description: `Please fix ${validationErrors.length} errors before submitting.`,
        variant: "destructive"
      });
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Header */}
      <Card className="border-blue-200 bg-blue-50">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <UserCheck className="h-6 w-6 text-blue-600" />
            Enhanced Participant Onboarding
          </CardTitle>
          <p className="text-gray-600">
            Register participants for AI Biomarker Validation using automated Aadhar card scanning or manual entry.
          </p>
        </CardHeader>
      </Card>

      {/* Main Content */}
      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList className="grid w-full grid-cols-2">
          <TabsTrigger value="scanner" className="flex items-center gap-2">
            <Scan className="h-4 w-4" />
            Aadhar Scanner
          </TabsTrigger>
          <TabsTrigger value="form" className="flex items-center gap-2">
            <UserCheck className="h-4 w-4" />
            Registration Form
          </TabsTrigger>
        </TabsList>

        {/* Aadhar Scanner Tab */}
        <TabsContent value="scanner" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Smartphone className="h-5 w-5" />
                Mobile Aadhar Card Scanner
              </CardTitle>
              <p className="text-gray-600">
                Use your device camera to automatically scan and extract data from an Aadhar card.
                Works offline with multi-language support (English, Hindi, Tamil).
              </p>
            </CardHeader>
            <CardContent>
              <AadharCardScanner
                onDataExtracted={handleAadharDataExtracted}
                onValidationComplete={handleScanValidation}
              />
            </CardContent>
          </Card>
        </TabsContent>

        {/* Registration Form Tab */}
        <TabsContent value="form" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <UserCheck className="h-5 w-5" />
                Participant Registration Form
              </CardTitle>
              {participantData.dataSource === 'aadhar_scan' && (
                <div className="flex items-center gap-2">
                  <Badge variant="default" className="bg-green-100 text-green-800 border-green-300">
                    <CheckCircle className="h-3 w-3 mr-1" />
                    Auto-populated from Aadhar scan
                  </Badge>
                  <span className="text-xs text-gray-500">
                    Scanned on {participantData.scanTimestamp && new Date(participantData.scanTimestamp).toLocaleString()}
                  </span>
                </div>
              )}
            </CardHeader>
            <CardContent className="space-y-6">
              {/* Personal Information */}
              <div className="space-y-4">
                <h3 className="text-lg font-semibold border-b pb-2">Personal Information</h3>
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="name">Full Name *</Label>
                    <Input
                      id="name"
                      value={participantData.name}
                      onChange={(e) => updateField('name', e.target.value)}
                      placeholder="Enter full name"
                      className={participantData.dataSource === 'aadhar_scan' ? 'bg-green-50 border-green-300' : ''}
                    />
                  </div>

                  <div>
                    <Label htmlFor="gender">Gender *</Label>
                    <Select value={participantData.gender} onValueChange={(value) => updateField('gender', value)}>
                      <SelectTrigger className={participantData.dataSource === 'aadhar_scan' ? 'bg-green-50 border-green-300' : ''}>
                        <SelectValue placeholder="Select gender" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="male">Male</SelectItem>
                        <SelectItem value="female">Female</SelectItem>
                        <SelectItem value="other">Other</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <div>
                    <Label htmlFor="dob">Date of Birth *</Label>
                    <Input
                      id="dob"
                      type="date"
                      value={participantData.dateOfBirth}
                      onChange={(e) => updateField('dateOfBirth', e.target.value)}
                      className={participantData.dataSource === 'aadhar_scan' ? 'bg-green-50 border-green-300' : ''}
                    />
                  </div>

                  <div>
                    <Label htmlFor="aadhar">Aadhar Number *</Label>
                    <Input
                      id="aadhar"
                      value={participantData.aadharNumber}
                      onChange={(e) => updateField('aadharNumber', e.target.value.replace(/\D/g, ''))}
                      placeholder="12-digit Aadhar number"
                      maxLength={12}
                      className={participantData.dataSource === 'aadhar_scan' ? 'bg-green-50 border-green-300' : ''}
                    />
                  </div>
                </div>

                <div>
                  <Label htmlFor="address">Address *</Label>
                  <Input
                    id="address"
                    value={participantData.address}
                    onChange={(e) => updateField('address', e.target.value)}
                    placeholder="Complete address"
                    className={participantData.dataSource === 'aadhar_scan' ? 'bg-green-50 border-green-300' : ''}
                  />
                </div>
              </div>

              {/* Contact Information */}
              <div className="space-y-4">
                <h3 className="text-lg font-semibold border-b pb-2">Contact Information</h3>
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="phone">Phone Number *</Label>
                    <Input
                      id="phone"
                      value={participantData.phoneNumber}
                      onChange={(e) => updateField('phoneNumber', e.target.value)}
                      placeholder="10-digit mobile number"
                      maxLength={10}
                    />
                  </div>

                  <div>
                    <Label htmlFor="email">Email Address</Label>
                    <Input
                      id="email"
                      type="email"
                      value={participantData.email}
                      onChange={(e) => updateField('email', e.target.value)}
                      placeholder="email@example.com"
                    />
                  </div>
                </div>

                <div>
                  <Label htmlFor="emergency">Emergency Contact</Label>
                  <Input
                    id="emergency"
                    value={participantData.emergencyContact}
                    onChange={(e) => updateField('emergencyContact', e.target.value)}
                    placeholder="Emergency contact name and number"
                  />
                </div>
              </div>

              {/* Consent */}
              <div className="space-y-4">
                <h3 className="text-lg font-semibold border-b pb-2">Consent & Agreement</h3>
                
                <div className="flex items-start space-x-2">
                  <input
                    type="checkbox"
                    id="consent"
                    checked={participantData.consentGiven}
                    onChange={(e) => updateField('consentGiven', e.target.checked)}
                    className="mt-1"
                  />
                  <Label htmlFor="consent" className="text-sm">
                    I consent to participate in the AI Biomarker Validation study and allow the collection and processing of my health data for research purposes. I understand that my data will be anonymized and used solely for scientific research.
                  </Label>
                </div>
              </div>

              {/* Validation Errors */}
              {validationErrors.length > 0 && (
                <Alert variant="destructive">
                  <AlertTriangle className="h-4 w-4" />
                  <AlertDescription>
                    <strong>Please fix the following errors:</strong>
                    <ul className="mt-1 ml-4 list-disc">
                      {validationErrors.map((error, index) => (
                        <li key={index}>{error}</li>
                      ))}
                    </ul>
                  </AlertDescription>
                </Alert>
              )}

              {/* Submit Button */}
              <div className="flex gap-4 pt-4">
                <Button 
                  onClick={handleSubmit}
                  className="flex-1"
                  disabled={!participantData.consentGiven}
                >
                  Register Participant
                </Button>
                <Button 
                  variant="outline" 
                  onClick={() => setActiveTab('scanner')}
                >
                  Scan Another Card
                </Button>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
};

export default ParticipantOnboardingEnhanced;