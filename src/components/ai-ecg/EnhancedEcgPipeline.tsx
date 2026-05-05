
import React, { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Badge } from '@/components/ui/badge';
import { Brain, Database, Settings, BarChart3, Zap, Globe } from 'lucide-react';
import SyntheticDataManager from './SyntheticDataManager';
import { SyntheticEcgGenerator } from './SyntheticEcgGenerator';
import { MLTrainingPanel } from './MLTrainingPanel';

export function EnhancedEcgPipeline() {
  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Brain className="h-6 w-6" />
            Enhanced ECG Analysis Pipeline
            <Badge variant="outline">PyTorch v4.1</Badge>
            <Badge variant="default">LLM-Enhanced</Badge>
          </CardTitle>
          <CardDescription>
            Advanced modular pipeline with LLM integration, synthetic data generation, preprocessing, representation learning, and classification
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
            <div className="flex items-center gap-3 p-4 border rounded-lg">
              <Zap className="h-8 w-8 text-purple-500" />
              <div>
                <h3 className="font-semibold">PULSE-7B Integration</h3>
                <p className="text-sm text-muted-foreground">LLM-powered ECG interpretation</p>
              </div>
            </div>
            <div className="flex items-center gap-3 p-4 border rounded-lg">
              <Globe className="h-8 w-8 text-blue-500" />
              <div>
                <h3 className="font-semibold">Cultural Adaptation</h3>
                <p className="text-sm text-muted-foreground">Multi-language support</p>
              </div>
            </div>
            <div className="flex items-center gap-3 p-4 border rounded-lg">
              <BarChart3 className="h-8 w-8 text-green-500" />
              <div>
                <h3 className="font-semibold">Enhanced Accuracy</h3>
                <p className="text-sm text-muted-foreground">15-30% improvement</p>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      <Tabs defaultValue="synthetic-data" className="w-full">
        <TabsList className="grid w-full grid-cols-4">
          <TabsTrigger value="synthetic-data">
            <Database className="h-4 w-4 mr-2" />
            Synthetic Data
          </TabsTrigger>
          <TabsTrigger value="preprocessing">
            <Settings className="h-4 w-4 mr-2" />
            Preprocessing
          </TabsTrigger>
          <TabsTrigger value="ml-training">
            <Brain className="h-4 w-4 mr-2" />
            ML Training
          </TabsTrigger>
          <TabsTrigger value="analysis">
            <BarChart3 className="h-4 w-4 mr-2" />
            Analysis
          </TabsTrigger>
        </TabsList>

        <TabsContent value="synthetic-data" className="space-y-6">
          <div className="grid gap-6">
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Synthetic ECG Data Generation</CardTitle>
                <CardDescription>
                  Generate high-quality synthetic ECG data for ML training, kept separate from real patient data
                </CardDescription>
              </CardHeader>
              <CardContent>
                <SyntheticDataManager />
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Custom Generation Prompts</CardTitle>
                <CardDescription>
                  Use custom prompts to generate specific types of synthetic ECG data
                </CardDescription>
              </CardHeader>
              <CardContent>
                <SyntheticEcgGenerator />
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="preprocessing" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Signal Preprocessing Pipeline</CardTitle>
              <CardDescription>
                Configure preprocessing steps for both synthetic and real ECG data with LLM enhancement
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div className="p-4 border rounded-lg">
                  <h4 className="font-semibold mb-2">Signal Resampling</h4>
                  <p className="text-sm text-muted-foreground">
                    Standardize sampling rates to 500Hz for consistent processing
                  </p>
                </div>
                <div className="p-4 border rounded-lg">
                  <h4 className="font-semibold mb-2">R-Peak Detection</h4>
                  <p className="text-sm text-muted-foreground">
                    Pan-Tompkins algorithm for accurate R-peak identification
                  </p>
                </div>
                <div className="p-4 border rounded-lg">
                  <h4 className="font-semibold mb-2">Noise Reduction</h4>
                  <p className="text-sm text-muted-foreground">
                    BiGRU-based denoising for powerline, baseline, and muscle artifacts
                  </p>
                </div>
                <div className="p-4 border rounded-lg bg-purple-50">
                  <h4 className="font-semibold mb-2 flex items-center gap-2">
                    <Zap className="h-4 w-4 text-purple-600" />
                    LLM-Enhanced Preprocessing
                  </h4>
                  <p className="text-sm text-muted-foreground">
                    PULSE-7B integration for intelligent preprocessing and feature extraction
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="ml-training" className="space-y-6">
          <MLTrainingPanel />
        </TabsContent>

        <TabsContent value="analysis" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Analysis & Deployment</CardTitle>
              <CardDescription>
                Deploy trained models for real-time ECG analysis with explainability and cultural adaptation
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div className="p-4 border rounded-lg">
                  <h4 className="font-semibold mb-2">Real-time Analysis</h4>
                  <p className="text-sm text-muted-foreground">
                    Process real patient ECG data using LLM-enhanced models
                  </p>
                </div>
                <div className="p-4 border rounded-lg">
                  <h4 className="font-semibold mb-2">Explainable AI</h4>
                  <p className="text-sm text-muted-foreground">
                    SHAP and Grad-CAM visualizations for clinical decision support
                  </p>
                </div>
                <div className="p-4 border rounded-lg">
                  <h4 className="font-semibold mb-2">Edge Deployment</h4>
                  <p className="text-sm text-muted-foreground">
                    ONNX quantization for mobile and wearable device deployment
                  </p>
                </div>
                <div className="p-4 border rounded-lg bg-blue-50">
                  <h4 className="font-semibold mb-2 flex items-center gap-2">
                    <Globe className="h-4 w-4 text-blue-600" />
                    Cultural Adaptation
                  </h4>
                  <p className="text-sm text-muted-foreground">
                    Multi-language clinical reports with MEIT model integration
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
