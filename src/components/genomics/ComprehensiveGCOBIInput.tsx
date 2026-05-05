import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { 
  Calculator, 
  Brain, 
  Heart, 
  Activity, 
  Microscope, 
  Stethoscope,
  FileText,
  Camera,
  Dna,
  Save,
  RefreshCw,
  CheckCircle
} from 'lucide-react';
import { useToast } from '@/components/ui/use-toast';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';

interface ComprehensiveGCOBIData {
  // Clinical Data Layer
  clinical_data: {
    height?: number;
    weight?: number;
    bmi?: number;
    blood_pressure?: { systolic: number; diastolic: number };
    temperature?: number;
    medications?: string[];
    allergies?: string[];
    smoking_status?: string;
    alcohol_consumption?: string;
  };
  
  // Diagnostic Data Layer
  diagnostic_data: {
    laboratory_results?: any[];
    radiology_reports?: any[];
    pathology_reports?: any[];
    vital_signs?: any;
  };

  // AI Services Data
  ai_biomarkers: any;
  ai_disease_progression: any;
  ai_ecg: any;
  ai_cognitive: any;
  ai_dermatology: any;
  ai_symptoms: any;
  ai_imaging: any;
  ai_document_intelligence: any;

  // Auto-calculated proprietary formulae
  css_score?: number;
  vss_score?: number;
  api_score?: number;
  wcorr_score?: number;

  // GCOBI Parameters
  raw_biomarker_value: number;
  genotype_melanin_index: number;
  optical_melanin_index: number;
  alpha_coefficient: number;
  beta_coefficient: number;
  corrected_value?: number;
  
  // Metadata
  population_ancestry?: string;
  confidence_score?: number;
}

export const ComprehensiveGCOBIInput: React.FC = () => {
  const { toast } = useToast();
  const { user } = useAuth();
  const [isLoading, setIsLoading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [dataFetchProgress, setDataFetchProgress] = useState(0);
  const [activeTab, setActiveTab] = useState('clinical');

  const [data, setData] = useState<ComprehensiveGCOBIData>({
    clinical_data: {},
    diagnostic_data: {},
    ai_biomarkers: {},
    ai_disease_progression: {},
    ai_ecg: {},
    ai_cognitive: {},
    ai_dermatology: {},
    ai_symptoms: {},
    ai_imaging: {},
    ai_document_intelligence: {},
    raw_biomarker_value: 0,
    genotype_melanin_index: 0,
    optical_melanin_index: 0,
    alpha_coefficient: 0.15,
    beta_coefficient: 0.25,
  });

  // Auto-populate data from various AI services
  const fetchAIServicesData = async () => {
    if (!user?.id) return;
    
    setIsLoading(true);
    setDataFetchProgress(0);

    try {
      // Fetch AI Biomarkers
      setDataFetchProgress(10);
      const { data: biomarkersData } = await supabase
        .from('ai_biomarker_readings')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false })
        .limit(1);

      // Fetch AI Disease Progression
      setDataFetchProgress(20);
      const { data: diseaseProgressionData } = await supabase
        .from('ai_disease_risk_assessments')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false })
        .limit(1);

      // Fetch AI ECG
      setDataFetchProgress(30);
      const { data: ecgData } = await supabase
        .from('enhanced_ecg_analyses')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false })
        .limit(1);

      // Fetch AI Cognitive
      setDataFetchProgress(40);
      const { data: cognitiveData } = await supabase
        .from('ai_cognitive_assessments')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false })
        .limit(1);

      // Fetch Clinical Data from profiles
      setDataFetchProgress(50);
      const { data: profileData } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', user.id)
        .single();

      // Fetch Vital Signs
      setDataFetchProgress(60);
      const { data: vitalSignsData } = await supabase
        .from('vital_signs')
        .select('*')
        .eq('user_id', user.id)
        .order('measurement_date', { ascending: false })
        .limit(1);

      // Fetch Laboratory Results  
      setDataFetchProgress(70);
      const { data: labData } = await supabase
        .from('laboratory_results')
        .select('*')
        .eq('user_id', user.id)
        .order('test_date', { ascending: false })
        .limit(10);

      // Auto-populate the comprehensive data
      setDataFetchProgress(80);
      const updatedData: ComprehensiveGCOBIData = {
        ...data,
        clinical_data: {
          height: profileData?.height || 0,
          weight: profileData?.weight || 0,
          bmi: profileData?.bmi || 0,
          blood_pressure: {
            systolic: profileData?.systolic_bp || 0,
            diastolic: profileData?.diastolic_bp || 0
          },
          medications: (profileData?.clinical as any)?.medications || [],
          allergies: (profileData?.clinical as any)?.allergies || [],
          smoking_status: (profileData?.clinical as any)?.smoker || 'unknown',
          alcohol_consumption: (profileData?.clinical as any)?.alcohol || 'unknown'
        },
        diagnostic_data: {
          laboratory_results: labData || [],
          vital_signs: vitalSignsData?.[0] || {},
        },
        ai_biomarkers: biomarkersData?.[0] || {},
        ai_disease_progression: diseaseProgressionData?.[0] || {},
        ai_ecg: ecgData?.[0] || {},
        ai_cognitive: cognitiveData?.[0] || {},
        ai_dermatology: {},
        ai_symptoms: {},
        ai_imaging: {},
        ai_document_intelligence: {}
      };

      // Auto-calculate proprietary formulae
      setDataFetchProgress(90);
      updatedData.css_score = calculateCSS(updatedData);
      updatedData.vss_score = calculateVSS(updatedData);
      updatedData.api_score = calculateAPI(updatedData);
      updatedData.wcorr_score = calculateWcorr(updatedData);

      // Auto-populate GCOBI parameters from biomarkers data
      if (biomarkersData?.[0]) {
        const biomarker = biomarkersData[0];
        updatedData.raw_biomarker_value = (biomarker.biomarkers as any)?.hemoglobin || 12.5;
        updatedData.genotype_melanin_index = (biomarker.biomarkers as any)?.melanin_index || 0.65;
        updatedData.optical_melanin_index = (biomarker.od_values as any)?.melanin_optical || 0.55;
      }

      setData(updatedData);
      setDataFetchProgress(100);

      toast({
        title: "Data Fetched Successfully",
        description: "All AI services data has been populated automatically",
      });

    } catch (error) {
      console.error('Error fetching AI services data:', error);
      toast({
        title: "Error Fetching Data",
        description: "Failed to load data from AI services",
        variant: "destructive"
      });
    } finally {
      setIsLoading(false);
    }
  };

  // Calculate CSS (Clinical Severity Score)
  const calculateCSS = (data: ComprehensiveGCOBIData): number => {
    const clinical = data.clinical_data;
    let score = 0;
    
    // BMI factor
    if (clinical.bmi) {
      if (clinical.bmi < 18.5 || clinical.bmi > 30) score += 0.2;
      else if (clinical.bmi > 25) score += 0.1;
    }
    
    // Blood pressure factor
    if (clinical.blood_pressure) {
      const { systolic, diastolic } = clinical.blood_pressure;
      if (systolic > 140 || diastolic > 90) score += 0.3;
      else if (systolic > 130 || diastolic > 80) score += 0.15;
    }
    
    // Smoking factor
    if (clinical.smoking_status === 'yes') score += 0.25;
    
    // Medication complexity
    if (clinical.medications && clinical.medications.length > 3) score += 0.1;
    
    return Math.min(score, 1.0); // Cap at 1.0
  };

  // Calculate VSS (Vital Signs Score)
  const calculateVSS = (data: ComprehensiveGCOBIData): number => {
    const vitals = data.diagnostic_data.vital_signs;
    if (!vitals) return 0;
    
    let score = 0;
    
    // Heart rate assessment
    if (vitals.heart_rate) {
      if (vitals.heart_rate < 60 || vitals.heart_rate > 100) score += 0.2;
    }
    
    // Temperature assessment
    if (vitals.temperature) {
      if (vitals.temperature > 37.5 || vitals.temperature < 36.0) score += 0.3;
    }
    
    // SpO2 assessment
    if (vitals.oxygen_saturation) {
      if (vitals.oxygen_saturation < 95) score += 0.5;
    }
    
    return Math.min(score, 1.0);
  };

  // Calculate API (AI Processing Index)
  const calculateAPI = (data: ComprehensiveGCOBIData): number => {
    let score = 0;
    const services = [
      data.ai_biomarkers,
      data.ai_disease_progression,
      data.ai_ecg,
      data.ai_cognitive
    ];
    
    // Count available AI services
    const availableServices = services.filter(service => 
      service && Object.keys(service).length > 0
    ).length;
    
    score = availableServices / services.length;
    
    // Confidence boost from biomarkers
    if (data.ai_biomarkers?.confidence_score) {
      score += (data.ai_biomarkers.confidence_score / 100) * 0.3;
    }
    
    return Math.min(score, 1.0);
  };

  // Calculate Wcorr (Weight Correlation)
  const calculateWcorr = (data: ComprehensiveGCOBIData): number => {
    const clinical = data.clinical_data;
    if (!clinical.weight || !clinical.height) return 0;
    
    const bmi = clinical.bmi || (clinical.weight / Math.pow(clinical.height / 100, 2));
    
    // Correlation factor based on BMI deviation from normal
    const normalBMI = 22.5; // Ideal BMI
    const deviation = Math.abs(bmi - normalBMI) / normalBMI;
    
    return Math.max(0, 1 - deviation);
  };

  // Calculate GCOBI corrected value
  const calculateGCOBI = (): number => {
    const { raw_biomarker_value, genotype_melanin_index, optical_melanin_index, alpha_coefficient, beta_coefficient } = data;
    if (!raw_biomarker_value) return 0;
    
    return raw_biomarker_value / (1 + alpha_coefficient * genotype_melanin_index + beta_coefficient * optical_melanin_index);
  };

  // Save to Supabase
  const saveToSupabase = async () => {
    if (!user?.id) return;
    
    setIsSaving(true);
    try {
      const correctedValue = calculateGCOBI();
      
      const { error } = await supabase
        .from('ai_gcobi_parameters')
        .insert({
          user_id: user.id,
          clinical_data: data.clinical_data,
          diagnostic_data: data.diagnostic_data,
          ai_biomarkers: data.ai_biomarkers,
          ai_disease_progression: data.ai_disease_progression,
          ai_ecg: data.ai_ecg,
          ai_cognitive: data.ai_cognitive,
          ai_dermatology: data.ai_dermatology,
          ai_symptoms: data.ai_symptoms,
          ai_imaging: data.ai_imaging,
          ai_document_intelligence: data.ai_document_intelligence,
          css_score: data.css_score,
          vss_score: data.vss_score,
          api_score: data.api_score,
          wcorr_score: data.wcorr_score,
          raw_biomarker_value: data.raw_biomarker_value,
          genotype_melanin_index: data.genotype_melanin_index,
          optical_melanin_index: data.optical_melanin_index,
          alpha_coefficient: data.alpha_coefficient,
          beta_coefficient: data.beta_coefficient,
          corrected_value: correctedValue,
          population_ancestry: data.population_ancestry,
          confidence_score: data.confidence_score
        });

      if (error) throw error;

      toast({
        title: "Data Saved Successfully",
        description: "GCOBI parameters have been persisted to Supabase",
      });

    } catch (error) {
      console.error('Error saving data:', error);
      toast({
        title: "Error Saving Data",
        description: "Failed to save GCOBI parameters",
        variant: "destructive"
      });
    } finally {
      setIsSaving(false);
    }
  };

  useEffect(() => {
    if (user?.id) {
      fetchAIServicesData();
    }
  }, [user?.id]);

  return (
    <div className="space-y-6">
      {/* Header */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Dna className="h-5 w-5" />
            Comprehensive GCOBI Input Parameters
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex gap-4 mb-4">
            <Button onClick={fetchAIServicesData} disabled={isLoading}>
              {isLoading ? (
                <>
                  <RefreshCw className="h-4 w-4 mr-2 animate-spin" />
                  Fetching Data...
                </>
              ) : (
                <>
                  <RefreshCw className="h-4 w-4 mr-2" />
                  Refresh AI Data
                </>
              )}
            </Button>
            <Button onClick={saveToSupabase} disabled={isSaving} variant="default">
              {isSaving ? (
                <>
                  <RefreshCw className="h-4 w-4 mr-2 animate-spin" />
                  Saving...
                </>
              ) : (
                <>
                  <Save className="h-4 w-4 mr-2" />
                  Save to Supabase
                </>
              )}
            </Button>
          </div>
          
          {isLoading && (
            <div className="space-y-2">
              <div className="flex justify-between text-sm">
                <span>Fetching AI Services Data...</span>
                <span>{dataFetchProgress}%</span>
              </div>
              <Progress value={dataFetchProgress} className="w-full" />
            </div>
          )}
        </CardContent>
      </Card>

      {/* Proprietary Formulae Results */}
      <Card>
        <CardHeader>
          <CardTitle>Auto-Calculated Proprietary Formulae</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="text-center p-4 bg-blue-50 rounded-lg">
              <div className="text-2xl font-bold text-blue-600">
                {data.css_score?.toFixed(3) || '0.000'}
              </div>
              <div className="text-sm text-blue-500">CSS Score</div>
            </div>
            <div className="text-center p-4 bg-green-50 rounded-lg">
              <div className="text-2xl font-bold text-green-600">
                {data.vss_score?.toFixed(3) || '0.000'}
              </div>
              <div className="text-sm text-green-500">VSS Score</div>
            </div>
            <div className="text-center p-4 bg-purple-50 rounded-lg">
              <div className="text-2xl font-bold text-purple-600">
                {data.api_score?.toFixed(3) || '0.000'}
              </div>
              <div className="text-sm text-purple-500">API Score</div>
            </div>
            <div className="text-center p-4 bg-orange-50 rounded-lg">
              <div className="text-2xl font-bold text-orange-600">
                {data.wcorr_score?.toFixed(3) || '0.000'}
              </div>
              <div className="text-sm text-orange-500">Wcorr Score</div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* GCOBI Calculation */}
      <Card>
        <CardHeader>
          <CardTitle>GCOBI Calculation Results</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
            <div>
              <Label htmlFor="rawValue">Raw Biomarker Value</Label>
              <Input
                id="rawValue"
                type="number"
                step="0.1"
                value={data.raw_biomarker_value}
                onChange={(e) => setData({ ...data, raw_biomarker_value: parseFloat(e.target.value) || 0 })}
              />
            </div>
            <div>
              <Label htmlFor="genotypeIndex">Genotype Melanin Index</Label>
              <Input
                id="genotypeIndex"
                type="number"
                step="0.01"
                value={data.genotype_melanin_index}
                onChange={(e) => setData({ ...data, genotype_melanin_index: parseFloat(e.target.value) || 0 })}
              />
            </div>
            <div>
              <Label htmlFor="opticalIndex">Optical Melanin Index</Label>
              <Input
                id="opticalIndex"
                type="number"
                step="0.01"
                value={data.optical_melanin_index}
                onChange={(e) => setData({ ...data, optical_melanin_index: parseFloat(e.target.value) || 0 })}
              />
            </div>
          </div>
          
          <div className="text-center p-6 bg-gradient-to-r from-purple-50 to-blue-50 rounded-lg">
            <div className="text-3xl font-bold text-purple-600 mb-2">
              {calculateGCOBI().toFixed(3)}
            </div>
            <div className="text-sm text-purple-500">GCOBI Corrected Value</div>
            <div className="text-xs text-muted-foreground mt-2">
              Formula: {data.raw_biomarker_value} / (1 + {data.alpha_coefficient} × {data.genotype_melanin_index} + {data.beta_coefficient} × {data.optical_melanin_index})
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Data Layers Tabs */}
      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList className="grid w-full grid-cols-4">
          <TabsTrigger value="clinical" className="flex items-center gap-2">
            <Stethoscope className="h-4 w-4" />
            Clinical
          </TabsTrigger>
          <TabsTrigger value="diagnostic" className="flex items-center gap-2">
            <Microscope className="h-4 w-4" />
            Diagnostic
          </TabsTrigger>
          <TabsTrigger value="ai-biomarkers" className="flex items-center gap-2">
            <Activity className="h-4 w-4" />
            AI Services
          </TabsTrigger>
          <TabsTrigger value="metadata" className="flex items-center gap-2">
            <FileText className="h-4 w-4" />
            Metadata
          </TabsTrigger>
        </TabsList>

        <TabsContent value="clinical" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Clinical Data Layer</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <Label>Height (cm)</Label>
                  <div className="text-lg font-semibold">{data.clinical_data.height || 'N/A'}</div>
                </div>
                <div>
                  <Label>Weight (kg)</Label>
                  <div className="text-lg font-semibold">{data.clinical_data.weight || 'N/A'}</div>
                </div>
                <div>
                  <Label>BMI</Label>
                  <div className="text-lg font-semibold">{data.clinical_data.bmi || 'N/A'}</div>
                </div>
                <div>
                  <Label>Blood Pressure</Label>
                  <div className="text-lg font-semibold">
                    {data.clinical_data.blood_pressure ? 
                      `${data.clinical_data.blood_pressure.systolic}/${data.clinical_data.blood_pressure.diastolic}` 
                      : 'N/A'}
                  </div>
                </div>
                <div>
                  <Label>Smoking Status</Label>
                  <Badge variant={data.clinical_data.smoking_status === 'yes' ? 'destructive' : 'secondary'}>
                    {data.clinical_data.smoking_status || 'Unknown'}
                  </Badge>
                </div>
                <div>
                  <Label>Medications Count</Label>
                  <div className="text-lg font-semibold">{data.clinical_data.medications?.length || 0}</div>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="diagnostic" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Diagnostic Data Layer</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div>
                  <Label>Laboratory Results</Label>
                  <div className="text-sm text-muted-foreground">
                    {data.diagnostic_data.laboratory_results?.length || 0} recent lab results available
                  </div>
                </div>
                <div>
                  <Label>Latest Vital Signs</Label>
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-2 mt-2">
                    {data.diagnostic_data.vital_signs && Object.entries(data.diagnostic_data.vital_signs).map(([key, value]) => (
                      <div key={key} className="text-center p-2 bg-muted rounded">
                        <div className="text-xs text-muted-foreground">{key}</div>
                        <div className="font-semibold">{String(value)}</div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="ai-biomarkers" className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Activity className="h-4 w-4" />
                  AI Biomarkers
                  {Object.keys(data.ai_biomarkers).length > 0 && <CheckCircle className="h-4 w-4 text-green-500" />}
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-sm text-muted-foreground">
                  {Object.keys(data.ai_biomarkers).length} biomarker fields available
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Heart className="h-4 w-4" />
                  AI ECG
                  {Object.keys(data.ai_ecg).length > 0 && <CheckCircle className="h-4 w-4 text-green-500" />}
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-sm text-muted-foreground">
                  {Object.keys(data.ai_ecg).length} ECG analysis fields available
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Brain className="h-4 w-4" />
                  AI Cognitive
                  {Object.keys(data.ai_cognitive).length > 0 && <CheckCircle className="h-4 w-4 text-green-500" />}
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-sm text-muted-foreground">
                  {Object.keys(data.ai_cognitive).length} cognitive assessment fields available
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Microscope className="h-4 w-4" />
                  AI Disease Progression
                  {Object.keys(data.ai_disease_progression).length > 0 && <CheckCircle className="h-4 w-4 text-green-500" />}
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-sm text-muted-foreground">
                  {Object.keys(data.ai_disease_progression).length} disease risk fields available
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="metadata" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Population & Metadata</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <Label htmlFor="ancestry">Population Ancestry</Label>
                <Select value={data.population_ancestry || ''} onValueChange={(value) => setData({ ...data, population_ancestry: value })}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select ancestry" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="African">African</SelectItem>
                    <SelectItem value="Asian">Asian</SelectItem>
                    <SelectItem value="European">European</SelectItem>
                    <SelectItem value="Hispanic">Hispanic/Latino</SelectItem>
                    <SelectItem value="Native American">Native American</SelectItem>
                    <SelectItem value="Pacific Islander">Pacific Islander</SelectItem>
                    <SelectItem value="Mixed">Mixed Ancestry</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              
              <div>
                <Label htmlFor="confidence">Confidence Score</Label>
                <Input
                  id="confidence"
                  type="number"
                  step="0.01"
                  min="0"
                  max="1"
                  value={data.confidence_score || ''}
                  onChange={(e) => setData({ ...data, confidence_score: parseFloat(e.target.value) || 0 })}
                  placeholder="0.95"
                />
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
};