import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Checkbox } from '@/components/ui/checkbox';
import { Progress } from '@/components/ui/progress';
import { useToast } from '@/components/ui/use-toast';
import { useAuth } from '@/contexts/AuthContext';
import { 
  Dna, 
  Heart, 
  Shield, 
  Brain, 
  BarChart3, 
  FileText, 
  Upload, 
  Download,
  Loader2,
  CheckCircle,
  AlertTriangle,
  Info
} from 'lucide-react';
import { AIGenomicsService, type GenomicsAnalysisRequest } from '@/services/aiGenomicsService';

interface AnalysisResult {
  genomicsDataId?: string;
  riskPredictions?: any[];
  pronenessPredictions?: any[];
  variants?: any[];
  error?: string;
}

const ComprehensiveGenomicsAnalysis: React.FC = () => {
  const { user } = useAuth();
  const { toast } = useToast();
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analysisProgress, setAnalysisProgress] = useState(0);
  const [analysisResult, setAnalysisResult] = useState<AnalysisResult | null>(null);
  
  // Form state
  const [patientGuid, setPatientGuid] = useState('');
  const [demographics, setDemographics] = useState({
    ethnicity: '',
    region: '',
    gender: '',
    age_group: ''
  });
  const [genomicsData, setGenomicsData] = useState({
    vcf_path: '',
    prs: {
      cardiac: 0,
      cancer: 0,
      autism: 0,
      diabetes: 0,
      ace2: 0,
      ifitm3: 0,
      oas1: 0
    }
  });
  const [biomarkersJson, setBiomarkersJson] = useState('');
  const [ehrDataJson, setEhrDataJson] = useState('');
  const [selectedAnalysisTypes, setSelectedAnalysisTypes] = useState<string[]>(['risk_prediction']);

  const ethnicities = ['European', 'African', 'Asian', 'Hispanic', 'SouthAsian', 'MiddleEastern', 'Mixed'];
  const regions = ['NA', 'EU', 'AS', 'AF', 'SA', 'ME', 'OC'];
  const genders = ['M', 'F', 'Other'];
  const ageGroups = ['0-18', '19-30', '31-40', '41-50', '51-60', '61-70', '71+'];

  const analysisTypes = [
    { id: 'risk_prediction', label: 'Multi-Disease Risk Prediction', icon: Heart },
    { id: 'proneness_analysis', label: 'Viral/Pathogen/Environmental Proneness', icon: Shield },
    { id: 'variant_annotation', label: 'Variant Detection & Annotation', icon: Dna },
    { id: 'population_analysis', label: 'Population Genomics Analysis', icon: BarChart3 }
  ];

  const handleAnalysisTypeChange = (typeId: string, checked: boolean) => {
    if (checked) {
      setSelectedAnalysisTypes(prev => [...prev, typeId]);
    } else {
      setSelectedAnalysisTypes(prev => prev.filter(id => id !== typeId));
    }
  };

  const runAnalysis = async () => {
    if (!user?.id) {
      toast({
        title: "Authentication Required",
        description: "Please log in to run genomics analysis",
        variant: "destructive"
      });
      return;
    }

    if (!patientGuid || !demographics.ethnicity || selectedAnalysisTypes.length === 0) {
      toast({
        title: "Missing Information",
        description: "Please fill in required fields and select at least one analysis type",
        variant: "destructive"
      });
      return;
    }

    setIsAnalyzing(true);
    setAnalysisProgress(0);

    try {
      // Parse JSON inputs
      let biomarkers = {};
      let ehrData = {};
      
      try {
        biomarkers = biomarkersJson ? JSON.parse(biomarkersJson) : {};
      } catch (e) {
        console.warn('Invalid biomarkers JSON, using empty object');
      }
      
      try {
        ehrData = ehrDataJson ? JSON.parse(ehrDataJson) : {};
      } catch (e) {
        console.warn('Invalid EHR data JSON, using empty object');
      }

      // Simulate progress
      const progressInterval = setInterval(() => {
        setAnalysisProgress(prev => Math.min(prev + 10, 90));
      }, 500);

      const request: GenomicsAnalysisRequest = {
        patientGuid,
        demographics,
        genomics: genomicsData,
        biomarkers,
        ehrData,
        analysisTypes: selectedAnalysisTypes as Array<'risk_prediction' | 'proneness_analysis' | 'variant_annotation' | 'population_analysis'>
      };

      const result = await AIGenomicsService.performGenomicsAnalysis(request, user.id);
      
      clearInterval(progressInterval);
      setAnalysisProgress(100);
      
      setAnalysisResult(result);
      
      if (result.error) {
        toast({
          title: "Analysis Error",
          description: result.error,
          variant: "destructive"
        });
      } else {
        toast({
          title: "Analysis Complete",
          description: "Comprehensive genomics analysis completed successfully"
        });
      }
    } catch (error) {
      console.error('Analysis error:', error);
      toast({
        title: "Analysis Failed",
        description: "An error occurred during the analysis",
        variant: "destructive"
      });
    } finally {
      setIsAnalyzing(false);
    }
  };

  const generateReport = async () => {
    if (!user?.id || !analysisResult?.genomicsDataId) {
      toast({
        title: "No Analysis Data",
        description: "Please run an analysis first",
        variant: "destructive"
      });
      return;
    }

    try {
      const report = await AIGenomicsService.generateReport(
        user.id, 
        'comprehensive',
        {
          genomicsDataId: analysisResult.genomicsDataId,
          analysisTypes: selectedAnalysisTypes,
          timestamp: new Date().toISOString()
        }
      );

      if (report) {
        toast({
          title: "Report Generated",
          description: "Comprehensive genomics report has been created"
        });
      } else {
        toast({
          title: "Report Generation Failed",
          description: "Could not generate the report",
          variant: "destructive"
        });
      }
    } catch (error) {
      console.error('Report generation error:', error);
      toast({
        title: "Report Error",
        description: "An error occurred while generating the report",
        variant: "destructive"
      });
    }
  };

  return (
    <div className="space-y-6">
      <Card className="border-primary/20">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Dna className="h-6 w-6 text-primary" />
            Forecura AI Genomics - Comprehensive Analysis Platform
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
            <div className="flex items-center gap-2 p-3 bg-red-50 rounded-lg">
              <Heart className="h-5 w-5 text-red-600" />
              <div>
                <div className="font-semibold text-red-900">Multi-Disease</div>
                <div className="text-xs text-red-700">Cardiac, Cancer, Autism, Diabetes</div>
              </div>
            </div>
            <div className="flex items-center gap-2 p-3 bg-blue-50 rounded-lg">
              <Shield className="h-5 w-5 text-blue-600" />
              <div>
                <div className="font-semibold text-blue-900">Proneness</div>
                <div className="text-xs text-blue-700">Viral, Pathogen, Environmental</div>
              </div>
            </div>
            <div className="flex items-center gap-2 p-3 bg-green-50 rounded-lg">
              <Dna className="h-5 w-5 text-green-600" />
              <div>
                <div className="font-semibold text-green-900">Variants</div>
                <div className="text-xs text-green-700">Detection & Annotation</div>
              </div>
            </div>
            <div className="flex items-center gap-2 p-3 bg-purple-50 rounded-lg">
              <BarChart3 className="h-5 w-5 text-purple-600" />
              <div>
                <div className="font-semibold text-purple-900">Population</div>
                <div className="text-xs text-purple-700">Comparative Analysis</div>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      <Tabs defaultValue="input" className="w-full">
        <TabsList className="grid w-full grid-cols-3">
          <TabsTrigger value="input">Data Input & Configuration</TabsTrigger>
          <TabsTrigger value="analysis">Analysis & Results</TabsTrigger>
          <TabsTrigger value="reports">Reports & Insights</TabsTrigger>
        </TabsList>

        <TabsContent value="input" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Patient Information & Demographics</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="patient-guid">Patient GUID *</Label>
                  <Input
                    id="patient-guid"
                    value={patientGuid}
                    onChange={(e) => setPatientGuid(e.target.value)}
                    placeholder="fc-patient-12345"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="ethnicity">Ethnicity *</Label>
                  <Select value={demographics.ethnicity} onValueChange={(value) => 
                    setDemographics(prev => ({ ...prev, ethnicity: value }))
                  }>
                    <SelectTrigger>
                      <SelectValue placeholder="Select ethnicity" />
                    </SelectTrigger>
                    <SelectContent>
                      {ethnicities.map(ethnicity => (
                        <SelectItem key={ethnicity} value={ethnicity}>{ethnicity}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="region">Region</Label>
                  <Select value={demographics.region} onValueChange={(value) => 
                    setDemographics(prev => ({ ...prev, region: value }))
                  }>
                    <SelectTrigger>
                      <SelectValue placeholder="Select region" />
                    </SelectTrigger>
                    <SelectContent>
                      {regions.map(region => (
                        <SelectItem key={region} value={region}>{region}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="gender">Gender</Label>
                  <Select value={demographics.gender} onValueChange={(value) => 
                    setDemographics(prev => ({ ...prev, gender: value }))
                  }>
                    <SelectTrigger>
                      <SelectValue placeholder="Select gender" />
                    </SelectTrigger>
                    <SelectContent>
                      {genders.map(gender => (
                        <SelectItem key={gender} value={gender}>{gender}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="age-group">Age Group</Label>
                  <Select value={demographics.age_group} onValueChange={(value) => 
                    setDemographics(prev => ({ ...prev, age_group: value }))
                  }>
                    <SelectTrigger>
                      <SelectValue placeholder="Select age group" />
                    </SelectTrigger>
                    <SelectContent>
                      {ageGroups.map(ageGroup => (
                        <SelectItem key={ageGroup} value={ageGroup}>{ageGroup}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Genomics Data & PRS Scores</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="vcf-path">VCF File Path (Optional)</Label>
                <Input
                  id="vcf-path"
                  value={genomicsData.vcf_path}
                  onChange={(e) => setGenomicsData(prev => ({ ...prev, vcf_path: e.target.value }))}
                  placeholder="gs://bucket/sample.vcf.gz"
                />
              </div>
              
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <div className="space-y-2">
                  <Label>Cardiac PRS</Label>
                  <Input
                    type="number"
                    step="0.01"
                    min="0"
                    max="1"
                    value={genomicsData.prs.cardiac}
                    onChange={(e) => setGenomicsData(prev => ({
                      ...prev,
                      prs: { ...prev.prs, cardiac: parseFloat(e.target.value) || 0 }
                    }))}
                  />
                </div>
                <div className="space-y-2">
                  <Label>Cancer PRS</Label>
                  <Input
                    type="number"
                    step="0.01"
                    min="0"
                    max="1"
                    value={genomicsData.prs.cancer}
                    onChange={(e) => setGenomicsData(prev => ({
                      ...prev,
                      prs: { ...prev.prs, cancer: parseFloat(e.target.value) || 0 }
                    }))}
                  />
                </div>
                <div className="space-y-2">
                  <Label>Autism PRS</Label>
                  <Input
                    type="number"
                    step="0.01"
                    min="0"
                    max="1"
                    value={genomicsData.prs.autism}
                    onChange={(e) => setGenomicsData(prev => ({
                      ...prev,
                      prs: { ...prev.prs, autism: parseFloat(e.target.value) || 0 }
                    }))}
                  />
                </div>
                <div className="space-y-2">
                  <Label>Diabetes PRS</Label>
                  <Input
                    type="number"
                    step="0.01"
                    min="0"
                    max="1"
                    value={genomicsData.prs.diabetes}
                    onChange={(e) => setGenomicsData(prev => ({
                      ...prev,
                      prs: { ...prev.prs, diabetes: parseFloat(e.target.value) || 0 }
                    }))}
                  />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Additional Data Sources</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="biomarkers">Biomarkers Data (JSON)</Label>
                <Textarea
                  id="biomarkers"
                  value={biomarkersJson}
                  onChange={(e) => setBiomarkersJson(e.target.value)}
                  placeholder='{"Hb": 13.2, "SpO2": 98, "HbA1c": 5.8}'
                  rows={3}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="ehr-data">EHR Data (JSON)</Label>
                <Textarea
                  id="ehr-data"
                  value={ehrDataJson}
                  onChange={(e) => setEhrDataJson(e.target.value)}
                  placeholder='{"diagnoses": ["hypertension"], "medications": ["metformin"]}'
                  rows={3}
                />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Analysis Configuration</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <Label>Select Analysis Types *</Label>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {analysisTypes.map(type => {
                    const Icon = type.icon;
                    return (
                      <div key={type.id} className="flex items-center space-x-3">
                        <Checkbox
                          id={type.id}
                          checked={selectedAnalysisTypes.includes(type.id)}
                          onCheckedChange={(checked) => handleAnalysisTypeChange(type.id, checked as boolean)}
                        />
                        <div className="flex items-center gap-2">
                          <Icon className="h-4 w-4" />
                          <Label htmlFor={type.id}>{type.label}</Label>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="analysis" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center justify-between">
                <span>Analysis Control Panel</span>
                <Button 
                  onClick={runAnalysis} 
                  disabled={isAnalyzing}
                  className="bg-primary hover:bg-primary/90"
                >
                  {isAnalyzing ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      Analyzing...
                    </>
                  ) : (
                    <>
                      <Dna className="mr-2 h-4 w-4" />
                      Run Comprehensive Analysis
                    </>
                  )}
                </Button>
              </CardTitle>
            </CardHeader>
            <CardContent>
              {isAnalyzing && (
                <div className="space-y-4">
                  <div className="text-sm text-muted-foreground">
                    Running Forecura AI Genomics analysis using proprietary formulae...
                  </div>
                  <Progress value={analysisProgress} className="w-full" />
                  <div className="text-xs text-muted-foreground">
                    Progress: {analysisProgress}%
                  </div>
                </div>
              )}
              
              {analysisResult && !analysisResult.error && (
                <div className="space-y-4">
                  <div className="flex items-center gap-2 text-green-600">
                    <CheckCircle className="h-5 w-5" />
                    <span>Analysis completed successfully!</span>
                  </div>
                  
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    {analysisResult.riskPredictions && (
                      <div className="bg-red-50 p-4 rounded-lg">
                        <h4 className="font-semibold flex items-center gap-2">
                          <Heart className="h-4 w-4 text-red-600" />
                          Risk Predictions
                        </h4>
                        <p className="text-sm text-muted-foreground">
                          {analysisResult.riskPredictions.length} disease risks analyzed
                        </p>
                      </div>
                    )}
                    
                    {analysisResult.pronenessPredictions && (
                      <div className="bg-blue-50 p-4 rounded-lg">
                        <h4 className="font-semibold flex items-center gap-2">
                          <Shield className="h-4 w-4 text-blue-600" />
                          Proneness Analysis
                        </h4>
                        <p className="text-sm text-muted-foreground">
                          {analysisResult.pronenessPredictions.length} susceptibility scores computed
                        </p>
                      </div>
                    )}
                    
                    {analysisResult.variants && (
                      <div className="bg-green-50 p-4 rounded-lg">
                        <h4 className="font-semibold flex items-center gap-2">
                          <Dna className="h-4 w-4 text-green-600" />
                          Variant Analysis
                        </h4>
                        <p className="text-sm text-muted-foreground">
                          {analysisResult.variants.length} variants annotated
                        </p>
                      </div>
                    )}
                  </div>
                </div>
              )}
              
              {analysisResult?.error && (
                <div className="flex items-center gap-2 text-red-600">
                  <AlertTriangle className="h-5 w-5" />
                  <span>Analysis failed: {analysisResult.error}</span>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="reports" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center justify-between">
                <span>Report Generation</span>
                <Button 
                  onClick={generateReport}
                  disabled={!analysisResult?.genomicsDataId}
                  variant="outline"
                >
                  <FileText className="mr-2 h-4 w-4" />
                  Generate Report
                </Button>
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="bg-blue-50 p-4 rounded-lg">
                <div className="flex items-start gap-3">
                  <Info className="h-5 w-5 text-blue-600 mt-0.5" />
                  <div>
                    <h4 className="font-semibold text-blue-900">Forecura AI Genomics Report</h4>
                    <p className="text-sm text-blue-700 mt-1">
                      Comprehensive genomics analysis report including risk predictions, proneness analysis, 
                      variant annotations, and population comparisons using proprietary Forecura formulae 
                      (GCOBI, CSS, VSS, API, Wcorr).
                    </p>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
};

export default ComprehensiveGenomicsAnalysis;