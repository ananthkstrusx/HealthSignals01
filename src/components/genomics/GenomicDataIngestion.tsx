import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { 
  Upload, FileText, Database, Activity, CheckCircle, 
  AlertCircle, Clock, Dna, Microscope, Heart, Brain
} from 'lucide-react';

const GenomicDataIngestion: React.FC = () => {
  const [uploadProgress, setUploadProgress] = useState(0);
  const [processingStage, setProcessingStage] = useState('idle');

  const dataTypes = [
    { 
      type: 'WGS', 
      name: 'Whole Genome Sequencing',
      formats: ['VCF', 'BAM', 'FASTQ'],
      icon: Dna,
      description: 'Complete genome sequencing data'
    },
    { 
      type: 'WES', 
      name: 'Whole Exome Sequencing',
      formats: ['VCF', 'BAM'],
      icon: Microscope,
      description: 'Protein-coding regions'
    },
    { 
      type: 'SNP', 
      name: 'SNP Arrays',
      formats: ['PLINK', 'VCF'],
      icon: Activity,
      description: 'Genotyping array data'
    },
    { 
      type: 'Clinical', 
      name: 'Clinical Data',
      formats: ['JSON', 'HL7', 'CSV'],
      icon: Heart,
      description: 'EHR and lab results'
    },
    { 
      type: 'Environmental', 
      name: 'Environmental Data',
      formats: ['JSON', 'CSV'],
      icon: Brain,
      description: 'Exposure and lifestyle data'
    }
  ];

  const processingStages = [
    { stage: 'upload', name: 'Data Upload', status: 'completed' },
    { stage: 'validate', name: 'Quality Control', status: 'in-progress' },
    { stage: 'normalize', name: 'Normalization', status: 'pending' },
    { stage: 'annotate', name: 'Variant Annotation', status: 'pending' },
    { stage: 'analyze', name: 'Risk Analysis', status: 'pending' }
  ];

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'completed': return <CheckCircle className="h-4 w-4 text-green-600 dark:text-green-400" />;
      case 'in-progress': return <Clock className="h-4 w-4 text-yellow-600 dark:text-yellow-400" />;
      default: return <AlertCircle className="h-4 w-4 text-muted-foreground" />;
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'completed': return 'text-green-600 dark:text-green-400';
      case 'in-progress': return 'text-yellow-600 dark:text-yellow-400';
      default: return 'text-muted-foreground';
    }
  };

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Upload className="h-5 w-5" />
            Genomic Data Ingestion Pipeline
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground mb-4">
            Upload and process genomic, clinical, environmental, and lifestyle data for comprehensive analysis.
          </p>
          
          <Tabs defaultValue="upload" className="w-full">
            <div className="relative w-full overflow-hidden">
              <div className="overflow-x-auto scrollbar-hide">
                <TabsList className="inline-flex md:grid md:grid-cols-4 gap-1 h-auto p-1 w-full md:w-auto min-w-full">
                  <TabsTrigger value="upload" className="px-3 py-2.5 text-xs sm:text-sm whitespace-nowrap flex-shrink-0">Data Upload</TabsTrigger>
                  <TabsTrigger value="formats" className="px-3 py-2.5 text-xs sm:text-sm whitespace-nowrap flex-shrink-0">Formats</TabsTrigger>
                  <TabsTrigger value="pipeline" className="px-3 py-2.5 text-xs sm:text-sm whitespace-nowrap flex-shrink-0">Pipeline</TabsTrigger>
                  <TabsTrigger value="status" className="px-3 py-2.5 text-xs sm:text-sm whitespace-nowrap flex-shrink-0">Monitor</TabsTrigger>
                </TabsList>
              </div>
            </div>
            
            <TabsContent value="upload" className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-4">
                  <div>
                    <Label htmlFor="dataset-name">Dataset Name</Label>
                    <Input id="dataset-name" placeholder="Patient_001_WGS" />
                  </div>
                  
                  <div>
                    <Label htmlFor="data-type">Data Type</Label>
                    <select className="w-full px-3 py-2 border rounded-md">
                      <option value="">Select data type</option>
                      <option value="wgs">Whole Genome Sequencing</option>
                      <option value="wes">Whole Exome Sequencing</option>
                      <option value="snp">SNP Array</option>
                      <option value="clinical">Clinical Data</option>
                      <option value="environmental">Environmental Data</option>
                    </select>
                  </div>
                  
                  <div>
                    <Label htmlFor="description">Description</Label>
                    <Textarea 
                      id="description" 
                      placeholder="Additional metadata and notes about the dataset"
                      rows={3}
                    />
                  </div>
                </div>
                
                <div className="space-y-4">
                  <div className="border-2 border-dashed border-border rounded-lg p-6 text-center">
                    <Upload className="mx-auto h-12 w-12 text-muted-foreground" />
                    <div className="mt-4">
                      <Button variant="outline">
                        Choose Files
                      </Button>
                      <p className="mt-2 text-sm text-muted-foreground">
                        or drag and drop files here
                      </p>
                    </div>
                  </div>
                  
                  {uploadProgress > 0 && (
                    <div className="space-y-2">
                      <div className="flex justify-between text-sm">
                        <span>Uploading...</span>
                        <span>{uploadProgress}%</span>
                      </div>
                      <Progress value={uploadProgress} />
                    </div>
                  )}
                </div>
              </div>
              
              <div className="flex gap-3">
                <Button>Start Upload</Button>
                <Button variant="outline">Validate Format</Button>
                <Button variant="outline">Preview Data</Button>
              </div>
            </TabsContent>
            
            <TabsContent value="formats" className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {dataTypes.map((dataType) => {
                  const IconComponent = dataType.icon;
                  return (
                    <Card key={dataType.type} className="border-2">
                      <CardContent className="p-4">
                        <div className="flex items-center gap-3 mb-3">
                <IconComponent className="h-6 w-6 text-primary" />
                          <div>
                            <h4 className="font-medium">{dataType.name}</h4>
                            <p className="text-xs text-muted-foreground">{dataType.description}</p>
                          </div>
                        </div>
                        
                        <div className="space-y-2">
                          <p className="text-sm font-medium">Supported Formats:</p>
                          <div className="flex flex-wrap gap-1">
                            {dataType.formats.map((format) => (
                              <Badge key={format} variant="outline" className="text-xs">
                                {format}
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
            
            <TabsContent value="pipeline" className="space-y-4">
              <div className="space-y-4">
                {processingStages.map((stage, index) => (
                  <div key={stage.stage} className="flex items-center gap-4 p-4 border rounded-lg">
                    <div className="flex items-center justify-center w-8 h-8 rounded-full bg-muted">
                      <span className="text-sm font-medium">{index + 1}</span>
                    </div>
                    
                    <div className="flex-1">
                      <div className="flex items-center gap-2">
                        {getStatusIcon(stage.status)}
                        <h4 className={`font-medium ${getStatusColor(stage.status)}`}>
                          {stage.name}
                        </h4>
                      </div>
                    </div>
                    
                    <Badge 
                      variant={stage.status === 'completed' ? 'default' : 'outline'}
                      className={stage.status === 'in-progress' ? 'bg-yellow-500/10 text-yellow-600 dark:text-yellow-400' : ''}
                    >
                      {stage.status.replace('-', ' ')}
                    </Badge>
                  </div>
                ))}
              </div>
            </TabsContent>
            
            <TabsContent value="status" className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <Card>
                  <CardHeader>
                    <CardTitle className="text-lg">Processing Statistics</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    <div className="flex justify-between">
                      <span className="text-sm">Files Processed Today</span>
                      <span className="font-medium">247</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-sm">Queue Length</span>
                      <span className="font-medium">12</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-sm">Average Processing Time</span>
                      <span className="font-medium">23 min</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-sm">Success Rate</span>
                      <span className="font-medium text-green-600 dark:text-green-400">98.7%</span>
                    </div>
                  </CardContent>
                </Card>
                
                <Card>
                  <CardHeader>
                    <CardTitle className="text-lg">Recent Activity</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    <div className="text-sm space-y-2">
                      <div className="flex items-center gap-2">
                        <CheckCircle className="h-4 w-4 text-green-600 dark:text-green-400" />
                        <span>Patient_123_WGS.vcf completed</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <Clock className="h-4 w-4 text-yellow-600 dark:text-yellow-400" />
                        <span>Clinical_data_batch_5.json processing</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <CheckCircle className="h-4 w-4 text-green-600 dark:text-green-400" />
                        <span>Environmental_cohort_A.csv completed</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <AlertCircle className="h-4 w-4 text-destructive" />
                        <span>Sample_099_WES.bam failed validation</span>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </div>
            </TabsContent>
          </Tabs>
        </CardContent>
      </Card>
    </div>
  );
};

export { GenomicDataIngestion };