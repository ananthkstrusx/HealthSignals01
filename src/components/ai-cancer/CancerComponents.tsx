// Fallback components for AI Cancer Intelligence features
import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { 
  Camera, 
  Heart, 
  Atom, 
  TrendingUp, 
  Stethoscope, 
  Settings,
  AlertTriangle,
  CheckCircle,
  Upload,
  Download
} from 'lucide-react';

export const CancerImagingWorkflow: React.FC = () => {
  return (
    <div className="space-y-6">
      <div className="text-center space-y-2">
        <h3 className="text-2xl font-bold flex items-center justify-center gap-2">
          <Camera className="h-6 w-6" />
          Cancer Imaging Workflow
        </h3>
        <p className="text-muted-foreground">
          AI-powered medical imaging analysis for cancer detection and monitoring
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Upload className="h-5 w-5" />
              Image Upload & Processing
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="border-2 border-dashed border-muted-foreground/25 rounded-lg p-8 text-center">
              <Camera className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
              <p className="text-muted-foreground">Upload medical images for AI analysis</p>
              <Button className="mt-4">Upload Images</Button>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <CheckCircle className="h-5 w-5" />
              Analysis Results
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              <div className="flex justify-between items-center">
                <span>AI Confidence</span>
                <Badge variant="outline">92%</Badge>
              </div>
              <div className="flex justify-between items-center">
                <span>Processing Status</span>
                <Badge variant="secondary">Ready</Badge>
              </div>
              <div className="flex justify-between items-center">
                <span>Findings</span>
                <Badge variant="destructive">2 Anomalies</Badge>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export const CancerCareLink: React.FC = () => {
  return (
    <div className="space-y-6">
      <div className="text-center space-y-2">
        <h3 className="text-2xl font-bold flex items-center justify-center gap-2">
          <Heart className="h-6 w-6" />
          CareLink Platform
        </h3>
        <p className="text-muted-foreground">
          Integrated care coordination and patient management system
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-lg">Patient Portal</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-muted-foreground mb-3">
              Secure patient communication and care management
            </p>
            <Button size="sm" className="w-full">Access Portal</Button>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-lg">Provider Network</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-muted-foreground mb-3">
              Connect with specialized oncology providers
            </p>
            <Button size="sm" variant="outline" className="w-full">Find Providers</Button>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-lg">Care Coordination</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-muted-foreground mb-3">
              Streamlined care team communication
            </p>
            <Button size="sm" variant="secondary" className="w-full">Coordinate Care</Button>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export const ProprietaryFormulae: React.FC = () => {
  return (
    <div className="space-y-6">
      <div className="text-center space-y-2">
        <h3 className="text-2xl font-bold flex items-center justify-center gap-2">
          <Atom className="h-6 w-6" />
          Proprietary AI Formulae
        </h3>
        <p className="text-muted-foreground">
          Advanced mathematical models for cancer risk prediction
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle>Risk Calculation Models</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <div className="flex justify-between">
                <span className="text-sm">Bayesian Risk Model</span>
                <Badge variant="outline">Active</Badge>
              </div>
              <div className="flex justify-between">
                <span className="text-sm">Machine Learning Ensemble</span>
                <Badge variant="outline">Active</Badge>
              </div>
              <div className="flex justify-between">
                <span className="text-sm">Neural Network Predictor</span>
                <Badge variant="secondary">Training</Badge>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Biomarker Analysis</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <div className="flex justify-between">
                <span className="text-sm">Protein Expression Analysis</span>
                <Badge variant="outline">v2.1</Badge>
              </div>
              <div className="flex justify-between">
                <span className="text-sm">Genetic Mutation Scoring</span>
                <Badge variant="outline">v1.8</Badge>
              </div>
              <div className="flex justify-between">
                <span className="text-sm">Epigenetic Pattern Detection</span>
                <Badge variant="secondary">Beta</Badge>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export const CancerTrendsAndInsights: React.FC = () => {
  return (
    <div className="space-y-6">
      <div className="text-center space-y-2">
        <h3 className="text-2xl font-bold flex items-center justify-center gap-2">
          <TrendingUp className="h-6 w-6" />
          Cancer Trends & Insights
        </h3>
        <p className="text-muted-foreground">
          Population-level analytics and personalized trend analysis
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-lg">Risk Trends</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              <div className="flex justify-between text-sm">
                <span>This Month</span>
                <span className="text-green-600">↓ 2.3%</span>
              </div>
              <div className="flex justify-between text-sm">
                <span>3-Month Avg</span>
                <span className="text-blue-600">→ Stable</span>
              </div>
              <div className="flex justify-between text-sm">
                <span>Year-over-Year</span>
                <span className="text-red-600">↑ 1.1%</span>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-lg">Biomarker Changes</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              <div className="flex justify-between text-sm">
                <span>PSA Levels</span>
                <Badge variant="outline">Normal</Badge>
              </div>
              <div className="flex justify-between text-sm">
                <span>CEA Markers</span>
                <Badge variant="secondary">Monitoring</Badge>
              </div>
              <div className="flex justify-between text-sm">
                <span>CA 19-9</span>
                <Badge variant="outline">Normal</Badge>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-lg">Population Data</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              <div className="flex justify-between text-sm">
                <span>Cohort Size</span>
                <span>10,847</span>
              </div>
              <div className="flex justify-between text-sm">
                <span>Risk Distribution</span>
                <span>Normal</span>
              </div>
              <div className="flex justify-between text-sm">
                <span>Data Quality</span>
                <Badge variant="outline">High</Badge>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export const CancerPathologyWorkflow: React.FC = () => {
  return (
    <div className="space-y-6">
      <div className="text-center space-y-2">
        <h3 className="text-2xl font-bold flex items-center justify-center gap-2">
          <Stethoscope className="h-6 w-6" />
          Cancer Pathology Workflow
        </h3>
        <p className="text-muted-foreground">
          AI-assisted pathology analysis and diagnostic workflow
        </p>
      </div>

      <div className="space-y-4">
        <Card>
          <CardHeader>
            <CardTitle>Digital Pathology Pipeline</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              <div className="text-center space-y-2">
                <div className="w-12 h-12 bg-blue-500/10 rounded-full flex items-center justify-center mx-auto">
                  <span className="text-blue-600 dark:text-blue-400 font-semibold">1</span>
                </div>
                <h4 className="font-medium">Sample Input</h4>
                <p className="text-xs text-muted-foreground">Digital slide processing</p>
              </div>
              <div className="text-center space-y-2">
                <div className="w-12 h-12 bg-green-500/10 rounded-full flex items-center justify-center mx-auto">
                  <span className="text-green-600 dark:text-green-400 font-semibold">2</span>
                </div>
                <h4 className="font-medium">AI Analysis</h4>
                <p className="text-xs text-muted-foreground">Computer vision processing</p>
              </div>
              <div className="text-center space-y-2">
                <div className="w-12 h-12 bg-orange-500/10 rounded-full flex items-center justify-center mx-auto">
                  <span className="text-orange-600 dark:text-orange-400 font-semibold">3</span>
                </div>
                <h4 className="font-medium">Pattern Recognition</h4>
                <p className="text-xs text-muted-foreground">Morphology classification</p>
              </div>
              <div className="text-center space-y-2">
                <div className="w-12 h-12 bg-purple-500/10 rounded-full flex items-center justify-center mx-auto">
                  <span className="text-purple-600 dark:text-purple-400 font-semibold">4</span>
                </div>
                <h4 className="font-medium">Report Generation</h4>
                <p className="text-xs text-muted-foreground">Automated diagnostics</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export const CancerLLMInterpretation: React.FC = () => {
  return (
    <div className="space-y-6">
      <div className="text-center space-y-2">
        <h3 className="text-2xl font-bold flex items-center justify-center gap-2">
          <Settings className="h-6 w-6" />
          LLM + ML Model Tuning
        </h3>
        <p className="text-muted-foreground">
          Advanced model optimization for cancer-specific AI applications
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle>Large Language Models</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-3">
              <div className="flex justify-between items-center">
                <span className="text-sm">Cancer-GPT v4.1</span>
                <Badge variant="outline">Training</Badge>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-sm">OncologyLLM</span>
                <Badge variant="secondary">Ready</Badge>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-sm">PathologyLM</span>
                <Badge variant="destructive">Fine-tuning</Badge>
              </div>
            </div>
            <Button className="w-full mt-4">Configure LLM Training</Button>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Machine Learning Models</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-3">
              <div className="flex justify-between items-center">
                <span className="text-sm">CNN Image Classifier</span>
                <Badge variant="outline">Active</Badge>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-sm">Risk Prediction Model</span>
                <Badge variant="outline">Active</Badge>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-sm">Biomarker Analyzer</span>
                <Badge variant="secondary">Optimizing</Badge>
              </div>
            </div>
            <Button variant="outline" className="w-full mt-4">Configure ML Training</Button>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};