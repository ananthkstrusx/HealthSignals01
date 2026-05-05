import React, { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/contexts/AuthContext";
import { 
  Microscope, 
  Camera, 
  FileText, 
  Clock, 
  CheckCircle,
  AlertTriangle,
  Upload,
  QrCode,
  Stethoscope,
  Shield,
  Download,
  Eye,
  Database,
  Users
} from "lucide-react";
import { useCancerImaging } from "@/hooks/useCancerImaging";
import { Checkbox } from "@/components/ui/checkbox";
import { useRestrictedFeatureAccess } from "@/hooks/useRestrictedFeatureAccess";

interface SpecimenImage {
  file?: File;
  url?: string;
  preview?: string;
  type?: string;
  analyzing?: boolean;
}

const CancerPathologyWorkflow: React.FC = () => {
  const { user } = useAuth();
  const { toast } = useToast();
  const { handleImageUpload, handleCancerImageAnalysis, uploading, analyzing } = useCancerImaging();
  const [activeWorkflow, setActiveWorkflow] = useState<string>('reception');
  const [uploadedImages, setUploadedImages] = useState<SpecimenImage[]>([]);
  const [processingImages, setProcessingImages] = useState(false);
  const [specimenData, setSpecimenData] = useState({
    patientId: "CAP-2024-001234",
    specimenType: "Biopsy - Core needle",
    collectionDate: "2024-01-15",
    referringPhysician: "Dr. Sarah Johnson",
    clinicalHistory: "45-year-old female with palpable mass in left breast. Family history of breast cancer. Requesting histopathologic evaluation for malignancy.",
    grossDescription: "Received three core needle biopsies labeled 'left breast mass'. Each core measures 1.5-2.0 cm in length and 0.2 cm in diameter. Cores are firm and tan-white in color. Entirely submitted in cassette A1.",
    processing: {
      dehydration: true,
      paraffinInfiltration: true,
      embedding: true,
      sectioning: false
    },
    staining: {
      heStaining: true,
      specialStains: ["PAS", "Trichrome"],
      ihcStaining: false
    },
    microscopic: {
      pathologistId: "Dr. Michael Chen, MD",
      findings: "Sections show invasive ductal carcinoma, Grade 2 (tubule formation 3, nuclear pleomorphism 2, mitotic activity 2). Tumor shows moderate nuclear pleomorphism with occasional mitotic figures. No lymphovascular invasion identified.",
      diagnosis: "Invasive ductal carcinoma, Grade 2 (Nottingham Combined Histologic Grade)",
      staging: "pT1c (tumor size 1.8 cm)",
      grading: "Grade 2 (Score 7/9)"
    }
  });

  // SECURITY FIX: Use role-based authorization instead of hardcoded emails
  const { hasRestrictedAccess, loading: authLoading } = useRestrictedFeatureAccess();

  if (authLoading) {
    return (
      <div className="flex items-center justify-center p-8">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
      </div>
    );
  }

  if (!hasRestrictedAccess) {
    return (
      <Card className="border-destructive/20">
        <CardHeader>
          <CardTitle className="text-destructive flex items-center gap-2">
            <Shield className="h-5 w-5" />
            Access Restricted
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-muted-foreground">
            Cancer Pathology Workflow access is restricted to authorized lab personnel, pathologists, and admin roles.
          </p>
          <p className="text-xs text-muted-foreground mt-2">
            Organization must be Government, NGO Non-Profit, or Healthcare industry.
          </p>
        </CardContent>
      </Card>
    );
  }

  const workflowSteps = [
    { id: 'reception', name: 'Specimen Reception', icon: QrCode, status: 'completed' },
    { id: 'processing', name: 'Specimen Processing', icon: Camera, status: 'completed' },
    { id: 'tissue', name: 'Tissue Processing', icon: Database, status: 'completed' },
    { id: 'staining', name: 'Staining Procedures', icon: Eye, status: 'completed' },
    { id: 'microscopic', name: 'Microscopic Examination', icon: Microscope, status: 'in_progress' },
    { id: 'reporting', name: 'Result Reporting', icon: FileText, status: 'pending' },
    { id: 'storage', name: 'Storage & Tracking', icon: Shield, status: 'pending' }
  ];

  const specimenTypes = [
    'Biopsy - Core needle',
    'Biopsy - Fine needle aspiration',
    'Biopsy - Surgical',
    'Resection specimen',
    'Cytology specimen',
    'Frozen section',
    'Bone marrow',
    'Lymph node'
  ];

  const specialStains = [
    'PAS', 'Trichrome', 'Reticulin', 'Congo Red', 'Prussian Blue',
    'Alcian Blue', 'Oil Red O', 'PTAH', 'Verhoeff', 'Fontana'
  ];

  const turnaroundTimes = {
    routine: '5-7 working days',
    urgent: '3 working days',
    frozen: '30 minutes',
    ihc: '+2-3 working days'
  };

  const handleSaveSpecimen = () => {
    toast({
      title: "Specimen Saved",
      description: "Specimen data has been saved to LIS system.",
    });
  };

  const handleGenerateReport = () => {
    toast({
      title: "Report Generated",
      description: "Pathology report has been generated and sent for review.",
    });
  };

  const handleSpecimenImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files) return;

    setProcessingImages(true);
    const newImages: SpecimenImage[] = [];

    for (let i = 0; i < files.length; i++) {
      const file = files[i];
      
      // Create preview
      const reader = new FileReader();
      reader.onloadend = () => {
        newImages.push({
          file,
          preview: reader.result as string,
          type: 'Gross', // Default type
          analyzing: false
        });
        
        if (newImages.length === files.length) {
          setUploadedImages(prev => [...prev, ...newImages]);
          setProcessingImages(false);
          toast({
            title: "Images Added",
            description: `${files.length} specimen image(s) added successfully.`
          });
        }
      };
      reader.readAsDataURL(file);
    }
  };

  const analyzeSpecimenImage = async (image: SpecimenImage) => {
    if (!image.file) return;

    // Update the analyzing state for this specific image
    setUploadedImages(prev => 
      prev.map(img => 
        img === image ? { ...img, analyzing: true } : img
      )
    );

    try {
      // Upload image first
      const imageUrl = await handleImageUpload(image.file);
      if (!imageUrl) {
        throw new Error('Failed to upload image');
      }

      // Analyze the image for cancer
      const analysis = await handleCancerImageAnalysis(
        imageUrl,
        'digital-pathology',
        'Pathological',
        'DeepOncology-v4.2'
      );

      if (analysis) {
        // Update the image with the URL and analysis result
        setUploadedImages(prev => 
          prev.map(img => 
            img === image ? { ...img, url: imageUrl, analyzing: false } : img
          )
        );

        toast({
          title: "Analysis Complete",
          description: "Specimen image has been analyzed for cancer markers."
        });
      }
    } catch (error) {
      toast({
        title: "Analysis Failed",
        description: "Unable to analyze specimen image.",
        variant: "destructive"
      });
    } finally {
      // Ensure analyzing state is reset
      setUploadedImages(prev => 
        prev.map(img => 
          img === image ? { ...img, analyzing: false } : img
        )
      );
    }
  };

  const removeSpecimenImage = (index: number) => {
    setUploadedImages(prev => prev.filter((_, i) => i !== index));
    toast({
      title: "Image Removed",
      description: "Specimen image has been removed."
    });
  };

  const handleSpecimenAction = (action: string) => {
    switch (action) {
      case 'gross-photos':
        toast({
          title: "Gross Photos",
          description: "Capture gross examination photos using the integrated camera system."
        });
        break;
      case 'sectioning-log':
        toast({
          title: "Sectioning Log",
          description: "Digital sectioning log has been opened for documentation."
        });
        break;
      case 'cassette-labels':
        toast({
          title: "Cassette Labels",
          description: "Barcode labels for tissue cassettes are being generated."
        });
        break;
      default:
        break;
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-center justify-between">
        <div>
          <h2 className="text-xl font-semibold">Cancer Pathology Workflow</h2>
          <p className="text-muted-foreground text-sm">
            End-to-end cancer pathology processing with digital integration and quality control
          </p>
        </div>
        <div className="flex gap-2">
          <Badge variant="outline" className="text-xs">ISO 15189</Badge>
          <Badge variant="outline" className="text-xs">CAP Accredited</Badge>
        </div>
      </div>

      {/* Workflow Progress */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Clock className="h-5 w-5" />
            Workflow Progress
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-7 gap-4">
            {workflowSteps.map((step, index) => {
              const IconComponent = step.icon;
              return (
                <div key={step.id} className="flex flex-col items-center space-y-2">
                  <div 
                    className={`w-12 h-12 rounded-full border-2 flex items-center justify-center ${
                      step.status === 'completed' ? 'bg-green-500 border-green-500 text-white' :
                      step.status === 'in_progress' ? 'bg-blue-500 border-blue-500 text-white' :
                      'bg-muted border-muted-foreground/20'
                    }`}
                  >
                    <IconComponent className="h-5 w-5" />
                  </div>
                  <div className="text-center">
                    <p className="text-xs font-medium">{step.name}</p>
                    <Badge 
                      variant={
                        step.status === 'completed' ? 'default' :
                        step.status === 'in_progress' ? 'secondary' : 'outline'
                      }
                      className="text-xs mt-1"
                    >
                      {step.status.replace('_', ' ')}
                    </Badge>
                  </div>
                </div>
              );
            })}
          </div>
        </CardContent>
      </Card>

      <Tabs value={activeWorkflow} onValueChange={setActiveWorkflow} className="w-full">
        <TabsList className="!grid grid-cols-4 lg:grid-cols-7 w-full gap-1 text-xs h-auto p-1 !overflow-x-visible !overflow-y-visible">
          <TabsTrigger value="reception" className="flex flex-col items-center justify-center gap-1 p-2 text-xs min-h-[3rem] h-auto w-full !min-w-0">
            <span className="text-[10px] lg:text-xs leading-tight text-center truncate">Reception</span>
          </TabsTrigger>
          <TabsTrigger value="processing" className="flex flex-col items-center justify-center gap-1 p-2 text-xs min-h-[3rem] h-auto w-full !min-w-0">
            <span className="text-[10px] lg:text-xs leading-tight text-center truncate">Processing</span>
          </TabsTrigger>
          <TabsTrigger value="tissue" className="flex flex-col items-center justify-center gap-1 p-2 text-xs min-h-[3rem] h-auto w-full !min-w-0">
            <span className="text-[10px] lg:text-xs leading-tight text-center truncate">Tissue</span>
          </TabsTrigger>
          <TabsTrigger value="staining" className="flex flex-col items-center justify-center gap-1 p-2 text-xs min-h-[3rem] h-auto w-full !min-w-0">
            <span className="text-[10px] lg:text-xs leading-tight text-center truncate">Staining</span>
          </TabsTrigger>
          <TabsTrigger value="microscopic" className="flex flex-col items-center justify-center gap-1 p-2 text-xs min-h-[3rem] h-auto w-full !min-w-0">
            <span className="text-[10px] lg:text-xs leading-tight text-center truncate">Microscopic</span>
          </TabsTrigger>
          <TabsTrigger value="reporting" className="flex flex-col items-center justify-center gap-1 p-2 text-xs min-h-[3rem] h-auto w-full !min-w-0">
            <span className="text-[10px] lg:text-xs leading-tight text-center truncate">Reporting</span>
          </TabsTrigger>
          <TabsTrigger value="qc" className="flex flex-col items-center justify-center gap-1 p-2 text-xs min-h-[3rem] h-auto w-full !min-w-0">
            <span className="text-[10px] lg:text-xs leading-tight text-center truncate">Quality Control</span>
          </TabsTrigger>
        </TabsList>

        <TabsContent value="reception" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <QrCode className="h-5 w-5" />
                Specimen Reception & Registration
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="patientId">Patient ID / Accession Number</Label>
                  <div className="flex gap-2">
                    <Input
                      id="patientId"
                      value={specimenData.patientId}
                      onChange={(e) => setSpecimenData(prev => ({ ...prev, patientId: e.target.value }))}
                      placeholder="Enter patient ID"
                    />
                    <Button variant="outline" size="icon">
                      <QrCode className="h-4 w-4" />
                    </Button>
                  </div>
                </div>

                <div className="space-y-2">
                  <Label>Specimen Type</Label>
                  <Select 
                    value={specimenData.specimenType} 
                    onValueChange={(value) => setSpecimenData(prev => ({ ...prev, specimenType: value }))}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select specimen type" />
                    </SelectTrigger>
                    <SelectContent>
                      {specimenTypes.map((type) => (
                        <SelectItem key={type} value={type}>{type}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="collectionDate">Collection Date</Label>
                  <Input
                    id="collectionDate"
                    type="date"
                    value={specimenData.collectionDate}
                    onChange={(e) => setSpecimenData(prev => ({ ...prev, collectionDate: e.target.value }))}
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="referringPhysician">Referring Physician</Label>
                  <Input
                    id="referringPhysician"
                    value={specimenData.referringPhysician}
                    onChange={(e) => setSpecimenData(prev => ({ ...prev, referringPhysician: e.target.value }))}
                    placeholder="Dr. Name"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="clinicalHistory">Clinical History</Label>
                <Textarea
                  id="clinicalHistory"
                  value={specimenData.clinicalHistory}
                  onChange={(e) => setSpecimenData(prev => ({ ...prev, clinicalHistory: e.target.value }))}
                  placeholder="Enter relevant clinical history and indication for biopsy"
                  rows={3}
                />
              </div>

              <div className="flex items-center gap-4">
                <Button onClick={handleSaveSpecimen} className="flex items-center gap-2">
                  <Database className="h-4 w-4" />
                  Register in LIS
                </Button>
                <Button variant="outline" className="flex items-center gap-2">
                  <Camera className="h-4 w-4" />
                  Pre-examination Photo
                </Button>
                <Button variant="outline" className="flex items-center gap-2">
                  <QrCode className="h-4 w-4" />
                  Generate Barcode
                </Button>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="processing" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Camera className="h-5 w-5" />
                Specimen Processing & Gross Examination
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="grossDescription">Gross Description</Label>
                <Textarea
                  id="grossDescription"
                  value={specimenData.grossDescription}
                  onChange={(e) => setSpecimenData(prev => ({ ...prev, grossDescription: e.target.value }))}
                  placeholder="Describe specimen dimensions, appearance, consistency, and sectioning approach"
                  rows={4}
                />
              </div>

              {/* Image Upload Section */}
              <div className="space-y-4">
                <Label>Specimen Images</Label>
                <div className="border-2 border-dashed border-muted-foreground/25 rounded-lg p-6">
                  <div className="text-center space-y-4">
                    <div className="mx-auto w-12 h-12 bg-muted rounded-lg flex items-center justify-center">
                      <Upload className="h-6 w-6 text-muted-foreground" />
                    </div>
                    <div>
                      <p className="text-sm font-medium">Upload specimen images</p>
                      <p className="text-xs text-muted-foreground">
                        Drag and drop or click to select gross photos, microscopic images, or sectioning photos
                      </p>
                    </div>
                    <input
                      type="file"
                      multiple
                      accept="image/jpeg,image/jpg,image/png,image/bmp,image/tiff"
                      onChange={handleSpecimenImageUpload}
                      className="hidden"
                      id="specimen-image-upload"
                    />
                    <Button 
                      variant="outline" 
                      onClick={() => document.getElementById('specimen-image-upload')?.click()}
                      disabled={processingImages}
                    >
                      {processingImages ? (
                        <>
                          <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-primary mr-2" />
                          Processing...
                        </>
                      ) : (
                        <>
                          <Upload className="h-4 w-4 mr-2" />
                          Select Images
                        </>
                      )}
                    </Button>
                  </div>
                </div>

                {/* Image Preview Grid */}
                {uploadedImages.length > 0 && (
                  <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
                    {uploadedImages.map((image, index) => (
                      <div key={index} className="relative group">
                        <div className="aspect-square bg-muted rounded-lg overflow-hidden border">
                          <img 
                            src={image.preview || image.url} 
                            alt={`Specimen ${index + 1}`}
                            className="w-full h-full object-cover"
                          />
                        </div>
                        <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity rounded-lg flex items-center justify-center">
                          <div className="flex gap-2">
                            <Button 
                              size="sm" 
                              variant="secondary"
                              onClick={() => analyzeSpecimenImage(image)}
                              disabled={image.analyzing}
                            >
                              {image.analyzing ? (
                                <div className="animate-spin rounded-full h-3 w-3 border-b-2 border-primary" />
                              ) : (
                                <Eye className="h-3 w-3" />
                              )}
                            </Button>
                            <Button 
                              size="sm" 
                              variant="destructive"
                              onClick={() => removeSpecimenImage(index)}
                            >
                              <AlertTriangle className="h-3 w-3" />
                            </Button>
                          </div>
                        </div>
                        <div className="absolute bottom-2 left-2 right-2">
                          <Badge variant="secondary" className="text-xs w-full justify-center">
                            {image.type || 'Gross'}
                          </Badge>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <Button 
                  variant="outline" 
                  className="h-20 flex flex-col items-center gap-2"
                  onClick={() => handleSpecimenAction('gross-photos')}
                >
                  <Camera className="h-5 w-5" />
                  <span className="text-xs">Gross Photos</span>
                </Button>
                <Button 
                  variant="outline" 
                  className="h-20 flex flex-col items-center gap-2"
                  onClick={() => document.getElementById('specimen-image-upload')?.click()}
                >
                  <Upload className="h-5 w-5" />
                  <span className="text-xs">Upload Images</span>
                </Button>
                <Button 
                  variant="outline" 
                  className="h-20 flex flex-col items-center gap-2"
                  onClick={() => handleSpecimenAction('sectioning-log')}
                >
                  <Database className="h-5 w-5" />
                  <span className="text-xs">Sectioning Log</span>
                </Button>
                <Button 
                  variant="outline" 
                  className="h-20 flex flex-col items-center gap-2"
                  onClick={() => handleSpecimenAction('cassette-labels')}
                >
                  <QrCode className="h-5 w-5" />
                  <span className="text-xs">Cassette Labels</span>
                </Button>
              </div>

              <Card className="bg-muted/30">
                <CardHeader className="pb-3">
                  <CardTitle className="text-sm">Processing Checklist</CardTitle>
                </CardHeader>
                <CardContent className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-sm">Specimen received and verified</span>
                    <CheckCircle className="h-4 w-4 text-green-500" />
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-sm">Gross examination completed</span>
                    <CheckCircle className="h-4 w-4 text-green-500" />
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-sm">Targeted sections obtained</span>
                    <div className="w-4 h-4 rounded-full border-2 border-muted-foreground/30" />
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-sm">Tissue placed in cassettes</span>
                    <div className="w-4 h-4 rounded-full border-2 border-muted-foreground/30" />
                  </div>
                </CardContent>
              </Card>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="tissue" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Database className="h-5 w-5" />
                Tissue Processing
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-4">
                  <h4 className="font-medium">Processing Steps</h4>
                  <div className="space-y-3">
                    <div className="flex items-center justify-between p-3 border rounded-lg">
                      <div>
                        <p className="font-medium text-sm">Dehydration</p>
                        <p className="text-xs text-muted-foreground">Alcohol series: 70%, 95%, 100%</p>
                      </div>
                      <Checkbox 
                        checked={specimenData.processing.dehydration}
                        onCheckedChange={(v) => setSpecimenData(prev => ({
                          ...prev,
                          processing: { ...prev.processing, dehydration: Boolean(v) }
                        }))}
                        aria-label="Dehydration completed"
                      />
                    </div>
                    <div className="flex items-center justify-between p-3 border rounded-lg">
                      <div>
                        <p className="font-medium text-sm">Paraffin Infiltration</p>
                        <p className="text-xs text-muted-foreground">Clearing and wax infiltration</p>
                      </div>
                      <Checkbox 
                        checked={specimenData.processing.paraffinInfiltration}
                        onCheckedChange={(v) => setSpecimenData(prev => ({
                          ...prev,
                          processing: { ...prev.processing, paraffinInfiltration: Boolean(v) }
                        }))}
                        aria-label="Paraffin infiltration completed"
                      />
                    </div>
                    <div className="flex items-center justify-between p-3 border rounded-lg">
                      <div>
                        <p className="font-medium text-sm">Embedding</p>
                        <p className="text-xs text-muted-foreground">Paraffin block preparation</p>
                      </div>
                      <Checkbox 
                        checked={specimenData.processing.embedding}
                        onCheckedChange={(v) => setSpecimenData(prev => ({
                          ...prev,
                          processing: { ...prev.processing, embedding: Boolean(v) }
                        }))}
                        aria-label="Embedding completed"
                      />
                    </div>
                    <div className="flex items-center justify-between p-3 border rounded-lg">
                      <div>
                        <p className="font-medium text-sm">Sectioning</p>
                        <p className="text-xs text-muted-foreground">Microtomy: 3-5 μm sections</p>
                      </div>
                      <Checkbox 
                        checked={specimenData.processing.sectioning}
                        onCheckedChange={(v) => setSpecimenData(prev => ({
                          ...prev,
                          processing: { ...prev.processing, sectioning: Boolean(v) }
                        }))}
                        aria-label="Sectioning completed"
                      />
                    </div>
                  </div>
                </div>

                <div className="space-y-4">
                  <h4 className="font-medium">Processing Parameters</h4>
                  <div className="space-y-3">
                    <div className="p-3 bg-muted/30 rounded-lg">
                      <div className="flex justify-between text-sm">
                        <span>Processing Time</span>
                        <span className="font-medium">8-12 hours</span>
                      </div>
                    </div>
                    <div className="p-3 bg-muted/30 rounded-lg">
                      <div className="flex justify-between text-sm">
                        <span>Section Thickness</span>
                        <span className="font-medium">4 μm</span>
                      </div>
                    </div>
                    <div className="p-3 bg-muted/30 rounded-lg">
                      <div className="flex justify-between text-sm">
                        <span>Sections per Level</span>
                        <span className="font-medium">3-5</span>
                      </div>
                    </div>
                    <div className="p-3 bg-muted/30 rounded-lg">
                      <div className="flex justify-between text-sm">
                        <span>Quality Score</span>
                        <span className="font-medium text-green-600">Excellent</span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              <div className="flex justify-between">
                <Button variant="outline" onClick={() => setActiveWorkflow('processing')}>
                  Previous Step
                </Button>
                <Button onClick={() => setActiveWorkflow('staining')}>
                  Proceed to Staining
                </Button>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="staining" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Eye className="h-5 w-5" />
                Staining Procedures
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <Card className="border">
                  <CardHeader className="pb-3">
                    <CardTitle className="text-sm">H&E Staining</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-sm">Status</span>
                      <Badge variant="default">Completed</Badge>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-sm">Quality</span>
                      <span className="text-sm font-medium text-green-600">Excellent</span>
                    </div>
                    <Button size="sm" variant="outline" className="w-full">
                      View Images
                    </Button>
                  </CardContent>
                </Card>

                <Card className="border">
                  <CardHeader className="pb-3">
                    <CardTitle className="text-sm">Special Stains</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-2">
                    <Select>
                      <SelectTrigger className="h-8">
                        <SelectValue placeholder="Select stain" />
                      </SelectTrigger>
                      <SelectContent>
                        {specialStains.map((stain) => (
                          <SelectItem key={stain} value={stain}>{stain}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <Button size="sm" className="w-full">
                      Request Stain
                    </Button>
                  </CardContent>
                </Card>

                <Card className="border">
                  <CardHeader className="pb-3">
                    <CardTitle className="text-sm">IHC Staining</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-sm">Status</span>
                      <Badge variant="secondary">Pending</Badge>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-sm">TAT</span>
                      <span className="text-sm">{turnaroundTimes.ihc}</span>
                    </div>
                    <Button size="sm" variant="outline" className="w-full">
                      Schedule IHC
                    </Button>
                  </CardContent>
                </Card>
              </div>

              <Card className="bg-amber-50 dark:bg-amber-950/20 border-amber-200">
                <CardHeader className="pb-3">
                  <CardTitle className="text-sm flex items-center gap-2">
                    <Clock className="h-4 w-4" />
                    Turnaround Times
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                    <div>
                      <span className="text-muted-foreground">Routine:</span>
                      <div className="font-medium">{turnaroundTimes.routine}</div>
                    </div>
                    <div>
                      <span className="text-muted-foreground">Urgent:</span>
                      <div className="font-medium">{turnaroundTimes.urgent}</div>
                    </div>
                    <div>
                      <span className="text-muted-foreground">Frozen:</span>
                      <div className="font-medium">{turnaroundTimes.frozen}</div>
                    </div>
                    <div>
                      <span className="text-muted-foreground">IHC:</span>
                      <div className="font-medium">{turnaroundTimes.ihc}</div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="microscopic" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Microscope className="h-5 w-5" />
                Microscopic Examination
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Pathologist</Label>
                  <Select 
                    value={specimenData.microscopic.pathologistId} 
                    onValueChange={(value) => setSpecimenData(prev => ({ 
                      ...prev, 
                      microscopic: { ...prev.microscopic, pathologistId: value }
                    }))}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select pathologist" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="dr_smith">Dr. Sarah Smith, MD</SelectItem>
                      <SelectItem value="dr_jones">Dr. Michael Jones, MD</SelectItem>
                      <SelectItem value="dr_patel">Dr. Priya Patel, MD</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label>Examination Date</Label>
                  <Input type="date" />
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="findings">Microscopic Findings</Label>
                <Textarea
                  id="findings"
                  value={specimenData.microscopic.findings}
                  onChange={(e) => setSpecimenData(prev => ({ 
                    ...prev, 
                    microscopic: { ...prev.microscopic, findings: e.target.value }
                  }))}
                  placeholder="Describe histological features, cellular characteristics, and architectural patterns"
                  rows={4}
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="diagnosis">Diagnosis</Label>
                  <Textarea
                    id="diagnosis"
                    value={specimenData.microscopic.diagnosis}
                    onChange={(e) => setSpecimenData(prev => ({ 
                      ...prev, 
                      microscopic: { ...prev.microscopic, diagnosis: e.target.value }
                    }))}
                    placeholder="Primary diagnosis"
                    rows={3}
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="staging">Cancer Staging</Label>
                  <Textarea
                    id="staging"
                    value={specimenData.microscopic.staging}
                    onChange={(e) => setSpecimenData(prev => ({ 
                      ...prev, 
                      microscopic: { ...prev.microscopic, staging: e.target.value }
                    }))}
                    placeholder="TNM staging if applicable"
                    rows={3}
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="grading">Histologic Grade</Label>
                  <Textarea
                    id="grading"
                    value={specimenData.microscopic.grading}
                    onChange={(e) => setSpecimenData(prev => ({ 
                      ...prev, 
                      microscopic: { ...prev.microscopic, grading: e.target.value }
                    }))}
                    placeholder="Grade (1-3 or G1-G3)"
                    rows={3}
                  />
                </div>
              </div>

              <div className="flex items-center gap-4">
                <Button className="flex items-center gap-2">
                  <Camera className="h-4 w-4" />
                  Capture Microscopic Images
                </Button>
                <Button variant="outline" className="flex items-center gap-2">
                  <Upload className="h-4 w-4" />
                  Digital Pathology
                </Button>
                <Button variant="outline" className="flex items-center gap-2">
                  <Users className="h-4 w-4" />
                  Consultation
                </Button>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="reporting" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <FileText className="h-5 w-5" />
                Pathology Report Generation
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="p-4 bg-muted/30 rounded-lg">
                <h4 className="font-medium mb-2">Report Preview</h4>
                <div className="text-sm space-y-2">
                  <p><strong>Patient:</strong> {specimenData.patientId || 'Not specified'}</p>
                  <p><strong>Specimen:</strong> {specimenData.specimenType || 'Not specified'}</p>
                  <p><strong>Clinical History:</strong> {specimenData.clinicalHistory || 'Not provided'}</p>
                  <p><strong>Gross Description:</strong> {specimenData.grossDescription || 'Pending'}</p>
                  <p><strong>Microscopic Findings:</strong> {specimenData.microscopic.findings || 'Pending examination'}</p>
                  <p><strong>Diagnosis:</strong> {specimenData.microscopic.diagnosis || 'Pending'}</p>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <Card className="border">
                  <CardHeader className="pb-3">
                    <CardTitle className="text-sm">Quality Verification</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-sm">Report Completeness</span>
                      <CheckCircle className="h-4 w-4 text-green-500" />
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-sm">Clinical Correlation</span>
                      <CheckCircle className="h-4 w-4 text-green-500" />
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-sm">Image Documentation</span>
                      <AlertTriangle className="h-4 w-4 text-amber-500" />
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-sm">Peer Review</span>
                      <div className="w-4 h-4 rounded-full border-2 border-muted-foreground/30" />
                    </div>
                  </CardContent>
                </Card>

                <Card className="border">
                  <CardHeader className="pb-3">
                    <CardTitle className="text-sm">Report Actions</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-2">
                    <Button size="sm" className="w-full" onClick={handleGenerateReport}>
                      Generate Final Report
                    </Button>
                    <Button size="sm" variant="outline" className="w-full">
                      <Download className="h-4 w-4 mr-2" />
                      Export PDF
                    </Button>
                    <Button size="sm" variant="outline" className="w-full">
                      <Stethoscope className="h-4 w-4 mr-2" />
                      Send to Clinician
                    </Button>
                    <Button size="sm" variant="outline" className="w-full">
                      <Database className="h-4 w-4 mr-2" />
                      Update LIS
                    </Button>
                  </CardContent>
                </Card>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="qc" className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Shield className="h-5 w-5" />
                  Internal Quality Control
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-3">
                  <div className="flex items-center justify-between p-3 bg-green-50 dark:bg-green-950/20 rounded-lg">
                    <span className="text-sm">Reagent Quality</span>
                    <Badge variant="default">Passed</Badge>
                  </div>
                  <div className="flex items-center justify-between p-3 bg-green-50 dark:bg-green-950/20 rounded-lg">
                    <span className="text-sm">Staining Quality</span>
                    <Badge variant="default">Passed</Badge>
                  </div>
                  <div className="flex items-center justify-between p-3 bg-green-50 dark:bg-green-950/20 rounded-lg">
                    <span className="text-sm">Equipment Calibration</span>
                    <Badge variant="default">Current</Badge>
                  </div>
                  <div className="flex items-center justify-between p-3 bg-amber-50 dark:bg-amber-950/20 rounded-lg">
                    <span className="text-sm">Result Verification</span>
                    <Badge variant="secondary">Pending</Badge>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Users className="h-5 w-5" />
                  External Quality Assurance
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-3">
                  <div className="flex items-center justify-between p-3 bg-blue-50 dark:bg-blue-950/20 rounded-lg">
                    <span className="text-sm">EQA Participation</span>
                    <Badge variant="default">Active</Badge>
                  </div>
                  <div className="flex items-center justify-between p-3 bg-blue-50 dark:bg-blue-950/20 rounded-lg">
                    <span className="text-sm">Slide Exchange</span>
                    <Badge variant="default">Current</Badge>
                  </div>
                  <div className="flex items-center justify-between p-3 bg-blue-50 dark:bg-blue-950/20 rounded-lg">
                    <span className="text-sm">CAP Accreditation</span>
                    <Badge variant="default">Valid</Badge>
                  </div>
                  <div className="flex items-center justify-between p-3 bg-blue-50 dark:bg-blue-950/20 rounded-lg">
                    <span className="text-sm">Annual Audit</span>
                    <Badge variant="default">Compliant</Badge>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          <Card>
            <CardHeader>
              <CardTitle>Safety & Compliance</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                <div className="text-center">
                  <div className="text-lg font-bold text-green-600">100%</div>
                  <p className="text-muted-foreground">Biosafety Compliance</p>
                </div>
                <div className="text-center">
                  <div className="text-lg font-bold text-green-600">ISO 15189</div>
                  <p className="text-muted-foreground">Standard Compliance</p>
                </div>
                <div className="text-center">
                  <div className="text-lg font-bold text-blue-600">24/7</div>
                  <p className="text-muted-foreground">Security Monitoring</p>
                </div>
                <div className="text-center">
                  <div className="text-lg font-bold text-purple-600">99.8%</div>
                  <p className="text-muted-foreground">Data Integrity</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
};

export default CancerPathologyWorkflow;