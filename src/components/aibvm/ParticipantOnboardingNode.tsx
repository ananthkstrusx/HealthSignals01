import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { Users, UserPlus, QrCode, Calendar } from 'lucide-react';
import { useAIBVM } from '@/hooks/aibvm/useAIBVM';
import { REGION_COUNTRIES } from '@/types/regional-settings/countries';
import { STANDARD_ETHNICITIES } from '@/types/regional-settings/ethnicities';
import { getIdentifiersByCountry } from '@/types/regional-settings/identifiers';
import { AadharScanner } from '@/components/aadhar/AadharScanner';
import { AadharData } from '@/types/aadhar';

export const ParticipantOnboardingNode: React.FC = () => {
  const { 
    createParticipant, 
    fetchParticipants, 
    fetchRegions, 
    fetchLabPartners, 
    isLoading 
  } = useAIBVM();
  
  const [participants, setParticipants] = useState([]);
  const [regions, setRegions] = useState([]);
  const [labPartners, setLabPartners] = useState([]);
  const [showAadharScanner, setShowAadharScanner] = useState(false);
  const [formData, setFormData] = useState({
    name: '',
    date_of_birth: '',
    gender: '',
    weight: '',
    height: '',
    ethnicity: '',
    medical_history: '',
    medications: '',
    region: '',
    country: '',
    lab_partner_id: '',
    provider_organization: '',
    identifier_type: '',
    identifier_value: ''
  });

  useEffect(() => {
    loadParticipants();
    loadRegions();
  }, []);

  useEffect(() => {
    if (formData.region) {
      loadLabPartners(formData.region);
    }
  }, [formData.region]);

  const loadParticipants = async () => {
    const data = await fetchParticipants();
    setParticipants(data);
  };

  const loadRegions = async () => {
    const data = await fetchRegions();
    setRegions(data);
  };

  const loadLabPartners = async (region: string) => {
    const data = await fetchLabPartners(region);
    setLabPartners(data);
  };

  const calculateBMI = (weight: number, height: number) => {
    if (weight && height) {
      const heightInMeters = height / 100;
      return (weight / (heightInMeters * heightInMeters)).toFixed(1);
    }
    return null;
  };

  const handleAadharData = (data: AadharData) => {
    setFormData(prev => ({
      ...prev,
      name: data.name,
      gender: data.gender,
      date_of_birth: data.dob,
      identifier_value: data.aadhar_number,
      // Note: Address could be used for additional fields if needed
    }));
    setShowAadharScanner(false);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    // Validate required fields
    if (!formData.gender || !formData.name || !formData.date_of_birth || !formData.region || !formData.country) {
      console.error('Missing required fields');
      return;
    }
    
    try {
      const weight = parseFloat(formData.weight);
      const height = parseFloat(formData.height);
      const bmi = calculateBMI(weight, height);

      // Remove identifier fields temporarily until database is updated
      const { identifier_type, identifier_value, ...participantData } = formData;
      
      await createParticipant({
        ...participantData,
        weight: weight || undefined,
        height: height || undefined,
        bmi: bmi ? parseFloat(bmi) : undefined,
        medical_history: formData.medical_history ? { notes: formData.medical_history } : {},
        medications: formData.medications ? formData.medications.split(',').map(m => m.trim()) : []
      });

      // Reset form
      setFormData({
        name: '',
        date_of_birth: '',
        gender: '',
        weight: '',
        height: '',
        ethnicity: '',
        medical_history: '',
        medications: '',
        region: '',
        country: '',
        lab_partner_id: '',
        provider_organization: '',
        identifier_type: '',
        identifier_value: ''
      });

      loadParticipants();
    } catch (error) {
      console.error('Error creating participant:', error);
    }
  };

  return (
    <div className="space-y-6">
      {/* Node Header */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Users className="h-5 w-5 text-primary" />
            Node 1: Participant Onboarding
          </CardTitle>
        </CardHeader>
        <CardContent>
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 text-xs sm:text-sm">
              <div className="space-y-1">
                <div className="font-semibold">Inputs:</div>
                <div className="break-words">Name, DOB, Gender, Weight, Height, BMI, Ethnicity, Medical History, Medications, Region, Lab Partner, ID</div>
              </div>
              <div className="space-y-1">
                <div className="font-semibold">Outputs:</div>
                <div className="break-words">Study ID (auto-generated), QR/Barcode for lab linkage</div>
              </div>
              <div className="space-y-1">
                <div className="font-semibold">Connections:</div>
                <div className="break-words">→ Measurement Node, → Lab Linkage Node</div>
              </div>
            </div>
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-4 lg:gap-6">
        {/* Registration Form */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-lg">
              <UserPlus className="h-4 w-4" />
              New Participant Registration
            </CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-4">
              {/* Basic Information */}
              <div className="space-y-3">
                <h4 className="text-sm font-medium text-muted-foreground border-b pb-1">Basic Information</h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <Label htmlFor="name" className="text-sm">Full Name *</Label>
                    <Input
                      id="name"
                      value={formData.name}
                      onChange={(e) => setFormData(prev => ({ ...prev, name: e.target.value }))}
                      required
                      className="mt-1"
                    />
                  </div>
                  
                  <div>
                    <Label htmlFor="dob" className="text-sm">Date of Birth *</Label>
                    <Input
                      id="dob"
                      type="date"
                      value={formData.date_of_birth}
                      onChange={(e) => setFormData(prev => ({ ...prev, date_of_birth: e.target.value }))}
                      required
                      className="mt-1"
                    />
                  </div>

                  <div>
                    <Label htmlFor="gender" className="text-sm">Gender *</Label>
                    <Select
                      value={formData.gender}
                      onValueChange={(value) => setFormData(prev => ({ ...prev, gender: value }))}
                      required
                    >
                      <SelectTrigger className="mt-1">
                        <SelectValue placeholder="Select gender" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="male">Male</SelectItem>
                        <SelectItem value="female">Female</SelectItem>
                        <SelectItem value="non-binary">Non-binary</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <div>
                    <Label htmlFor="ethnicity" className="text-sm">Ethnicity</Label>
                    <Select
                      value={formData.ethnicity}
                      onValueChange={(value) => setFormData(prev => ({ ...prev, ethnicity: value }))}
                    >
                      <SelectTrigger className="mt-1">
                        <SelectValue placeholder="Select ethnicity" />
                      </SelectTrigger>
                      <SelectContent className="max-h-60">
                        {STANDARD_ETHNICITIES.map((ethnicity) => (
                          <SelectItem key={ethnicity.code} value={ethnicity.code}>
                            {ethnicity.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>
              </div>

              {/* Physical Measurements */}
              <div className="space-y-3">
                <h4 className="text-sm font-medium text-muted-foreground border-b pb-1">Physical Measurements</h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <Label htmlFor="weight" className="text-sm">Weight (kg)</Label>
                    <Input
                      id="weight"
                      type="number"
                      step="0.1"
                      value={formData.weight}
                      onChange={(e) => setFormData(prev => ({ ...prev, weight: e.target.value }))}
                      placeholder="e.g., 70.5"
                      className="mt-1"
                    />
                  </div>

                  <div>
                    <Label htmlFor="height" className="text-sm">Height (cm)</Label>
                    <Input
                      id="height"
                      type="number"
                      value={formData.height}
                      onChange={(e) => setFormData(prev => ({ ...prev, height: e.target.value }))}
                      placeholder="e.g., 175"
                      className="mt-1"
                    />
                  </div>
                </div>

                {formData.weight && formData.height && (
                  <div className="flex items-center gap-2">
                    <Badge variant="outline" className="text-xs">
                      BMI: {calculateBMI(parseFloat(formData.weight), parseFloat(formData.height))}
                    </Badge>
                  </div>
                )}
              </div>

              {/* Region & Lab Partner */}
              <div className="space-y-3">
                <h4 className="text-sm font-medium text-muted-foreground border-b pb-1">Region & Lab Partner</h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <Label htmlFor="region" className="text-sm">Region *</Label>
                    <Select
                      value={formData.region}
                      onValueChange={(value) => {
                        setFormData(prev => ({ 
                          ...prev, 
                          region: value, 
                          lab_partner_id: '',
                          country: '',
                          identifier_type: '',
                          identifier_value: ''
                        }));
                      }}
                    >
                      <SelectTrigger className="mt-1">
                        <SelectValue placeholder="Select region" />
                      </SelectTrigger>
                      <SelectContent>
                        {Object.keys(REGION_COUNTRIES).map((region) => (
                          <SelectItem key={region} value={region}>
                            {region}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  <div>
                    <Label htmlFor="country" className="text-sm">Country *</Label>
                    <Select
                      value={formData.country}
                      onValueChange={(value) => setFormData(prev => ({ 
                        ...prev, 
                        country: value,
                        identifier_type: '',
                        identifier_value: ''
                      }))}
                      disabled={!formData.region}
                    >
                      <SelectTrigger className="mt-1">
                        <SelectValue placeholder={formData.region ? "Select country" : "Select region first"} />
                      </SelectTrigger>
                      <SelectContent className="max-h-60">
                        {formData.region && REGION_COUNTRIES[formData.region as keyof typeof REGION_COUNTRIES]?.map((country) => (
                          <SelectItem key={country.code} value={country.code}>
                            {country.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="sm:col-span-2">
                    <Label htmlFor="lab_partner" className="text-sm">Lab Partner</Label>
                    <Select
                      value={formData.lab_partner_id}
                      onValueChange={(value) => setFormData(prev => ({ ...prev, lab_partner_id: value }))}
                      disabled={!formData.region}
                    >
                      <SelectTrigger className="mt-1">
                        <SelectValue placeholder={formData.region ? "Select lab partner" : "Select region first"} />
                      </SelectTrigger>
                      <SelectContent>
                        {labPartners.map((partner: any) => (
                          <SelectItem key={partner.id} value={partner.id}>
                            {partner.name} - {partner.organization}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="sm:col-span-2">
                    <Label htmlFor="provider_org" className="text-sm">Provider Organization</Label>
                    <Input
                      id="provider_org"
                      value={formData.provider_organization}
                      onChange={(e) => setFormData(prev => ({ ...prev, provider_organization: e.target.value }))}
                      placeholder="Organization conducting the study"
                      className="mt-1"
                    />
                  </div>
                </div>
              </div>

              {/* Identification */}
              <div className="space-y-3">
                <h4 className="text-sm font-medium text-muted-foreground border-b pb-1">Identification</h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <Label htmlFor="identifier_type" className="text-sm">ID Type</Label>
                    <Select
                      value={formData.identifier_type}
                      onValueChange={(value) => setFormData(prev => ({ ...prev, identifier_type: value }))}
                      disabled={!formData.country}
                    >
                      <SelectTrigger className="mt-1">
                        <SelectValue placeholder={formData.country ? "Select ID type" : "Select country first"} />
                      </SelectTrigger>
                      <SelectContent>
                        {formData.country && getIdentifiersByCountry(formData.country).map((identifier) => (
                          <SelectItem key={identifier.code} value={identifier.code}>
                            {identifier.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                   <div>
                     <Label htmlFor="identifier_value" className="text-sm">ID Number</Label>
                     <div className="flex gap-2 mt-1">
                       <Input
                         id="identifier_value"
                         value={formData.identifier_value}
                         onChange={(e) => setFormData(prev => ({ ...prev, identifier_value: e.target.value }))}
                         placeholder={
                           formData.identifier_type ? 
                           getIdentifiersByCountry(formData.country).find(id => id.code === formData.identifier_type)?.format || "Enter ID number" :
                           "Enter ID number"
                         }
                         className="flex-1"
                       />
                       {formData.country === 'IN' && formData.identifier_type === 'AADHAR' && (
                         <Button
                           type="button"
                           variant="outline"
                           size="sm"
                           onClick={() => setShowAadharScanner(true)}
                           className="whitespace-nowrap"
                         >
                           <QrCode className="h-4 w-4 mr-1" />
                           Scan
                         </Button>
                       )}
                     </div>
                   </div>
                </div>
              </div>

              {/* Medical Information */}
              <div className="space-y-3">
                <h4 className="text-sm font-medium text-muted-foreground border-b pb-1">Medical Information</h4>
                <div>
                  <Label htmlFor="medical_history" className="text-sm">Medical History</Label>
                  <Textarea
                    id="medical_history"
                    value={formData.medical_history}
                    onChange={(e) => setFormData(prev => ({ ...prev, medical_history: e.target.value }))}
                    placeholder="Relevant medical conditions, surgeries, etc."
                    rows={2}
                    className="mt-1"
                  />
                </div>

                <div>
                  <Label htmlFor="medications" className="text-sm">Current Medications</Label>
                  <Input
                    id="medications"
                    value={formData.medications}
                    onChange={(e) => setFormData(prev => ({ ...prev, medications: e.target.value }))}
                    placeholder="Comma-separated: Aspirin, Metformin"
                    className="mt-1"
                  />
                </div>
              </div>

              <Button type="submit" disabled={isLoading} className="w-full mt-6">
                {isLoading ? 'Creating...' : 'Register Participant'}
              </Button>
            </form>
          </CardContent>
        </Card>

        {/* Participants List */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-lg">
              <QrCode className="h-4 w-4" />
              Registered Participants
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3 max-h-[600px] overflow-y-auto">
              {participants.map((participant: any) => (
                <div key={participant.id} className="p-3 border rounded-lg space-y-2">
                  <div className="flex items-center justify-between">
                    <div className="font-medium text-sm">{participant.name}</div>
                    <Badge variant="outline" className="text-xs">
                      {participant.study_id}
                    </Badge>
                  </div>
                  <div className="grid grid-cols-2 gap-2 text-xs text-muted-foreground">
                    <div>Gender: {participant.gender}</div>
                    <div>BMI: {participant.bmi || 'N/A'}</div>
                    <div className="flex items-center gap-1">
                      <Calendar className="h-3 w-3" />
                      {new Date(participant.created_at).toLocaleDateString()}
                    </div>
                    <div>Region: {participant.region || 'N/A'}</div>
                  </div>
                  {participant.lab_partner_name && (
                    <div className="text-xs text-muted-foreground">
                      Lab: {participant.lab_partner_name}
                    </div>
                  )}
                  {participant.qr_barcode && (
                    <div className="text-xs text-muted-foreground">
                      QR: {participant.qr_barcode}
                    </div>
                  )}
                </div>
              ))}
              {participants.length === 0 && (
                <div className="text-center text-muted-foreground py-8">
                  No participants registered yet
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Aadhar Scanner Modal */}
      {showAadharScanner && (
        <AadharScanner
          onDataExtracted={handleAadharData}
          onClose={() => setShowAadharScanner(false)}
        />
      )}
    </div>
  );
};