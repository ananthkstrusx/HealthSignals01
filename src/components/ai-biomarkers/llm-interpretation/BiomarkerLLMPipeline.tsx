import React from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Settings, Database, Brain, BarChart3, TrendingUp, Users, Zap } from 'lucide-react';
import { BiomarkerMLTrainingPanel } from '../ml-training/BiomarkerMLTrainingPanel';

export function BiomarkerLLMPipeline() {
  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Settings className="h-6 w-6" />
            Biomarker LLM Pipeline Configuration
            <Badge variant="outline">AI-Enhanced</Badge>
            <Badge variant="default">95% Target</Badge>
          </CardTitle>
          <CardDescription>
            Configure and manage the AI-enhanced biomarker analysis pipeline with LLM interpretation
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
            <div className="flex items-center gap-3 p-4 border rounded-lg">
              <Database className="h-8 w-8 text-blue-500" />
              <div>
                <h3 className="font-semibold">Training Data</h3>
                <p className="text-sm text-muted-foreground">15K+ samples</p>
              </div>
            </div>
            <div className="flex items-center gap-3 p-4 border rounded-lg">
              <Brain className="h-8 w-8 text-purple-500" />
              <div>
                <h3 className="font-semibold">ML Models</h3>
                <p className="text-sm text-muted-foreground">6 architectures</p>
              </div>
            </div>
            <div className="flex items-center gap-3 p-4 border rounded-lg">
              <BarChart3 className="h-8 w-8 text-green-500" />
              <div>
                <h3 className="font-semibold">Accuracy</h3>
                <p className="text-sm text-muted-foreground">95.0% target</p>
              </div>
            </div>
            <div className="flex items-center gap-3 p-4 border rounded-lg">
              <Users className="h-8 w-8 text-amber-500" />
              <div>
                <h3 className="font-semibold">Population</h3>
                <p className="text-sm text-muted-foreground">Fitzpatrick I-VI</p>
              </div>
            </div>
          </div>

          <Card className="border-purple-200 bg-gradient-to-r from-purple-50 to-blue-50 mb-6">
            <CardContent className="p-4">
              <div className="space-y-3">
                <div className="flex items-center gap-2">
                  <Zap className="h-5 w-5 text-purple-600" />
                  <h3 className="font-semibold text-purple-900">LLM Interpretation Capabilities</h3>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-sm">
                  <div className="flex items-start gap-2">
                    <TrendingUp className="h-4 w-4 text-purple-600 flex-shrink-0 mt-0.5" />
                    <div>
                      <p className="font-medium text-purple-900">Clinical Context Analysis</p>
                      <p className="text-xs text-purple-700">Interpret biomarker values with medical guidelines</p>
                    </div>
                  </div>
                  <div className="flex items-start gap-2">
                    <Brain className="h-4 w-4 text-purple-600 flex-shrink-0 mt-0.5" />
                    <div>
                      <p className="font-medium text-purple-900">Risk Assessment</p>
                      <p className="text-xs text-purple-700">Evaluate cardiovascular and metabolic risks</p>
                    </div>
                  </div>
                  <div className="flex items-start gap-2">
                    <Users className="h-4 w-4 text-purple-600 flex-shrink-0 mt-0.5" />
                    <div>
                      <p className="font-medium text-purple-900">Personalized Recommendations</p>
                      <p className="text-xs text-purple-700">Tailored advice based on patient demographics</p>
                    </div>
                  </div>
                  <div className="flex items-start gap-2">
                    <BarChart3 className="h-4 w-4 text-purple-600 flex-shrink-0 mt-0.5" />
                    <div>
                      <p className="font-medium text-purple-900">Trend Analysis</p>
                      <p className="text-xs text-purple-700">Historical pattern recognition and forecasting</p>
                    </div>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          <BiomarkerMLTrainingPanel />
        </CardContent>
      </Card>
    </div>
  );
}
