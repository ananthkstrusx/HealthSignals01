import React, { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { DatePicker } from '@/components/ui/date-picker';
import { AadharScanner } from './AadharScanner';
import { AnthropometryCapture } from './AnthropometryCapture';
import { useParticipantManagement } from '@/hooks/multi-scan/useParticipantManagement';
import { ScanParticipant, AadharData, AnthropometryData } from '@/types/multiScan';
import { Loader2, UserPlus, Scan } from 'lucide-react';
import { useToast } from '@/components/ui/use-toast';
import { INDIA_STATES, INDIA_CITIES } from '@/constants/indiaLocations';
import { format } from 'date-fns';

interface ParticipantOnboardingProps {
  userId: string;
  onParticipantCreated?: () => void;
}

export const ParticipantOnboarding: React.FC<ParticipantOnboardingProps> = ({ 
  userId, 
  onParticipantCreated 
}) => {
  const { createParticipant, isLoading } = useParticipantManagement(userId);
  const { toast } = useToast();
  
  const [formData, setFormData] = useState<Partial<ScanParticipant>>({
    full_name: '',
    gender: '',
    date_of_birth: '',
    address: '',
    city: '',
    state: '',
    pin_code: '',
    aadhar_number_encrypted: '',
  });

  const [selectedDate, setSelectedDate] = useState<Date | undefined>(undefined);
  const [selectedState, setSelectedState] = useState<string>('');
  const [cityType, setCityType] = useState<'list' | 'manual'>('list');
  const [aadharData, setAadharData] = useState<AadharData | null>(null);
  const [anthropometry, setAnthropometry] = useState<AnthropometryData | null>(null);
  const [showAadharScanner, setShowAadharScanner] = useState(false);
  const [aadharNumber, setAadharNumber] = useState<string>('');
  const [showAadharNumber, setShowAadharNumber] = useState(false);

  const handleAadharScanned = (data: AadharData) => {
    setAadharData(data);
    
    // Store aadhar number if available
    if (data.aadhar_number) {
      setAadharNumber(data.aadhar_number);
    }
    
    setFormData(prev => ({
      ...prev,
      full_name: data.name || prev.full_name,
      date_of_birth: data.dob || prev.date_of_birth,
      gender: data.gender || prev.gender,
      address: data.address || prev.address,
      city: data.city || prev.city,
      state: data.state || prev.state,
      pin_code: data.pinCode || prev.pin_code,
      aadhar_number_encrypted: data.aadhar_number || prev.aadhar_number_encrypted,
    }));
    
    // Set date picker if DOB is available
    if (data.dob) {
      try {
        setSelectedDate(new Date(data.dob));
      } catch (e) {
        console.error('Invalid date format from Aadhar:', data.dob);
      }
    }
    
    // Set state dropdown if available
    if (data.state && INDIA_STATES.includes(data.state as any)) {
      setSelectedState(data.state);
    }
    
    setShowAadharScanner(false);
    toast({
      title: 'Aadhar Data Extracted',
      description: 'Demographics auto-filled from Aadhar card',
    });
  };

  const handleAnthropometryCaptured = (data: AnthropometryData) => {
    setAnthropometry(data);
    setFormData(prev => ({
      ...prev,
      height_cm: data.height_cm,
      weight_kg: data.weight_kg,
      bmi: data.bmi,
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!formData.full_name) {
      toast({
        title: 'Missing Information',
        description: 'Full name is required',
        variant: 'destructive'
      });
      return;
    }

    if (!formData.height_cm || !formData.weight_kg) {
      toast({
        title: 'Missing Anthropometry',
        description: 'Height and weight are required',
        variant: 'destructive'
      });
      return;
    }

    // Validate Aadhar number if manual entry
    if (!aadharData && aadharNumber) {
      if (!/^\d{12}$/.test(aadharNumber.trim())) {
        toast({
          title: 'Invalid Aadhar Number',
          description: 'Aadhar number must be exactly 12 digits',
          variant: 'destructive'
        });
        return;
      }
    }

    const participantData: Partial<ScanParticipant> = {
      ...formData,
      user_id: userId,
      profile_id: userId,
      aadhar_number_encrypted: aadharNumber || formData.aadhar_number_encrypted,
      aadhar_scan_method: aadharData ? 'ocr' : 'none',
      status: 'active',
    };

    const result = await createParticipant(participantData);
    
    if (result) {
      toast({
        title: 'Participant Onboarded',
        description: `${formData.full_name} successfully registered`,
      });
      
      // Reset form
      setFormData({
        full_name: '',
        gender: '',
        date_of_birth: '',
        address: '',
        city: '',
        state: '',
        pin_code: '',
        aadhar_number_encrypted: '',
      });
      setSelectedDate(undefined);
      setSelectedState('');
      setCityType('list');
      setAadharData(null);
      setAnthropometry(null);
      
      onParticipantCreated?.();
    }
  };

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <UserPlus className="h-5 w-5" />
            Participant Registration
          </CardTitle>
          <CardDescription>
            Register new participants for biomarker scanning
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-6">
            {/* Aadhar Scanner Section */}
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <Label className="text-base font-semibold">Aadhar Card (Optional)</Label>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setShowAadharScanner(!showAadharScanner)}
                >
                  <Scan className="h-4 w-4 mr-2" />
                  {showAadharScanner ? 'Hide Scanner' : 'Scan Aadhar'}
                </Button>
              </div>
              
              {showAadharScanner && (
                <AadharScanner 
                  onDataExtracted={handleAadharScanned}
                  onSkip={() => setShowAadharScanner(false)}
                />
              )}
            </div>

            {/* Demographics */}
            <div className="space-y-4">
              <Label className="text-base font-semibold">Demographics</Label>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="full_name">Full Name *</Label>
                  <Input
                    id="full_name"
                    value={formData.full_name}
                    onChange={(e) => setFormData({ ...formData, full_name: e.target.value })}
                    placeholder="Enter full name"
                    required
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="dob">Date of Birth</Label>
                  <DatePicker
                    selected={selectedDate}
                    onSelect={(date) => {
                      setSelectedDate(date);
                      setFormData({ 
                        ...formData, 
                        date_of_birth: date ? format(date, 'yyyy-MM-dd') : '' 
                      });
                    }}
                    disabled={(date) => date > new Date()}
                    placeholder="Pick date of birth"
                    fromYear={1900}
                    toYear={new Date().getFullYear()}
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="aadhar">Aadhar Number *</Label>
                  <div className="relative">
                    <Input
                      id="aadhar"
                      type={showAadharNumber ? "text" : "password"}
                      value={aadharNumber}
                      onChange={(e) => {
                        const value = e.target.value.replace(/\D/g, '');
                        if (value.length <= 12) {
                          setAadharNumber(value);
                          setFormData({ ...formData, aadhar_number_encrypted: value });
                        }
                      }}
                      placeholder="12-digit Aadhar number"
                      maxLength={12}
                      required
                      className="pr-10"
                    />
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      className="absolute right-0 top-0 h-full px-3"
                      onClick={() => setShowAadharNumber(!showAadharNumber)}
                    >
                      {showAadharNumber ? '👁️' : '👁️‍🗨️'}
                    </Button>
                  </div>
                  {aadharNumber && (
                    <p className="text-xs text-muted-foreground">
                      Masked: {'•'.repeat(8)}{aadharNumber.slice(-4)}
                    </p>
                  )}
                </div>

                <div className="space-y-2">
                  <Label htmlFor="gender">Gender</Label>
                  <Select
                    value={formData.gender}
                    onValueChange={(value) => setFormData({ ...formData, gender: value })}
                  >
                    <SelectTrigger id="gender">
                      <SelectValue placeholder="Select gender" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="male">Male</SelectItem>
                      <SelectItem value="female">Female</SelectItem>
                      <SelectItem value="other">Other</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="pin_code">PIN Code</Label>
                  <Input
                    id="pin_code"
                    value={formData.pin_code}
                    onChange={(e) => setFormData({ ...formData, pin_code: e.target.value })}
                    placeholder="6-digit PIN code"
                    maxLength={6}
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="address">Address</Label>
                <Input
                  id="address"
                  value={formData.address}
                  onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                  placeholder="Street address"
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="state">State *</Label>
                  <Select
                    value={selectedState}
                    onValueChange={(value) => {
                      setSelectedState(value);
                      setFormData({ ...formData, state: value, city: '' });
                    }}
                  >
                    <SelectTrigger id="state">
                      <SelectValue placeholder="Select state" />
                    </SelectTrigger>
                    <SelectContent>
                      {INDIA_STATES.map((state) => (
                        <SelectItem key={state} value={state}>
                          {state}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <Label htmlFor="city">City/Town/Village</Label>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      className="h-6 text-xs"
                      onClick={() => {
                        setCityType(prev => prev === 'list' ? 'manual' : 'list');
                        setFormData({ ...formData, city: '' });
                      }}
                    >
                      {cityType === 'list' ? 'Manual Entry' : 'Select from List'}
                    </Button>
                  </div>
                  
                  {cityType === 'list' && selectedState ? (
                    <Select
                      value={formData.city}
                      onValueChange={(value) => setFormData({ ...formData, city: value })}
                      disabled={!selectedState}
                    >
                      <SelectTrigger id="city">
                        <SelectValue placeholder={selectedState ? "Select city/town" : "Select state first"} />
                      </SelectTrigger>
                      <SelectContent>
                        {selectedState && INDIA_CITIES[selectedState as keyof typeof INDIA_CITIES]?.map((city) => (
                          <SelectItem key={city} value={city}>
                            {city}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  ) : (
                    <Input
                      id="city"
                      value={formData.city}
                      onChange={(e) => setFormData({ ...formData, city: e.target.value })}
                      placeholder="Enter village/town name"
                    />
                  )}
                </div>
              </div>
            </div>

            {/* Anthropometry Section - Mandatory */}
            <div className="space-y-4">
              <Label className="text-base font-semibold flex items-center gap-2">
                Anthropometry *
                <span className="text-xs font-normal text-muted-foreground">(Manual Entry Required)</span>
              </Label>
              
              <AnthropometryCapture 
                onChange={handleAnthropometryCaptured}
                initialData={anthropometry || undefined}
              />
            </div>

            <Button 
              type="submit" 
              className="w-full" 
              disabled={isLoading || !formData.full_name || !formData.height_cm || !formData.weight_kg}
            >
              {isLoading ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Registering...
                </>
              ) : (
                <>
                  <UserPlus className="mr-2 h-4 w-4" />
                  Register Participant
                </>
              )}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
};
