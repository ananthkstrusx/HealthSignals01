import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { 
  Microscope, Calculator, ChartLine, FileText, Shield, Brain, Heart, 
  Network, Lock, Upload, Database, Activity, AlertTriangle, Globe, 
  Bug, TreePine, Users, Target, TrendingUp, Settings
} from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { useProprietaryAccess } from '@/hooks/useProprietaryAccess';
import { TabWithPreamble } from '@/components/ai-biomarkers/TabWithPreamble';
import { genomicsPreambles } from '@/components/ai-biomarkers/preambleDefinitions';

// Core Components
import { GenomicDataIngestion } from '@/components/genomics/GenomicDataIngestion';
import { MultiDiseaseRiskPrediction } from '@/components/genomics/MultiDiseaseRiskPrediction';
import { ViralPronenessAnalysis } from '@/components/genomics/ViralPronenessAnalysis';
import { GenomicsDashboard } from '@/components/genomics/GenomicsDashboard';
import { ProprietaryFormulae } from '@/components/genomics/ProprietaryFormulae';
import { FormulaOutputs } from '@/components/genomics/FormulaOutputs';
import { CrossServiceValidation } from '@/components/genomics/CrossServiceValidation';
import { PathogenPronenessAnalysis } from '@/components/genomics/PathogenPronenessAnalysis';
import { PopulationFactors } from '@/components/genomics/PopulationFactors';
import { EnvironmentalFactors } from '@/components/genomics/EnvironmentalFactors';

// LLM and Advanced Features
import { LLMFineTuning } from '@/components/genomics/LLMFineTuning';
import GenomicsLLMFineTuning from '@/components/genomics/GenomicsLLMFineTuning';

const AIGenomics: React.FC = () => {
  const { user } = useAuth();
  
  // SECURITY FIX: Use server-validated access control
  const { hasFullAccess: hasProprietaryAccess } = useProprietaryAccess();
  
  return (
    <div className="container mx-auto px-3 sm:px-6 py-4 sm:py-6 space-y-6">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold">Forecura AI Genomics</h1>
          <p className="text-sm sm:text-base text-muted-foreground mt-2">
            Comprehensive genomic analysis platform with multi-disease risk prediction, viral susceptibility, and environmental sensitivity assessment
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant="outline" className="text-lg px-4 py-2">
            <Microscope className="w-5 h-5 mr-2" />
            Genomic Intelligence
          </Badge>
          <Badge variant="default" className="text-lg px-4 py-2 bg-gradient-to-r from-primary to-accent">
            <Brain className="w-5 h-5 mr-2" />
            Forecura AI
          </Badge>
        </div>
      </div>
      
      <Card className="border-primary/20 bg-gradient-to-r from-primary/5 to-accent/5 dark:from-primary/10 dark:to-accent/10">
        <CardContent className="p-4">
          <div className="flex items-center gap-3">
            <Microscope className="h-6 w-6 text-primary" />
            <div>
              <h3 className="font-semibold text-foreground">Forecura AI Genomics Platform</h3>
              <p className="text-sm text-muted-foreground">
                Multi-modal genomic analysis integrating genetics, demographics, environmental exposure, and clinical data for comprehensive health risk assessment.
              </p>
            </div>
          </div>
        </CardContent>
      </Card>
      
      <Tabs defaultValue="dashboard" className="w-full">
        <div className="relative w-full overflow-hidden">
          <div className="overflow-x-auto scrollbar-hide">
            <TabsList className="inline-flex gap-1 h-auto p-1 w-full md:w-auto min-w-full">
              {/* Core Analysis Tabs */}
              <TabsTrigger value="dashboard" className="flex items-center gap-1 px-2 py-2 text-xs whitespace-nowrap flex-shrink-0">
                <Activity className="h-3 w-3 flex-shrink-0" />
                <span>Dashboard</span>
              </TabsTrigger>
              <TabsTrigger value="ingestion" className="flex items-center gap-1 px-2 py-2 text-xs whitespace-nowrap flex-shrink-0">
                <Upload className="h-3 w-3 flex-shrink-0" />
                <span>Ingestion</span>
              </TabsTrigger>
              <TabsTrigger value="variants" className="flex items-center gap-1 px-2 py-2 text-xs whitespace-nowrap flex-shrink-0">
                <Database className="h-3 w-3 flex-shrink-0" />
                <span>Variants</span>
              </TabsTrigger>
              <TabsTrigger value="multi-disease" className="flex items-center gap-1 px-2 py-2 text-xs whitespace-nowrap flex-shrink-0">
                <Target className="h-3 w-3 flex-shrink-0" />
                <span>Multi-Disease</span>
              </TabsTrigger>
              <TabsTrigger value="viral" className="flex items-center gap-1 px-2 py-2 text-xs whitespace-nowrap flex-shrink-0">
                <Bug className="h-3 w-3 flex-shrink-0" />
                <span>Viral</span>
              </TabsTrigger>
              <TabsTrigger value="pathogen" className="flex items-center gap-1 px-2 py-2 text-xs whitespace-nowrap flex-shrink-0">
                <AlertTriangle className="h-3 w-3 flex-shrink-0" />
                <span>Pathogen</span>
              </TabsTrigger>
              
              {/* Environmental & Population Tabs */}
              <TabsTrigger value="environmental" className="flex items-center gap-1 px-2 py-2 text-xs whitespace-nowrap flex-shrink-0">
                <TreePine className="h-3 w-3 flex-shrink-0" />
                <span>Environment</span>
              </TabsTrigger>
              <TabsTrigger value="population" className="flex items-center gap-1 px-2 py-2 text-xs whitespace-nowrap flex-shrink-0">
                <Users className="h-3 w-3 flex-shrink-0" />
                <span>Population</span>
              </TabsTrigger>
              <TabsTrigger value="reporting" className="flex items-center gap-1 px-2 py-2 text-xs whitespace-nowrap flex-shrink-0">
                <ChartLine className="h-3 w-3 flex-shrink-0" />
                <span>Reports</span>
              </TabsTrigger>
              <TabsTrigger value="validation" className="flex items-center gap-1 px-2 py-2 text-xs whitespace-nowrap flex-shrink-0">
                <Network className="h-3 w-3 flex-shrink-0" />
                <span>Cross-Val</span>
              </TabsTrigger>
              <TabsTrigger value="real-world" className="flex items-center gap-1 px-2 py-2 text-xs whitespace-nowrap flex-shrink-0">
                <Globe className="h-3 w-3 flex-shrink-0" />
                <span>Real-World</span>
              </TabsTrigger>
              
              {/* Proprietary Features Tabs */}
              {hasProprietaryAccess && (
                <>
                  <TabsTrigger value="formulas" className="flex items-center gap-1 px-2 py-2 text-xs whitespace-nowrap flex-shrink-0">
                    <Calculator className="h-3 w-3 flex-shrink-0" />
                    <span>Formulae</span>
                  </TabsTrigger>
                  <TabsTrigger value="outputs" className="flex items-center gap-1 px-2 py-2 text-xs whitespace-nowrap flex-shrink-0">
                    <TrendingUp className="h-3 w-3 flex-shrink-0" />
                    <span>Outputs</span>
                  </TabsTrigger>
                  <TabsTrigger value="llm-tuning" className="flex items-center gap-1 px-2 py-2 text-xs whitespace-nowrap flex-shrink-0">
                    <Lock className="h-3 w-3 flex-shrink-0" />
                    <span>LLM</span>
                  </TabsTrigger>
                  <TabsTrigger value="advanced-llm" className="flex items-center gap-1 px-2 py-2 text-xs whitespace-nowrap flex-shrink-0">
                    <Lock className="h-3 w-3 flex-shrink-0" />
                    <span>Adv-LLM</span>
                  </TabsTrigger>
                  <TabsTrigger value="documentation" className="flex items-center gap-1 px-2 py-2 text-xs whitespace-nowrap flex-shrink-0">
                    <FileText className="h-3 w-3 flex-shrink-0" />
                    <span>Docs</span>
                  </TabsTrigger>
                </>
              )}
              {!hasProprietaryAccess && (
              <>
                <div className="flex items-center gap-1 px-2 py-2 text-xs whitespace-nowrap opacity-50 cursor-not-allowed">
                  <Lock className="h-3 w-3" />
                </div>
                <div className="flex items-center gap-1 px-2 py-2 text-xs whitespace-nowrap opacity-50 cursor-not-allowed">
                  <Lock className="h-3 w-3" />
                </div>
                <div className="flex items-center gap-1 px-2 py-2 text-xs whitespace-nowrap opacity-50 cursor-not-allowed">
                  <Lock className="h-3 w-3" />
                </div>
                <div className="flex items-center gap-1 px-2 py-2 text-xs whitespace-nowrap opacity-50 cursor-not-allowed">
                  <Lock className="h-3 w-3" />
                </div>
              </>
            )}
            </TabsList>
          </div>
        </div>
        
        {/* Tab Contents */}
        <TabsContent value="dashboard" className="space-y-4 mt-6">
          <TabWithPreamble preamble={genomicsPreambles.dashboard} icon={<Activity className="h-5 w-5" />}>
            <GenomicsDashboard />
          </TabWithPreamble>
        </TabsContent>
        
        <TabsContent value="ingestion" className="space-y-4 mt-6">
          <TabWithPreamble preamble={genomicsPreambles.ingestion} icon={<Upload className="h-5 w-5" />}>
            <GenomicDataIngestion />
          </TabWithPreamble>
        </TabsContent>
        
        <TabsContent value="variants" className="space-y-4 mt-6">
          <TabWithPreamble preamble={genomicsPreambles.variants} icon={<Database className="h-5 w-5" />}>
            <Card><CardHeader><CardTitle>Variant Annotation</CardTitle></CardHeader><CardContent><p>Variant annotation tools coming soon.</p></CardContent></Card>
          </TabWithPreamble>
        </TabsContent>
        
        <TabsContent value="multi-disease" className="space-y-4 mt-6">
          <TabWithPreamble preamble={genomicsPreambles.multiDisease} icon={<Target className="h-5 w-5" />}>
            <MultiDiseaseRiskPrediction />
          </TabWithPreamble>
        </TabsContent>
        
        <TabsContent value="viral" className="space-y-4 mt-6">
          <TabWithPreamble preamble={genomicsPreambles.viral} icon={<Bug className="h-5 w-5" />}>
            <ViralPronenessAnalysis />
          </TabWithPreamble>
        </TabsContent>
        
        <TabsContent value="pathogen" className="space-y-4 mt-6">
          <TabWithPreamble preamble={genomicsPreambles.pathogen} icon={<AlertTriangle className="h-5 w-5" />}>
            <PathogenPronenessAnalysis />
          </TabWithPreamble>
        </TabsContent>
        
        <TabsContent value="environmental" className="space-y-4 mt-6">
          <TabWithPreamble preamble={genomicsPreambles.environmental} icon={<TreePine className="h-5 w-5" />}>
            <EnvironmentalFactors />
          </TabWithPreamble>
        </TabsContent>
        
        <TabsContent value="population" className="space-y-4 mt-6">
          <TabWithPreamble preamble={genomicsPreambles.population} icon={<Users className="h-5 w-5" />}>
            <PopulationFactors />
          </TabWithPreamble>
        </TabsContent>
        
        <TabsContent value="reporting" className="space-y-4 mt-6">
          <TabWithPreamble preamble={genomicsPreambles.reporting} icon={<ChartLine className="h-5 w-5" />}>
            <Card><CardHeader><CardTitle>Genomic Reporting</CardTitle></CardHeader><CardContent><p>Report generation coming soon.</p></CardContent></Card>
          </TabWithPreamble>
        </TabsContent>
        
        <TabsContent value="validation" className="space-y-4 mt-6">
          <TabWithPreamble preamble={genomicsPreambles.validation} icon={<Network className="h-5 w-5" />}>
            <CrossServiceValidation />
          </TabWithPreamble>
        </TabsContent>
        
        <TabsContent value="real-world" className="space-y-4 mt-6">
          <TabWithPreamble preamble={genomicsPreambles.realWorld} icon={<Globe className="h-5 w-5" />}>
            <Card><CardHeader><CardTitle>Real-World Validation</CardTitle></CardHeader><CardContent><p>Real-world data integration coming soon.</p></CardContent></Card>
          </TabWithPreamble>
        </TabsContent>
        
        {/* Proprietary Content */}
        {hasProprietaryAccess && (
          <>
            <TabsContent value="formulas" className="space-y-4 mt-6">
              <TabWithPreamble preamble={genomicsPreambles.formulas} icon={<Calculator className="h-5 w-5" />}>
                <ProprietaryFormulae />
              </TabWithPreamble>
            </TabsContent>
            
            <TabsContent value="outputs" className="space-y-4 mt-6">
              <TabWithPreamble preamble={genomicsPreambles.outputs} icon={<TrendingUp className="h-5 w-5" />}>
                <FormulaOutputs />
              </TabWithPreamble>
            </TabsContent>
            
            <TabsContent value="llm-tuning" className="space-y-4 mt-6">
              <TabWithPreamble preamble={genomicsPreambles.llmTuning} icon={<Lock className="h-5 w-5" />}>
                <LLMFineTuning />
              </TabWithPreamble>
            </TabsContent>
            
            <TabsContent value="advanced-llm" className="space-y-4 mt-6">
              <TabWithPreamble preamble={genomicsPreambles.advancedLlm} icon={<Lock className="h-5 w-5" />}>
                <GenomicsLLMFineTuning />
              </TabWithPreamble>
            </TabsContent>
            
            <TabsContent value="documentation" className="space-y-4 mt-6">
              <TabWithPreamble preamble={genomicsPreambles.documentation} icon={<FileText className="h-5 w-5" />}>
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <FileText className="h-5 w-5" />
                      Forecura AI Genomics - Full Implementation Documentation
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-6">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      <div className="space-y-4">
                        <h4 className="font-semibold">Core Capabilities</h4>
                        <ul className="text-sm space-y-2">
                          <li><strong>Multi-Disease Risk:</strong> Cardiac, cancer, autism, diabetes prediction</li>
                          <li><strong>Viral Susceptibility:</strong> COVID-19, influenza, respiratory viruses</li>
                          <li><strong>Pathogen Resistance:</strong> Bacterial, fungal susceptibility</li>
                          <li><strong>Environmental Sensitivity:</strong> Pollutants, allergens, toxins</li>
                          <li><strong>Population Genomics:</strong> Ancestry, rare variants, allele frequencies</li>
                        </ul>
                      </div>
                      
                      <div className="space-y-4">
                        <h4 className="font-semibold">Data Integration</h4>
                        <ul className="text-sm space-y-2">
                          <li><strong>Genomic:</strong> WGS, WES, SNP arrays, targeted panels</li>
                          <li><strong>Clinical:</strong> EHR, lab results, imaging data</li>
                          <li><strong>Environmental:</strong> Geospatial, pollution, climate data</li>
                          <li><strong>Lifestyle:</strong> Wearables, surveys, behavioral data</li>
                          <li><strong>Real-World:</strong> Health Data platform integration</li>
                        </ul>
                      </div>
                    </div>
                    
                    <div className="bg-gradient-to-r from-blue-50 to-purple-50 p-4 rounded-lg border-l-4 border-blue-400">
                      <div className="flex items-center gap-2 mb-2">
                        <Lock className="h-4 w-4 text-blue-600" />
                        <h4 className="font-semibold text-blue-800">Proprietary Forecura Algorithms</h4>
                      </div>
                      <p className="text-sm text-blue-700">
                        Advanced proprietary formulas integrating genetics, demographics, and environmental exposure for precision medicine and population health insights.
                      </p>
                    </div>
                  </CardContent>
                </Card>
              </TabWithPreamble>
            </TabsContent>
          </>
        )}
      </Tabs>
    </div>
  );
};

export default AIGenomics;