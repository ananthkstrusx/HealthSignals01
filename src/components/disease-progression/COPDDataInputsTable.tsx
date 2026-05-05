import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { AlertTriangle, CheckCircle, Database, Save, RefreshCw } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';

interface COPDDataInputs {
  id?: string;
  patient_id?: string;
  name?: string;
  current_lung_disease_history?: string;
  allergies?: string;
  respiratory_medication?: string;
  covid_vaccine_brand?: string;
  covid_vaccine_date?: string;
  influenza_vaccine_date?: string;
  aqi?: number;
  smoking?: string;
  tobacco?: string;
  past_history?: string;
  breathlessness?: boolean;
  sputum?: boolean;
  medical_history_lungs?: string;
  pulse_rate_change?: boolean;
  spo2?: number;
  chest_auscultation_wheezes?: boolean;
  missing_fields?: string[];
  is_complete?: boolean;
}

interface DataAvailability {
  field: string;
  label: string;
  available: boolean;
  value?: any;
  source?: string;
  mandatory: boolean;
}

// Helper function to safely access structured_data with type checking
const getStructuredDataValue = (structuredData: any, key: string): any => {
  if (!structuredData || typeof structuredData !== 'object') {
    return null;
  }
  return structuredData[key];
};

const COPDDataInputsTable: React.FC = () => {
  const { user } = useAuth();
  const { toast } = useToast();
  const [data, setData] = useState<COPDDataInputs>({});
  const [dataAvailability, setDataAvailability] = useState<DataAvailability[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);

  const fetchExistingData = async () => {
    if (!user?.id) return;

    setIsLoading(true);
    try {
      // Check if COPD data inputs already exist
      const { data: existingData } = await supabase
        .from('copd_data_inputs')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false })
        .limit(1)
        .maybeSingle();

      if (existingData) {
        // Convert Json type to string[] for missing_fields
        const convertedData = {
          ...existingData,
          missing_fields: Array.isArray(existingData.missing_fields) 
            ? existingData.missing_fields.map(item => String(item))
            : []
        };
        setData(convertedData);
      }

      await refreshDataAvailability();

    } catch (error) {
      console.error('Error fetching COPD data:', error);
      toast({
        title: "Error",
        description: "Failed to fetch existing data",
        variant: "destructive"
      });
    } finally {
      setIsLoading(false);
    }
  };

  const refreshDataAvailability = async () => {
    if (!user?.id) return;

    setIsRefreshing(true);
    try {
      // Fetch data from various sources
      const [
        allergiesData,
        socialHistoryData,
        biomarkersData,
        profileData,
        occupationData
      ] = await Promise.all([
        supabase.from('allergies').select('*').eq('user_id', user.id),
        supabase.from('social_history').select('*').eq('user_id', user.id).order('created_at', { ascending: false }).limit(1),
        supabase.from('ai_biomarker_readings').select('*').eq('user_id', user.id).order('created_at', { ascending: false }).limit(1),
        supabase.from('profiles').select('*').eq('id', user.id).single(),
        supabase.from('social_history').select('*').eq('user_id', user.id).eq('category', 'lifestyle').eq('subcategory', 'physical_activity').order('created_at', { ascending: false }).limit(1)
      ]);

      // Map data availability
      const availability: DataAvailability[] = [
        {
          field: 'name',
          label: 'Patient Name',
          available: !!profileData.data?.first_name,
          value: profileData.data ? `${profileData.data.first_name || ''} ${profileData.data.last_name || ''}`.trim() : '',
          source: 'profiles',
          mandatory: false
        },
        {
          field: 'allergies',
          label: 'Allergies',
          available: allergiesData.data && allergiesData.data.length > 0,
          value: allergiesData.data?.length > 0 ? 'Has known allergies' : 'No allergies recorded',
          source: 'allergies',
          mandatory: true
        },
        {
          field: 'smoking',
          label: 'Smoking Status',
          available: !!socialHistoryData.data?.[0]?.details && 
                    typeof socialHistoryData.data[0].details === 'object' && 
                    socialHistoryData.data[0].details !== null &&
                    'smoking_status' in (socialHistoryData.data[0].details as any),
          value: socialHistoryData.data?.[0]?.details && 
                typeof socialHistoryData.data[0].details === 'object' && 
                socialHistoryData.data[0].details !== null
                ? (socialHistoryData.data[0].details as any).smoking_status
                : null,
          source: 'social_history',
          mandatory: true
        },
        {
          field: 'tobacco',
          label: 'Tobacco Use',
          available: !!socialHistoryData.data?.[0]?.details && 
                    typeof socialHistoryData.data[0].details === 'object' && 
                    socialHistoryData.data[0].details !== null &&
                    'tobacco_use' in (socialHistoryData.data[0].details as any),
          value: socialHistoryData.data?.[0]?.details && 
                typeof socialHistoryData.data[0].details === 'object' && 
                socialHistoryData.data[0].details !== null
                ? (socialHistoryData.data[0].details as any).tobacco_use
                : null,
          source: 'social_history',
          mandatory: false
        },
        {
          field: 'spo2',
          label: 'SpO2 (Oxygen Saturation)',
          available: !!biomarkersData.data?.[0]?.biomarkers && 
                    typeof biomarkersData.data[0].biomarkers === 'object' && 
                    biomarkersData.data[0].biomarkers !== null &&
                    'spO2' in (biomarkersData.data[0].biomarkers as any),
          value: biomarkersData.data?.[0]?.biomarkers && 
                typeof biomarkersData.data[0].biomarkers === 'object' && 
                biomarkersData.data[0].biomarkers !== null
                ? (biomarkersData.data[0].biomarkers as any).spO2
                : null,
          source: 'ai_biomarker_readings',
          mandatory: true
        },
        {
          field: 'pulse_rate_change',
          label: 'Pulse Rate',
          available: !!biomarkersData.data?.[0]?.biomarkers && 
                    typeof biomarkersData.data[0].biomarkers === 'object' && 
                    biomarkersData.data[0].biomarkers !== null &&
                    'heart_rate' in (biomarkersData.data[0].biomarkers as any),
          value: biomarkersData.data?.[0]?.biomarkers && 
                typeof biomarkersData.data[0].biomarkers === 'object' && 
                biomarkersData.data[0].biomarkers !== null
                ? (biomarkersData.data[0].biomarkers as any).heart_rate
                : null,
          source: 'ai_biomarker_readings',
          mandatory: true
        },
        {
          field: 'aqi',
          label: 'Air Quality Index (AQI)',
          available: !!occupationData.data?.[0]?.structured_data && 
                    getStructuredDataValue(occupationData.data[0].structured_data, 'air_quality_index') !== null,
          value: occupationData.data?.[0]?.structured_data 
                ? getStructuredDataValue(occupationData.data[0].structured_data, 'air_quality_index') 
                : null,
          source: 'occupation_data',
          mandatory: true
        },
        {
          field: 'current_lung_disease_history',
          label: 'Current Lung Disease History',
          available: false,
          value: null,
          source: 'manual',
          mandatory: false
        },
        {
          field: 'respiratory_medication',
          label: 'Respiratory Medication',
          available: false,
          value: null,
          source: 'manual',
          mandatory: false
        },
        {
          field: 'covid_vaccine_brand',
          label: 'COVID-19 Vaccine Brand',
          available: false,
          value: null,
          source: 'manual',
          mandatory: false
        },
        {
          field: 'past_history',
          label: 'Past Medical History',
          available: false,
          value: null,
          source: 'manual',
          mandatory: true
        },
        {
          field: 'breathlessness',
          label: 'Breathlessness',
          available: false,
          value: null,
          source: 'manual',
          mandatory: true
        },
        {
          field: 'sputum',
          label: 'Sputum/Cough',
          available: false,
          value: null,
          source: 'manual',
          mandatory: true
        },
        {
          field: 'chest_auscultation_wheezes',
          label: 'Chest Auscultation Wheezes',
          available: false,
          value: null,
          source: 'manual',
          mandatory: true
        }
      ];

      setDataAvailability(availability);

      // Auto-populate available data if no existing record
      if (!data.id) {
        const autoPopulatedData: COPDDataInputs = {};
        availability.forEach(item => {
          if (item.available && item.value) {
            switch (item.field) {
              case 'name':
                autoPopulatedData.name = item.value;
                break;
              case 'smoking':
                autoPopulatedData.smoking = item.value === 'current' ? 'Current' : 
                                           item.value === 'former' ? 'Past' : 'No';
                break;
              case 'tobacco':
                autoPopulatedData.tobacco = item.value === 'current' ? 'Current' : 
                                           item.value === 'former' ? 'Past' : 'No';
                break;
              case 'spo2':
                autoPopulatedData.spo2 = parseInt(item.value);
                break;
              case 'aqi':
                autoPopulatedData.aqi = parseInt(item.value);
                break;
              case 'allergies':
                autoPopulatedData.allergies = allergiesData.data?.length > 0 ? 'B. Pollen - grass, and tree pollen-an allergy to these is known as hay fever (Allergic Rhinitis)' : 'A. No Allergies';
                break;
            }
          }
        });
        setData(prev => ({ ...prev, ...autoPopulatedData }));
      }

      toast({
        title: "Success",
        description: "Data availability refreshed successfully",
      });

    } catch (error) {
      console.error('Error refreshing data availability:', error);
      toast({
        title: "Error",
        description: "Failed to refresh data availability",
        variant: "destructive"
      });
    } finally {
      setIsRefreshing(false);
    }
  };

  const saveData = async () => {
    if (!user?.id) return;

    setIsSaving(true);
    try {
      const missingMandatoryFields = dataAvailability
        .filter(item => item.mandatory && !item.available && !data[item.field as keyof COPDDataInputs])
        .map(item => item.field);

      const dataToSave = {
        ...data,
        user_id: user.id,
        missing_fields: missingMandatoryFields,
        is_complete: missingMandatoryFields.length === 0,
        last_assessment_date: new Date().toISOString(),
        // Add data source tracking
        data_source_allergies: dataAvailability.find(d => d.field === 'allergies')?.source,
        data_source_smoking: dataAvailability.find(d => d.field === 'smoking')?.source,
        data_source_tobacco: dataAvailability.find(d => d.field === 'tobacco')?.source,
        data_source_spo2: dataAvailability.find(d => d.field === 'spo2')?.source,
        data_source_pulse_rate: dataAvailability.find(d => d.field === 'pulse_rate_change')?.source,
      };

      const { error } = data.id 
        ? await supabase.from('copd_data_inputs').update(dataToSave).eq('id', data.id)
        : await supabase.from('copd_data_inputs').insert([dataToSave]);

      if (error) throw error;

      toast({
        title: "Success",
        description: "COPD data inputs saved successfully",
      });

      // Refresh data to get the latest
      await fetchExistingData();

    } catch (error) {
      console.error('Error saving COPD data:', error);
      toast({
        title: "Error",
        description: "Failed to save COPD data inputs",
        variant: "destructive"
      });
    } finally {
      setIsSaving(false);
    }
  };

  useEffect(() => {
    fetchExistingData();
  }, [user?.id]);

  if (isLoading) {
    return (
      <Card>
        <CardContent className="p-6">
          <div className="flex items-center justify-center">
            <RefreshCw className="h-6 w-6 animate-spin mr-2" />
            Loading COPD data...
          </div>
        </CardContent>
      </Card>
    );
  }

  const availableCount = dataAvailability.filter(item => item.available).length;
  const mandatoryCount = dataAvailability.filter(item => item.mandatory).length;
  const mandatoryAvailable = dataAvailability.filter(item => item.mandatory && item.available).length;

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Database className="h-5 w-5" />
            COPD Risk Assessment Data Inputs
          </CardTitle>
          <CardDescription>
            Data collection for COPD risk assessment based on Apollo Hospitals protocol.
            Fields are automatically populated from existing health records where available.
          </CardDescription>
          <div className="flex gap-2 mt-2">
            <Badge variant="outline">
              {availableCount}/{dataAvailability.length} Fields Available
            </Badge>
            <Badge variant={mandatoryAvailable === mandatoryCount ? "default" : "destructive"}>
              {mandatoryAvailable}/{mandatoryCount} Mandatory Fields
            </Badge>
          </div>
          <div className="flex gap-2 mt-2">
            <Button 
              onClick={refreshDataAvailability} 
              disabled={isRefreshing}
              variant="outline"
              size="sm"
            >
              {isRefreshing ? (
                <>
                  <RefreshCw className="h-4 w-4 mr-2 animate-spin" />
                  Refreshing...
                </>
              ) : (
                <>
                  <RefreshCw className="h-4 w-4 mr-2" />
                  Refresh Data Availability
                </>
              )}
            </Button>
          </div>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Basic Information */}
            <div className="space-y-4">
              <h3 className="text-lg font-semibold">Basic Information</h3>
              
              <div>
                <Label htmlFor="name">Patient Name</Label>
                <div className="flex items-center gap-2">
                  <Input
                    id="name"
                    value={data.name || ''}
                    onChange={(e) => setData({...data, name: e.target.value})}
                    placeholder="Enter patient name"
                  />
                  {dataAvailability.find(d => d.field === 'name')?.available && (
                    <CheckCircle className="h-4 w-4 text-green-500" />
                  )}
                </div>
              </div>

              <div>
                <Label htmlFor="aqi">Air Quality Index (AQI) *</Label>
                <div className="flex items-center gap-2">
                  <Input
                    id="aqi"
                    type="number"
                    value={data.aqi || ''}
                    onChange={(e) => setData({...data, aqi: parseInt(e.target.value)})}
                    placeholder="Enter AQI value (0-500)"
                  />
                  {dataAvailability.find(d => d.field === 'aqi')?.available ? (
                    <CheckCircle className="h-4 w-4 text-green-500" />
                  ) : (
                    <AlertTriangle className="h-4 w-4 text-red-500" />
                  )}
                </div>
                {dataAvailability.find(d => d.field === 'aqi')?.available && (
                  <p className="text-xs text-green-600 mt-1">
                    Auto-populated from: {dataAvailability.find(d => d.field === 'aqi')?.source}
                    {dataAvailability.find(d => d.field === 'aqi')?.value && 
                      ` (Value: ${dataAvailability.find(d => d.field === 'aqi')?.value})`
                    }
                  </p>
                )}
                {!dataAvailability.find(d => d.field === 'aqi')?.available && (
                  <p className="text-xs text-muted-foreground mt-1">Add occupation data with AQI to auto-populate</p>
                )}
              </div>

              <div>
                <Label htmlFor="smoking">Smoking Status *</Label>
                <div className="flex items-center gap-2">
                  <Select value={data.smoking || ''} onValueChange={(value) => setData({...data, smoking: value})}>
                    <SelectTrigger>
                      <SelectValue placeholder="Select smoking status" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="Current">A. Current</SelectItem>
                      <SelectItem value="Past">B. Past</SelectItem>
                      <SelectItem value="No">C. No</SelectItem>
                    </SelectContent>
                  </Select>
                  {dataAvailability.find(d => d.field === 'smoking')?.available ? (
                    <CheckCircle className="h-4 w-4 text-green-500" />
                  ) : (
                    <AlertTriangle className="h-4 w-4 text-red-500" />
                  )}
                </div>
                {dataAvailability.find(d => d.field === 'smoking')?.available && (
                  <p className="text-xs text-green-600 mt-1">
                    Auto-populated from: {dataAvailability.find(d => d.field === 'smoking')?.source}
                  </p>
                )}
              </div>

              <div>
                <Label htmlFor="tobacco">Tobacco Use</Label>
                <div className="flex items-center gap-2">
                  <Select value={data.tobacco || ''} onValueChange={(value) => setData({...data, tobacco: value})}>
                    <SelectTrigger>
                      <SelectValue placeholder="Select tobacco use" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="Current">A. Current</SelectItem>
                      <SelectItem value="Past">B. Past</SelectItem>
                      <SelectItem value="No">C. No</SelectItem>
                    </SelectContent>
                  </Select>
                  {dataAvailability.find(d => d.field === 'tobacco')?.available ? (
                    <CheckCircle className="h-4 w-4 text-green-500" />
                  ) : (
                    <AlertTriangle className="h-4 w-4 text-orange-500" />
                  )}
                </div>
              </div>
            </div>

            {/* Clinical Data */}
            <div className="space-y-4">
              <h3 className="text-lg font-semibold">Clinical Measurements</h3>
              
              <div>
                <Label htmlFor="spo2">SpO2 (Oxygen Saturation %) *</Label>
                <div className="flex items-center gap-2">
                  <Input
                    id="spo2"
                    type="number"
                    min="52"
                    max="100"
                    value={data.spo2 || ''}
                    onChange={(e) => setData({...data, spo2: parseInt(e.target.value)})}
                    placeholder="52-100%"
                  />
                  {dataAvailability.find(d => d.field === 'spo2')?.available ? (
                    <CheckCircle className="h-4 w-4 text-green-500" />
                  ) : (
                    <AlertTriangle className="h-4 w-4 text-red-500" />
                  )}
                </div>
                {dataAvailability.find(d => d.field === 'spo2')?.available && (
                  <p className="text-xs text-green-600 mt-1">
                    Auto-populated from: {dataAvailability.find(d => d.field === 'spo2')?.source}
                    {dataAvailability.find(d => d.field === 'spo2')?.value && 
                      ` (Value: ${dataAvailability.find(d => d.field === 'spo2')?.value}%)`
                    }
                  </p>
                )}
              </div>

              <div>
                <Label htmlFor="breathlessness">Breathlessness *</Label>
                <div className="flex items-center gap-2">
                  <Select 
                    value={data.breathlessness?.toString() || ''} 
                    onValueChange={(value) => setData({...data, breathlessness: value === 'true'})}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select breathlessness status" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="true">Yes</SelectItem>
                      <SelectItem value="false">No</SelectItem>
                    </SelectContent>
                  </Select>
                  <AlertTriangle className="h-4 w-4 text-red-500" />
                </div>
                <p className="text-xs text-muted-foreground mt-1">Manual input required</p>
              </div>

              <div>
                <Label htmlFor="sputum">Sputum/Cough *</Label>
                <div className="flex items-center gap-2">
                  <Select 
                    value={data.sputum?.toString() || ''} 
                    onValueChange={(value) => setData({...data, sputum: value === 'true'})}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select sputum status" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="true">Yes</SelectItem>
                      <SelectItem value="false">No</SelectItem>
                    </SelectContent>
                  </Select>
                  <AlertTriangle className="h-4 w-4 text-red-500" />
                </div>
                <p className="text-xs text-muted-foreground mt-1">Manual input required</p>
              </div>

              <div>
                <Label htmlFor="chest_auscultation_wheezes">Chest Auscultation Wheezes *</Label>
                <div className="flex items-center gap-2">
                  <Select 
                    value={data.chest_auscultation_wheezes?.toString() || ''} 
                    onValueChange={(value) => setData({...data, chest_auscultation_wheezes: value === 'true'})}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select wheezes status" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="true">Yes</SelectItem>
                      <SelectItem value="false">No</SelectItem>
                    </SelectContent>
                  </Select>
                  <AlertTriangle className="h-4 w-4 text-red-500" />
                </div>
                <p className="text-xs text-muted-foreground mt-1">Manual input required</p>
              </div>
            </div>
          </div>

          {/* Additional Fields */}
          <div className="space-y-4">
            <h3 className="text-lg font-semibold">Additional Information</h3>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <Label htmlFor="allergies">Allergies *</Label>
                <div className="flex items-center gap-2">
                  <Select value={data.allergies || ''} onValueChange={(value) => setData({...data, allergies: value})}>
                    <SelectTrigger>
                      <SelectValue placeholder="Select allergies" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="A. No Allergies">A. No Allergies</SelectItem>
                      <SelectItem value="B. Pollen - grass, and tree pollen-an allergy to these is known as hay fever (Allergic Rhinitis)">B. Pollen (Hay Fever)</SelectItem>
                      <SelectItem value="C. Dust mites">C. Dust mites</SelectItem>
                      <SelectItem value="D. Animal dander, tiny flakes of skin or hair">D. Animal dander</SelectItem>
                      <SelectItem value="E. Food">E. Food</SelectItem>
                      <SelectItem value="F. Insect bites and stings">F. Insect bites and stings</SelectItem>
                      <SelectItem value="G. Medicines">G. Medicines</SelectItem>
                      <SelectItem value="H. Latex-used to make some gloves or plastics">H. Latex</SelectItem>
                      <SelectItem value="I. Mould (Fungus) - these can release small particles into the air that you can breathe in">I. Mould (Fungus)</SelectItem>
                      <SelectItem value="J. Household Chemicals- Including those in detergents and Hair Dyes">J. Household Chemicals</SelectItem>
                    </SelectContent>
                  </Select>
                  {dataAvailability.find(d => d.field === 'allergies')?.available ? (
                    <CheckCircle className="h-4 w-4 text-green-500" />
                  ) : (
                    <AlertTriangle className="h-4 w-4 text-red-500" />
                  )}
                </div>
              </div>

              <div>
                <Label htmlFor="past_history">Past Medical History *</Label>
                <div className="flex items-center gap-2">
                  <Select value={data.past_history || ''} onValueChange={(value) => setData({...data, past_history: value})}>
                    <SelectTrigger>
                      <SelectValue placeholder="Select past history" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="Yes">Yes</SelectItem>
                      <SelectItem value="No">No</SelectItem>
                    </SelectContent>
                  </Select>
                  <AlertTriangle className="h-4 w-4 text-red-500" />
                </div>
                <p className="text-xs text-muted-foreground mt-1">Tuberculosis or heart disease</p>
              </div>
            </div>
          </div>

          <div className="flex justify-between items-center pt-4 border-t">
            <div className="text-sm text-muted-foreground">
              * Mandatory fields for COPD risk assessment
            </div>
            <Button onClick={saveData} disabled={isSaving}>
              {isSaving ? (
                <>
                  <RefreshCw className="h-4 w-4 mr-2 animate-spin" />
                  Saving...
                </>
              ) : (
                <>
                  <Save className="h-4 w-4 mr-2" />
                  Save Data
                </>
              )}
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Data Availability Summary */}
      <Card>
        <CardHeader>
          <CardTitle>Data Availability Summary</CardTitle>
          <CardDescription>
            Overview of which fields are available from existing health records vs. require manual input
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            {dataAvailability.map((item) => (
              <div key={item.field} className="flex items-center justify-between p-3 border rounded-lg">
                <div className="flex-1">
                  <div className="font-medium text-sm">{item.label}</div>
                  {item.mandatory && <Badge variant="outline" className="text-xs mt-1">Required</Badge>}
                  {item.available && (
                    <div className="text-xs text-green-600 mt-1">
                      Source: {item.source}
                      {item.value && ` (${item.value})`}
                    </div>
                  )}
                </div>
                <div className="ml-2">
                  {item.available ? (
                    <CheckCircle className="h-4 w-4 text-green-500" />
                  ) : (
                    <AlertTriangle className={`h-4 w-4 ${item.mandatory ? 'text-red-500' : 'text-orange-500'}`} />
                  )}
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default COPDDataInputsTable;
