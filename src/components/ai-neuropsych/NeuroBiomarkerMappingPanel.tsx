
import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import { 
  Brain, 
  Activity, 
  TrendingUp, 
  Zap, 
  Target,
  BarChart3,
  MapPin,
  Layers
} from 'lucide-react';

interface BiomarkerMapping {
  id: string;
  user_id: string;
  biomarker_type: string;
  brain_region: string;
  behavioral_pattern: string;
  correlation_strength: number;
  mood_prediction_accuracy: number;
  brain_signature_validation: any;
  pytorch_model_output: any;
  mapping_confidence: number;
  validation_date: string;
  created_at: string;
}

interface BehavioralPattern {
  pattern_id: string;
  pattern_type: string;
  frequency: number;
  intensity: number;
  temporal_context: string;
  associated_biomarkers: string[];
}

const NeuroBiomarkerMappingPanel: React.FC = () => {
  const { user } = useAuth();
  const [mappings, setMappings] = useState<BiomarkerMapping[]>([]);
  const [behavioralPatterns, setBehavioralPatterns] = useState<BehavioralPattern[]>([]);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [selectedMapping, setSelectedMapping] = useState<BiomarkerMapping | null>(null);

  useEffect(() => {
    if (user) {
      loadBiomarkerMappings();
      loadBehavioralPatterns();
    }
  }, [user]);

  const loadBiomarkerMappings = async () => {
    try {
      const { data, error } = await supabase.functions.invoke('pytorch-neuro-ml', {
        body: {
          action: 'get_biomarker_mappings',
          user_id: user?.id
        }
      });

      if (error) {
        console.error('Error loading biomarker mappings:', error);
        return;
      }

      if (data) {
        setMappings(data);
      }
    } catch (error) {
      console.error('Error in loadBiomarkerMappings:', error);
    }
  };

  const loadBehavioralPatterns = async () => {
    try {
      const { data, error } = await supabase.functions.invoke('pytorch-neuro-ml', {
        body: {
          action: 'get_behavioral_patterns',
          user_id: user?.id
        }
      });

      if (error) {
        console.error('Error loading behavioral patterns:', error);
        return;
      }

      if (data) {
        setBehavioralPatterns(data);
      }
    } catch (error) {
      console.error('Error in loadBehavioralPatterns:', error);
    }
  };

  const runNeuroBiomarkerMapping = async () => {
    setIsAnalyzing(true);
    try {
      const { data, error } = await supabase.functions.invoke('pytorch-neuro-ml', {
        body: {
          action: 'run_neuro_biomarker_mapping',
          user_id: user?.id,
          include_brain_signatures: true,
          pytorch_enhanced: true
        }
      });

      if (error) {
        console.error('Error running neuro-biomarker mapping:', error);
        return;
      }

      console.log('Neuro-biomarker mapping completed:', data);
      await loadBiomarkerMappings();
      await loadBehavioralPatterns();
    } catch (error) {
      console.error('Error in runNeuroBiomarkerMapping:', error);
    } finally {
      setIsAnalyzing(false);
    }
  };

  const getBadgeColor = (score: number) => {
    if (score >= 0.8) return 'bg-green-500 text-white';
    if (score >= 0.6) return 'bg-yellow-500 text-white';
    return 'bg-red-500 text-white';
  };

  const renderBrainSignatureVisualization = (mapping: BiomarkerMapping) => {
    if (!mapping.brain_signature_validation) return null;

    const regions = Object.entries(mapping.brain_signature_validation.key_regions || {});
    
    return (
      <div className="space-y-3">
        <h4 className="font-medium text-sm">Brain Signature Analysis</h4>
        {regions.map(([region, data]: [string, any], index) => (
          <div key={index} className="border rounded-lg p-3">
            <div className="flex justify-between items-center mb-2">
              <span className="text-sm font-medium">{region}</span>
              <Badge variant="outline" className="text-xs">
                {Math.round(data.activation * 100)}% activation
              </Badge>
            </div>
            <Progress value={Math.abs(data.activation) * 100} className="h-2" />
            <p className="text-xs text-gray-600 mt-1">
              Contribution: {(data.contribution * 100).toFixed(1)}%
            </p>
          </div>
        ))}
      </div>
    );
  };

  const renderPyTorchModelOutput = (mapping: BiomarkerMapping) => {
    if (!mapping.pytorch_model_output) return null;

    return (
      <div className="space-y-3">
        <h4 className="font-medium text-sm">PyTorch ML Analysis</h4>
        <div className="grid grid-cols-2 gap-3 text-sm">
          <div>
            <span className="font-medium">Model Confidence:</span>
            <div className="flex items-center gap-2 mt-1">
              <Progress value={mapping.pytorch_model_output.confidence * 100} className="h-2" />
              <span>{Math.round(mapping.pytorch_model_output.confidence * 100)}%</span>
            </div>
          </div>
          <div>
            <span className="font-medium">Prediction Accuracy:</span>
            <div className="flex items-center gap-2 mt-1">
              <Progress value={mapping.mood_prediction_accuracy * 100} className="h-2" />
              <span>{Math.round(mapping.mood_prediction_accuracy * 100)}%</span>
            </div>
          </div>
        </div>
        
        {mapping.pytorch_model_output.feature_importance && (
          <div className="mt-3">
            <span className="text-sm font-medium">Key Features:</span>
            <div className="flex flex-wrap gap-1 mt-1">
              {Object.entries(mapping.pytorch_model_output.feature_importance).slice(0, 4).map(([feature, importance]: [string, any]) => (
                <Badge key={feature} variant="outline" className="text-xs">
                  {feature}: {(importance * 100).toFixed(1)}%
                </Badge>
              ))}
            </div>
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <MapPin className="h-5 w-5" />
            Neuro-Biomarker Mapping & Validation
          </CardTitle>
          <div className="flex items-center gap-4">
            <Badge variant="outline" className="bg-purple-50 text-purple-700 border-purple-200">
              PyTorch Enhanced
            </Badge>
            <Badge variant="outline" className="bg-blue-50 text-blue-700 border-blue-200">
              Brain Signature Validation
            </Badge>
            <Badge variant="outline" className="bg-green-50 text-green-700 border-green-200">
              Behavioral Correlation
            </Badge>
          </div>
        </CardHeader>
        <CardContent>
          <div className="flex justify-between items-center mb-4">
            <p className="text-sm text-gray-600">
              Map biomarkers to brain regions and validate mood predictions against behavioral patterns
            </p>
            <Button 
              onClick={runNeuroBiomarkerMapping}
              disabled={isAnalyzing}
              className="flex items-center gap-2"
            >
              {isAnalyzing ? (
                <>
                  <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                  Analyzing...
                </>
              ) : (
                <>
                  <Zap className="h-4 w-4" />
                  Run Mapping Analysis
                </>
              )}
            </Button>
          </div>
        </CardContent>
      </Card>

      <Tabs defaultValue="mappings" className="w-full">
        <TabsList className="mb-6">
          <TabsTrigger value="mappings">Biomarker Mappings</TabsTrigger>
          <TabsTrigger value="patterns">Behavioral Patterns</TabsTrigger>
          <TabsTrigger value="validation">Signature Validation</TabsTrigger>
          <TabsTrigger value="pytorch">PyTorch Analysis</TabsTrigger>
        </TabsList>

        <TabsContent value="mappings">
          {mappings.length === 0 ? (
            <Card>
              <CardContent className="p-8 text-center">
                <Brain className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                <h3 className="text-lg font-medium text-gray-900 mb-2">No Mappings Yet</h3>
                <p className="text-gray-600">
                  Run the mapping analysis to generate neuro-biomarker correlations.
                </p>
              </CardContent>
            </Card>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {mappings.map((mapping) => (
                <Card 
                  key={mapping.id} 
                  className={`cursor-pointer transition-colors ${
                    selectedMapping?.id === mapping.id ? 'ring-2 ring-blue-500' : ''
                  }`}
                  onClick={() => setSelectedMapping(mapping)}
                >
                  <CardContent className="p-4">
                    <div className="flex justify-between items-start mb-3">
                      <div>
                        <h4 className="font-medium">{mapping.biomarker_type}</h4>
                        <p className="text-sm text-gray-600">{mapping.brain_region}</p>
                      </div>
                      <Badge className={getBadgeColor(mapping.correlation_strength)}>
                        {Math.round(mapping.correlation_strength * 100)}% correlation
                      </Badge>
                    </div>
                    
                    <div className="space-y-2 text-sm">
                      <div className="flex justify-between">
                        <span>Behavioral Pattern:</span>
                        <span className="text-gray-600">{mapping.behavioral_pattern}</span>
                      </div>
                      <div className="flex justify-between">
                        <span>Prediction Accuracy:</span>
                        <span className="text-gray-600">{Math.round(mapping.mood_prediction_accuracy * 100)}%</span>
                      </div>
                      <div className="flex justify-between">
                        <span>Mapping Confidence:</span>
                        <span className="text-gray-600">{Math.round(mapping.mapping_confidence * 100)}%</span>
                      </div>
                    </div>

                    <div className="mt-3 pt-3 border-t">
                      <div className="flex items-center gap-2 text-xs text-gray-500">
                        <Activity className="h-3 w-3" />
                        Validated: {new Date(mapping.validation_date).toLocaleDateString()}
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </TabsContent>

        <TabsContent value="patterns">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {behavioralPatterns.map((pattern) => (
              <Card key={pattern.pattern_id}>
                <CardContent className="p-4">
                  <div className="flex justify-between items-start mb-3">
                    <div>
                      <h4 className="font-medium">{pattern.pattern_type}</h4>
                      <p className="text-sm text-gray-600">{pattern.temporal_context}</p>
                    </div>
                    <Badge variant="outline">
                      {pattern.frequency}x/week
                    </Badge>
                  </div>
                  
                  <div className="space-y-2">
                    <div className="flex justify-between text-sm">
                      <span>Intensity:</span>
                      <span>{pattern.intensity}/10</span>
                    </div>
                    <Progress value={pattern.intensity * 10} className="h-2" />
                  </div>

                  <div className="mt-3">
                    <span className="text-sm font-medium">Associated Biomarkers:</span>
                    <div className="flex flex-wrap gap-1 mt-1">
                      {pattern.associated_biomarkers.slice(0, 3).map((biomarker) => (
                        <Badge key={biomarker} variant="outline" className="text-xs">
                          {biomarker}
                        </Badge>
                      ))}
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </TabsContent>

        <TabsContent value="validation">
          {selectedMapping ? (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Target className="h-5 w-5" />
                  Brain Signature Validation - {selectedMapping.biomarker_type}
                </CardTitle>
              </CardHeader>
              <CardContent>
                {renderBrainSignatureVisualization(selectedMapping)}
              </CardContent>
            </Card>
          ) : (
            <Card>
              <CardContent className="p-8 text-center">
                <Target className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                <h3 className="text-lg font-medium text-gray-900 mb-2">Select a Mapping</h3>
                <p className="text-gray-600">
                  Choose a biomarker mapping from the first tab to see detailed validation results.
                </p>
              </CardContent>
            </Card>
          )}
        </TabsContent>

        <TabsContent value="pytorch">
          {selectedMapping ? (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Layers className="h-5 w-5" />
                  PyTorch ML Analysis - {selectedMapping.biomarker_type}
                </CardTitle>
              </CardHeader>
              <CardContent>
                {renderPyTorchModelOutput(selectedMapping)}
              </CardContent>
            </Card>
          ) : (
            <Card>
              <CardContent className="p-8 text-center">
                <Layers className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                <h3 className="text-lg font-medium text-gray-900 mb-2">Select a Mapping</h3>
                <p className="text-gray-600">
                  Choose a biomarker mapping to see detailed PyTorch ML analysis results.
                </p>
              </CardContent>
            </Card>
          )}
        </TabsContent>
      </Tabs>

      {/* Information Panel */}
      <Card className="bg-green-50 border-green-200">
        <CardContent className="p-4">
          <div className="flex items-start gap-3">
            <MapPin className="h-5 w-5 text-green-600 mt-0.5" />
            <div className="text-sm text-green-800">
              <p className="font-medium mb-1">Neuro-Biomarker Mapping</p>
              <p>
                This advanced system maps neurological biomarkers to specific brain regions and validates 
                mood predictions against user behavioral patterns. PyTorch-enhanced machine learning models 
                provide deep insights into brain-behavior correlations, enabling precise mood prediction 
                validation and personalized therapeutic interventions.
              </p>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default NeuroBiomarkerMappingPanel;
