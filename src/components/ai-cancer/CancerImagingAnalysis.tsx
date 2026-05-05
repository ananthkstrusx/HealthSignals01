import React, { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { 
  Scan, 
  Upload, 
  Brain, 
  Heart, 
  Zap, 
  CircuitBoard, 
  Target,
  AlertTriangle,
  CheckCircle,
  Activity,
  Eye,
  BarChart3
} from 'lucide-react';
import { useCancerImaging } from '@/hooks/useCancerImaging';
import { useToast } from '@/hooks/use-toast';

interface OrganSystemAnalysis {
  organ: string;
  icon: React.ReactNode;
  cancerTypes: string[];
  imagingMethods: string[];
  riskFactors: string[];
}

const ORGAN_SYSTEMS: OrganSystemAnalysis[] = [
  {
    organ: 'Breast',
    icon: <Heart className="h-5 w-5" />,
    cancerTypes: ['Invasive ductal carcinoma', 'Invasive lobular carcinoma', 'DCIS'],
    imagingMethods: ['Mammography', 'Ultrasound', 'MRI', 'Digital Breast Tomosynthesis'],
    riskFactors: ['Family history', 'BRCA mutations', 'Age', 'Hormonal factors']
  },
  {
    organ: 'Lung',
    icon: <CircuitBoard className="h-5 w-5" />,
    cancerTypes: ['NSCLC Adenocarcinoma', 'NSCLC Squamous cell', 'SCLC'],
    imagingMethods: ['Low-dose CT', 'Chest X-ray', 'PET-CT'],
    riskFactors: ['Smoking', 'Radon exposure', 'Asbestos', 'Air pollution']
  },
  {
    organ: 'Colorectal',
    icon: <Target className="h-5 w-5" />,
    cancerTypes: ['Adenocarcinoma', 'Carcinoid tumors', 'Lymphomas'],
    imagingMethods: ['CT Colonography', 'PET-CT', 'Endoscopic imaging'],
    riskFactors: ['Age', 'Family history', 'Inflammatory bowel disease', 'Diet']
  },
  {
    organ: 'Liver',
    icon: <Zap className="h-5 w-5" />,
    cancerTypes: ['Hepatocellular carcinoma', 'Cholangiocarcinoma', 'Metastatic disease'],
    imagingMethods: ['CT', 'MRI', 'PET-CT', 'Ultrasound'],
    riskFactors: ['Hepatitis B/C', 'Cirrhosis', 'Alcohol', 'NAFLD']
  },
  {
    organ: 'Pancreas',
    icon: <Activity className="h-5 w-5" />,
    cancerTypes: ['Pancreatic ductal adenocarcinoma', 'Neuroendocrine tumors'],
    imagingMethods: ['CT', 'MRI', 'PET-CT', 'Endoscopic ultrasound'],
    riskFactors: ['Smoking', 'Diabetes', 'Chronic pancreatitis', 'Family history']
  },
  {
    organ: 'Prostate',
    icon: <Target className="h-5 w-5" />,
    cancerTypes: ['Adenocarcinoma', 'Neuroendocrine carcinoma'],
    imagingMethods: ['Multiparametric MRI', 'PSMA PET-CT', 'Ultrasound'],
    riskFactors: ['Age', 'Race', 'Family history', 'Genetic factors']
  },
  {
    organ: 'Cervical',
    icon: <Eye className="h-5 w-5" />,
    cancerTypes: ['Squamous cell carcinoma', 'Adenocarcinoma'],
    imagingMethods: ['MRI', 'CT', 'PET-CT', 'Ultrasound'],
    riskFactors: ['HPV infection', 'Smoking', 'Immunosuppression']
  },
  {
    organ: 'Ovarian',
    icon: <Heart className="h-5 w-5" />,
    cancerTypes: ['Serous carcinoma', 'Endometrioid carcinoma', 'Clear cell carcinoma'],
    imagingMethods: ['Ultrasound', 'MRI', 'CT', 'PET-CT'],
    riskFactors: ['BRCA mutations', 'Family history', 'Age', 'Nulliparity']
  },
  {
    organ: 'Thyroid',
    icon: <CircuitBoard className="h-5 w-5" />,
    cancerTypes: ['Papillary thyroid carcinoma', 'Follicular carcinoma', 'Medullary carcinoma'],
    imagingMethods: ['Ultrasound', 'CT', 'MRI', 'Nuclear medicine scans'],
    riskFactors: ['Radiation exposure', 'Iodine deficiency', 'Genetic syndromes']
  },
  {
    organ: 'Brain',
    icon: <Brain className="h-5 w-5" />,
    cancerTypes: ['Glioblastoma', 'Meningioma', 'Astrocytoma', 'Oligodendroglioma'],
    imagingMethods: ['MRI', 'fMRI', 'PET-CT', 'DTI'],
    riskFactors: ['Genetic mutations', 'Radiation exposure', 'Age', 'Immune disorders']
  },
  {
    organ: 'Skin',
    icon: <Eye className="h-5 w-5" />,
    cancerTypes: ['Melanoma', 'Basal cell carcinoma', 'Squamous cell carcinoma'],
    imagingMethods: ['Dermoscopy', 'Reflectance confocal microscopy', 'Smartphone imaging'],
    riskFactors: ['UV exposure', 'Fair skin', 'Moles', 'Family history']
  },
  {
    organ: 'Hematologic',
    icon: <Activity className="h-5 w-5" />,
    cancerTypes: ['Acute myeloid leukemia', 'Lymphomas', 'Multiple myeloma'],
    imagingMethods: ['Digital pathology imaging', 'Flow cytometry', 'Bone marrow biopsy'],
    riskFactors: ['Genetic disorders', 'Previous chemotherapy', 'Radiation exposure']
  }
];

const CancerImagingAnalysis: React.FC = () => {
  const { handleImageUpload, handleCancerImageAnalysis, uploading, analyzing, analyses } = useCancerImaging();
  const { toast } = useToast();
  const [selectedOrgan, setSelectedOrgan] = useState<string>('');
  const [selectedImageType, setSelectedImageType] = useState<string>('');
  const [uploadedFile, setUploadedFile] = useState<File | null>(null);

  const handleFileUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      setUploadedFile(file);
      toast({
        title: "Image Selected",
        description: `Selected ${file.name} for cancer imaging analysis`
      });
    }
  };

  const performCancerAnalysis = async () => {
    if (!uploadedFile || !selectedOrgan || !selectedImageType) {
      toast({
        title: "Missing Information",
        description: "Please select an image, organ system, and imaging type",
        variant: "destructive"
      });
      return;
    }

    try {
      // Upload image
      const imageUrl = await handleImageUpload(uploadedFile);
      if (!imageUrl) {
        throw new Error('Failed to upload image');
      }

      // Analyze for cancer
      const analysis = await handleCancerImageAnalysis(
        imageUrl,
        selectedImageType as any,
        selectedOrgan,
        'DeepOncology-v4.2'
      );

      if (analysis) {
        toast({
          title: "Cancer Analysis Complete",
          description: "AI has analyzed the medical image for cancer markers"
        });
      }
    } catch (error) {
      toast({
        title: "Analysis Failed",
        description: "Unable to complete cancer imaging analysis",
        variant: "destructive"
      });
    }
  };

  const getLatestAnalysisForOrgan = (organ: string) => {
    return analyses.find(analysis => 
      analysis.organ_system?.toLowerCase().includes(organ.toLowerCase())
    );
  };

  const getCancerRiskLevel = (analysis: any) => {
    if (!analysis) return 'unknown';
    
    const confidence = analysis.confidence_score || 0;
    const hasConditions = analysis.cancer_types_detected?.length > 0;
    
    if (confidence > 80 && hasConditions) return 'high';
    if (confidence > 60 && hasConditions) return 'medium';
    if (confidence > 40) return 'low';
    return 'very-low';
  };

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Scan className="h-5 w-5" />
            Cancer Imaging Analysis
          </CardTitle>
          <CardDescription>
            AI-powered cancer detection and analysis across all organ systems using advanced medical imaging
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Tabs defaultValue="upload" className="w-full">
            <TabsList className="grid w-full grid-cols-3">
              <TabsTrigger value="upload">Image Upload</TabsTrigger>
              <TabsTrigger value="analysis">Cancer Analysis</TabsTrigger>
              <TabsTrigger value="results">Results Dashboard</TabsTrigger>
            </TabsList>

            <TabsContent value="upload" className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="organ-select">Organ System</Label>
                  <Select value={selectedOrgan} onValueChange={setSelectedOrgan}>
                    <SelectTrigger>
                      <SelectValue placeholder="Select organ system" />
                    </SelectTrigger>
                    <SelectContent>
                      {ORGAN_SYSTEMS.map((system) => (
                        <SelectItem key={system.organ} value={system.organ}>
                          <div className="flex items-center gap-2">
                            {system.icon}
                            {system.organ}
                          </div>
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="imaging-type">Imaging Type</Label>
                  <Select value={selectedImageType} onValueChange={setSelectedImageType}>
                    <SelectTrigger>
                      <SelectValue placeholder="Select imaging method" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="ct">CT Scan</SelectItem>
                      <SelectItem value="mri">MRI</SelectItem>
                      <SelectItem value="x-ray">X-Ray</SelectItem>
                      <SelectItem value="ultrasound">Ultrasound</SelectItem>
                      <SelectItem value="pet-ct">PET-CT</SelectItem>
                      <SelectItem value="mammography">Mammography</SelectItem>
                      <SelectItem value="dermoscopy">Dermoscopy</SelectItem>
                      <SelectItem value="endoscopic">Endoscopic Imaging</SelectItem>
                      <SelectItem value="digital-pathology">Digital Pathology</SelectItem>
                      <SelectItem value="other">Other</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="image-upload">Medical Image</Label>
                <Input
                  id="image-upload"
                  type="file"
                  accept="image/*"
                  onChange={handleFileUpload}
                  className="cursor-pointer"
                />
              </div>

              <Button 
                onClick={performCancerAnalysis}
                disabled={uploading || analyzing || !uploadedFile || !selectedOrgan}
                className="w-full"
              >
                {uploading ? (
                  "Uploading..."
                ) : analyzing ? (
                  "Analyzing for Cancer..."
                ) : (
                  <>
                    <Target className="h-4 w-4 mr-2" />
                    Analyze for Cancer
                  </>
                )}
              </Button>
            </TabsContent>

            <TabsContent value="analysis" className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {ORGAN_SYSTEMS.map((system) => {
                  const analysis = getLatestAnalysisForOrgan(system.organ);
                  const riskLevel = getCancerRiskLevel(analysis);
                  
                  return (
                    <Card key={system.organ} className="relative">
                      <CardHeader className="pb-3">
                        <CardTitle className="flex items-center gap-2 text-lg">
                          {system.icon}
                          {system.organ}
                        </CardTitle>
                      </CardHeader>
                      <CardContent className="space-y-3">
                        <div className="flex items-center justify-between">
                          <span className="text-sm font-medium">Cancer Risk:</span>
                          <Badge variant={
                            riskLevel === 'high' ? 'destructive' :
                            riskLevel === 'medium' ? 'secondary' : 'outline'
                          }>
                            {riskLevel === 'unknown' ? 'No Analysis' : riskLevel.toUpperCase()}
                          </Badge>
                        </div>
                        
                        {analysis && (
                          <div className="space-y-2">
                            <div className="flex items-center justify-between text-sm">
                              <span>Confidence:</span>
                              <span>{Math.round(analysis.confidence_score || 0)}%</span>
                            </div>
                            <Progress value={analysis.confidence_score || 0} className="h-2" />
                          </div>
                        )}

                        <div className="text-xs text-muted-foreground">
                          <div className="font-medium mb-1">Common Cancer Types:</div>
                          <div className="flex flex-wrap gap-1">
                            {system.cancerTypes.slice(0, 2).map((type) => (
                              <Badge key={type} variant="outline" className="text-xs">
                                {type}
                              </Badge>
                            ))}
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  );
                })}
              </div>
            </TabsContent>

            <TabsContent value="results" className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
                <Card>
                  <CardContent className="pt-6">
                    <div className="flex items-center gap-2">
                      <Eye className="h-5 w-5 text-blue-500" />
                      <div>
                        <div className="text-2xl font-bold">{analyses.length}</div>
                        <div className="text-sm text-muted-foreground">Total Scans</div>
                      </div>
                    </div>
                  </CardContent>
                </Card>

                <Card>
                  <CardContent className="pt-6">
                    <div className="flex items-center gap-2">
                      <AlertTriangle className="h-5 w-5 text-yellow-500" />
                      <div>
                        <div className="text-2xl font-bold">
                          {analyses.filter(a => (a.cancer_types_detected?.length || 0) > 0).length}
                        </div>
                        <div className="text-sm text-muted-foreground">Findings Detected</div>
                      </div>
                    </div>
                  </CardContent>
                </Card>

                <Card>
                  <CardContent className="pt-6">
                    <div className="flex items-center gap-2">
                      <Activity className="h-5 w-5 text-green-500" />
                      <div>
                        <div className="text-2xl font-bold">
                          {analyses.filter(a => a.pytorch_enhanced).length}
                        </div>
                        <div className="text-sm text-muted-foreground">AI Enhanced</div>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </div>

              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <BarChart3 className="h-5 w-5" />
                    Recent Cancer Analyses
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    {analyses.slice(0, 5).map((analysis) => (
                      <div key={analysis.id} className="flex items-center justify-between p-3 border rounded-lg">
                        <div className="flex items-center gap-3">
                          <div className="w-12 h-12 bg-muted rounded-lg flex items-center justify-center">
                            <Scan className="h-5 w-5" />
                          </div>
                          <div>
                            <div className="font-medium">{analysis.organ_system}</div>
                            <div className="text-sm text-muted-foreground">
                              {analysis.image_type?.toUpperCase()} • {analysis.ai_model}
                            </div>
                          </div>
                        </div>
                        <div className="text-right">
                          <div className="flex items-center gap-2">
                            {(analysis.cancer_types_detected?.length || 0) > 0 ? (
                              <AlertTriangle className="h-4 w-4 text-yellow-500" />
                            ) : (
                              <CheckCircle className="h-4 w-4 text-green-500" />
                            )}
                            <span className="font-medium">
                              {Math.round(analysis.confidence_score || 0)}%
                            </span>
                          </div>
                          <div className="text-xs text-muted-foreground">
                            {analysis.pytorch_enhanced && "AI Enhanced"}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            </TabsContent>
          </Tabs>
        </CardContent>
      </Card>
    </div>
  );
};

export default CancerImagingAnalysis;